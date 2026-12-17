#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');
const INDEX_HTML = path.join(ROOT, 'index.html');
const DOCS_DIR = path.join(ROOT, 'docs');
const README_FILE = path.join(ROOT, 'README.md');

const errors = [];
const warnings = [];

function walkFiles(dir, extensions) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, extensions));
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
}

function rel(filePath) {
  return path.relative(ROOT, filePath).replaceAll('\\', '/');
}

// 1. Check index.html and Content-Security-Policy
if (!fs.existsSync(INDEX_HTML)) {
  errors.push('Missing index.html at repository root.');
} else {
  const html = fs.readFileSync(INDEX_HTML, 'utf8');
  const cspMatch = html.match(/<meta\s+[^>]*http-equiv=["']Content-Security-Policy["'][^>]*>/i);
  if (!cspMatch) {
    errors.push('index.html is missing <meta http-equiv="Content-Security-Policy" ...>.');
  } else {
    const cspTag = cspMatch[0];
    for (const directive of ['default-src', 'script-src', 'connect-src', "object-src 'none'"]) {
      if (!cspTag.includes(directive)) {
        errors.push(`index.html CSP is missing required directive: ${directive}`);
      }
    }
  }
  checkPureColors(INDEX_HTML, html);
  checkXssSinks(INDEX_HTML, html);
  checkSecrets(INDEX_HTML, html);
}

// 2. Check src/ presence and CSS tabular-nums + prefers-reduced-motion
if (!fs.existsSync(SRC_DIR)) {
  errors.push('Missing src/ directory.');
} else {
  const codeFiles = walkFiles(SRC_DIR, ['.ts', '.tsx', '.js', '.jsx', '.css', '.html']);
  const cssFiles = codeFiles.filter((f) => f.endsWith('.css'));

  if (cssFiles.length === 0) {
    errors.push('No CSS files found in src/ to verify tabular-nums.');
  } else {
    const hasTabularNums = cssFiles.some((f) => fs.readFileSync(f, 'utf8').includes('tabular-nums'));
    if (!hasTabularNums) {
      errors.push('Base CSS in src/ must declare font-variant-numeric: tabular-nums (QA-04).');
    }
    const hasReducedMotion = cssFiles.some((f) =>
      fs.readFileSync(f, 'utf8').includes('prefers-reduced-motion')
    );
    if (!hasReducedMotion) {
      warnings.push('No @media (prefers-reduced-motion: reduce) found in src/*.css (QA-03).');
    }
  }

  for (const filePath of codeFiles) {
    const content = fs.readFileSync(filePath, 'utf8');
    const isTestFile = /\.(test|spec)\.[jt]sx?$/.test(filePath);
    if (!isTestFile) {
      checkPureColors(filePath, content);
    }
    checkXssSinks(filePath, content);
    checkSecrets(filePath, content);
    if (!isTestFile) {
      checkSecretConsoleLogs(filePath, content);
    }
  }
}

// 3. Scan docs/ and README.md for accidental hardcoded secrets
for (const docFile of [
  ...walkFiles(DOCS_DIR, ['.md']),
  ...(fs.existsSync(README_FILE) ? [README_FILE] : []),
]) {
  checkSecrets(docFile, fs.readFileSync(docFile, 'utf8'));
}

function checkPureColors(filePath, content) {
  const lines = content.split(/\r?\n/);
  const pureColorRegex = /(#[0]{6}\b|#[0]{3}\b|#[fF]{6}\b|#[fF]{3}\b|rgb\(\s*0\s*,\s*0\s*,\s*0\s*\)|rgb\(\s*255\s*,\s*255\s*,\s*255\s*\))/g;
  lines.forEach((line, idx) => {
    const matches = line.match(pureColorRegex);
    if (matches) {
      errors.push(`${rel(filePath)}:${idx + 1} Forbidden pure black/white color (${matches.join(', ')}) [QA-02].`);
    }
  });
}

function checkXssSinks(filePath, content) {
  const lines = content.split(/\r?\n/);
  const xssRegex = /(dangerouslySetInnerHTML|\.innerHTML\s*=|\beval\s*\(|\bnew\s+Function\s*\()/;
  lines.forEach((line, idx) => {
    const m = line.match(xssRegex);
    if (m) {
      errors.push(`${rel(filePath)}:${idx + 1} Forbidden XSS/dynamic eval pattern "${m[1]}" [QA-05].`);
    }
  });
}

function checkSecrets(filePath, content) {
  const lines = content.split(/\r?\n/);
  const secretPatterns = [
    { name: 'Google API key', regex: /AIza[0-9A-Za-z_-]{35}/ },
    { name: 'OpenAI/sk- key', regex: /\bsk-[A-Za-z0-9_-]{20,}\b/ },
    { name: 'Telegram Bot token', regex: /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/ },
    { name: 'Hardcoded JWT', regex: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/ },
  ];
  lines.forEach((line, idx) => {
    for (const { name, regex } of secretPatterns) {
      if (regex.test(line)) {
        errors.push(`${rel(filePath)}:${idx + 1} Potential hardcoded ${name} detected [QA-06].`);
      }
    }
  });
}

function checkSecretConsoleLogs(filePath, content) {
  const lines = content.split(/\r?\n/);
  const consoleSecretRegex =
    /console\.(log|warn|error|info|debug)\([^)]*(apiKey|GEMINI_API_KEY|Authorization|Bearer|botToken|telegramBotToken|supabaseAnonKey|anonKey|token)/i;
  lines.forEach((line, idx) => {
    if (consoleSecretRegex.test(line)) {
      errors.push(`${rel(filePath)}:${idx + 1} Potential secret/token logged via console.* [QA-06].`);
    }
  });
}

if (warnings.length > 0) {
  console.warn('QA Static Warnings:');
  for (const w of warnings) console.warn(`  - ${w}`);
}

if (errors.length > 0) {
  console.error('QA Static Check FAILED:');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log('QA Static Check PASSED (0 violations).');
