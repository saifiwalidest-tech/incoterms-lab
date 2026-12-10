import { describe, it, expect } from 'vitest';
import { buyerCost, base } from './calc';
import { terms, riskStage, costStage, termField } from '../data/terms';
import {
  buildAdaptiveQuizPool,
  brainPuzzles,
  deals,
  disasters,
  legalTopics,
  questions,
  tradeDocuments,
} from '../data/content';
import { casesBank } from '../data/cases';
import { tr } from '../data/i18n';

describe('Incoterms 2020 Academy Verification', () => {
  it('calculates all six requested term prices accurately', () => {
    expect(buyerCost('EXW')).toBe(442000);
    expect(buyerCost('FCA')).toBe(439000);
    expect(buyerCost('FOB')).toBe(439000);
    expect(buyerCost('CIF')).toBe(425000);
    expect(buyerCost('DAP')).toBe(422500);
    expect(buyerCost('DDP')).toBe(401500);
  });

  it('has all 11 official rules with AR/FR/EN fields and valid risk/cost stages', () => {
    expect(terms).toHaveLength(11);
    terms.forEach((t) => {
      expect(riskStage[t.code]).toBeGreaterThanOrEqual(0);
      expect(costStage[t.code]).toBeGreaterThanOrEqual(riskStage[t.code]);
      expect(termField(t, 'delivery', 'ar').length).toBeGreaterThan(5);
      expect(termField(t, 'delivery', 'fr').length).toBeGreaterThan(5);
      expect(termField(t, 'delivery', 'en').length).toBeGreaterThan(5);
    });
    expect(base.goods).toBe(400000);
  });

  it('includes 10 disasters, 12 legal topics, 9 documents, 6+ brain puzzles, and 500+ word long cases', () => {
    expect(disasters).toHaveLength(10);
    expect(legalTopics).toHaveLength(12);
    expect(tradeDocuments).toHaveLength(9);
    expect(brainPuzzles.length).toBeGreaterThanOrEqual(6);
    expect(deals.length).toBeGreaterThanOrEqual(6);
    expect(questions.length).toBeGreaterThanOrEqual(35);

    const longCases = casesBank.filter((c) => c.isLongCase);
    expect(longCases.length).toBeGreaterThanOrEqual(2);
    longCases.forEach((c) => {
      expect(c.narrative.split(/\s+/).length).toBeGreaterThanOrEqual(500);
      expect(c.steps).toHaveLength(8);
    });
  });

  it('supports adaptive quiz sizing up to 100 and prioritizes weak topics', () => {
    const pool100 = buildAdaptiveQuizPool([{ topic: 'التأمين', correct: false }], 100, 'adaptive');
    expect(pool100).toHaveLength(100);
    expect(pool100[0].topic).toBe('التأمين');
  });

  it('translates UI strings across AR, FR, and EN', () => {
    expect(tr('ar', 'ctaStart')).toContain('التعلم');
    expect(tr('fr', 'ctaStart')).toContain('Commencer');
    expect(tr('en', 'ctaStart')).toContain('Start');
  });
});
