import { describe, expect, it } from 'vitest';
import { DEFAULT_BLACKLISTED_INGREDIENTS } from '../data/defaultBlacklist';
import { auditIngredients } from './foodAudit';

describe('foodAudit Anti-Junk Toxicology Engine', () => {
  it('returns CLEAN for whole/unprocessed ingredients', () => {
    const res = auditIngredients(
      'Avena integral en hojuelas 100%',
      DEFAULT_BLACKLISTED_INGREDIENTS
    );
    expect(res.auditStatus).toBe('CLEAN');
    expect(res.flaggedIngredients).toEqual([]);
  });

  it('detects TOXIC ingredients accent-insensitively from default blacklist', () => {
    const res = auditIngredients(
      'Agua, JARABE DE MAIZ DE ALTA FRUCTOSA, maltodextrina, sucralosa, sal',
      DEFAULT_BLACKLISTED_INGREDIENTS
    );
    expect(res.auditStatus).toBe('TOXIC');
    expect(res.flaggedIngredients).toContain('jarabe de maíz de alta fructosa');
    expect(res.flaggedIngredients).toContain('maltodextrina');
    expect(res.flaggedIngredients).toContain('sucralosa');
  });

  it('returns WARNING for minor additives not in user blacklist', () => {
    const res = auditIngredients(
      'Leche descremada, sorbato de potasio, e102',
      ['aceite de palma']
    );
    expect(res.auditStatus).toBe('WARNING');
    expect(res.flaggedIngredients).toContain('sorbato de potasio');
    expect(res.flaggedIngredients).toContain('e102');
  });

  it('handles empty or undefined ingredients cleanly', () => {
    const res = auditIngredients(undefined, DEFAULT_BLACKLISTED_INGREDIENTS);
    expect(res.auditStatus).toBe('CLEAN');
    expect(res.flaggedIngredients).toEqual([]);
  });
});
