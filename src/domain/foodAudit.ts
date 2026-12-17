import type { FoodItem } from '../types/core';

export type FoodAuditStatus = FoodItem['auditStatus'];

export interface FoodAuditResult {
  auditStatus: FoodAuditStatus;
  flaggedIngredients: string[];
  warningIngredients: string[];
  summary: string;
}

export const MINOR_WARNING_ADDITIVES: string[] = [
  'colorante artificial',
  'saborizante artificial',
  'aromatizante artificial',
  'jarabe de glucosa',
  'grasa vegetal',
  'sorbato de potasio',
  'lecitina de soya',
  'polidextrosa',
  'acesulfamo k',
  'e102',
  'e129',
  'e211',
  'e250',
  'e407',
  'e621',
  'e951',
  'e955',
];

export function normalizeForAudit(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsTerm(normalizedHaystack: string, rawTerm: string): boolean {
  const term = normalizeForAudit(rawTerm);
  if (!term) return false;
  // Use word boundaries for short additive codes (e.g., e102) to avoid false substring hits
  if (/^e\d{3,4}$/i.test(term)) {
    const codeRegex = new RegExp(`\\b${escapeRegExp(term)}\\b`, 'i');
    return codeRegex.test(normalizedHaystack);
  }
  return normalizedHaystack.includes(term);
}

/**
 * Pure Anti-Junk Toxicology Auditor (Doc 01 + Doc 03).
 * Runs 100% locally in-memory ($0, 0 AI tokens).
 */
export function auditIngredients(
  ingredientsText: string | undefined,
  blacklist: string[]
): FoodAuditResult {
  if (!ingredientsText || ingredientsText.trim() === '') {
    return {
      auditStatus: 'CLEAN',
      flaggedIngredients: [],
      warningIngredients: [],
      summary: 'Sin ingredientes declarados para auditar.',
    };
  }

  const normalized = normalizeForAudit(ingredientsText);

  const toxicHits = Array.from(
    new Set(
      blacklist
        .map((term) => term.trim())
        .filter((term) => term.length > 0 && containsTerm(normalized, term))
    )
  );

  if (toxicHits.length > 0) {
    return {
      auditStatus: 'TOXIC',
      flaggedIngredients: toxicHits,
      warningIngredients: [],
      summary: `Bloqueo recomendado: ${toxicHits.length} ingrediente(s) en lista negra.`,
    };
  }

  const warningHits = Array.from(
    new Set(
      MINOR_WARNING_ADDITIVES.filter((term) => containsTerm(normalized, term))
    )
  );

  if (warningHits.length > 0) {
    return {
      auditStatus: 'WARNING',
      flaggedIngredients: warningHits,
      warningIngredients: warningHits,
      summary: `Aditivos menores detectados (${warningHits.length}).`,
    };
  }

  return {
    auditStatus: 'CLEAN',
    flaggedIngredients: [],
    warningIngredients: [],
    summary: 'Aprobado: libre de ingredientes en lista negra y aditivos de advertencia.',
  };
}
