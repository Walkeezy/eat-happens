import { describe, expect, it } from 'vitest';
import { afterPlannedDinnerLine, plannedDinnerTitle, plannedDinnerWhen } from './planned-dinner';

describe('plannedDinnerTitle', () => {
  it('names who chose the restaurant', () => {
    expect(plannedDinnerTitle('Kronenhalle', 'Nino', false)).toBe('Nino hat gewählt: Kronenhalle');
  });

  it('addresses the person who chose it themselves', () => {
    expect(plannedDinnerTitle('Kronenhalle', 'Nino', true)).toBe('Du hast gewählt: Kronenhalle');
  });

  it('falls back to the dinner alone when no picker is recorded', () => {
    expect(plannedDinnerTitle('Kronenhalle', null, false)).toBe('Nächstes Dinner: Kronenhalle');
  });
});

describe('plannedDinnerWhen', () => {
  it('gives the weekday, the date and the days left', () => {
    expect(plannedDinnerWhen('2026-12-15', '2026-12-12')).toBe('Dienstag, 15. Dezember · in 3 Tagen');
  });

  it('says "morgen" on the day before', () => {
    expect(plannedDinnerWhen('2026-12-15', '2026-12-14')).toBe('Dienstag, 15. Dezember · morgen');
  });

  it('counts across the turn of the year', () => {
    expect(plannedDinnerWhen('2027-01-08', '2026-12-30')).toBe('Freitag, 8. Januar · in 9 Tagen');
  });
});

describe('afterPlannedDinnerLine', () => {
  it('names the next picker and who follows', () => {
    expect(afterPlannedDinnerLine('Kevin', ['Marc', 'Jan'])).toBe('Danach ist Kevin dran, dann Marc und Jan.');
    expect(afterPlannedDinnerLine('Kevin', [])).toBe('Danach ist Kevin dran.');
  });
});
