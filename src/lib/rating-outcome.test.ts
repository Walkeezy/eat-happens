import { describe, expect, it } from 'vitest';
import { joinNames, progressLine, type RatingOutcome } from './rating-outcome';

const outcome = (rated: number, missing: string[], sealed = true): RatingOutcome => ({
  rated,
  total: rated + missing.length,
  missing,
  next: null,
  sealed,
});

describe('joinNames', () => {
  it('joins one, two and more names the German way', () => {
    expect(joinNames([])).toBe('');
    expect(joinNames(['Marc'])).toBe('Marc');
    expect(joinNames(['Marc', 'Nino'])).toBe('Marc und Nino');
    expect(joinNames(['Jan', 'Marc', 'Nino'])).toBe('Jan, Marc und Nino');
  });
});

describe('progressLine', () => {
  it('names the one person still missing', () => {
    expect(progressLine(outcome(4, ['Marc']))).toBe('4 von 5 haben bewertet. Nur noch Marc fehlt.');
  });

  it('lists several missing people', () => {
    expect(progressLine(outcome(3, ['Jan', 'Marc']))).toBe('3 von 5 haben bewertet. Es fehlen noch Jan und Marc.');
  });

  it('points to the reveal while the year is sealed, and to the result once it is not', () => {
    expect(progressLine(outcome(5, []))).toBe("Alle 5 haben bewertet. Das Ergebnis gibt's am 1. Januar.");
    expect(progressLine(outcome(5, [], false))).toBe('Alle 5 haben bewertet. Das Urteil steht.');
  });
});
