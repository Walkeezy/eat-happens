import { describe, expect, it } from 'vitest';
import { ratingProgress, revealPhase, yearWinners } from './standings';

describe('revealPhase', () => {
  it('counts down in December, with one day left on New Year’s Eve', () => {
    expect(revealPhase('2026-12-12')).toEqual({ kind: 'countdown', daysLeft: 20 });
    expect(revealPhase('2026-12-31')).toEqual({ kind: 'countdown', daysLeft: 1 });
  });

  it('shows the verdict in January', () => {
    expect(revealPhase('2027-01-01')).toEqual({ kind: 'verdict' });
    expect(revealPhase('2027-01-31')).toEqual({ kind: 'verdict' });
  });

  it('runs quietly the rest of the year', () => {
    expect(revealPhase('2027-02-01')).toEqual({ kind: 'running' });
    expect(revealPhase('2026-11-30')).toEqual({ kind: 'running' });
  });
});

describe('ratingProgress', () => {
  const guests = (...ids: string[]) => ids.map((id) => ({ id }));
  const ratings = (...ids: string[]) => ids.map((userId) => ({ userId }));

  it('counts one rating per guest of this year’s past dinners', () => {
    const events = [
      { date: '2026-11-21', assignedUsers: guests('a', 'b', 'c'), ratings: ratings('a') },
      { date: '2026-10-20', assignedUsers: guests('a', 'b'), ratings: ratings('a', 'b') },
    ];

    expect(ratingProgress(events, '2026-12-12')).toEqual({ rated: 3, total: 5 });
  });

  it('leaves out other years, future dinners and ratings from people not on the guest list', () => {
    const events = [
      { date: '2026-12-20', assignedUsers: guests('a'), ratings: [] },
      { date: '2025-11-21', assignedUsers: guests('a'), ratings: ratings('a') },
      { date: '2026-03-01', assignedUsers: guests('a'), ratings: ratings('a', 'x') },
    ];

    expect(ratingProgress(events, '2026-12-12')).toEqual({ rated: 1, total: 1 });
  });

  it('is empty when nothing happened this year yet', () => {
    expect(ratingProgress([], '2027-01-03')).toEqual({ rated: 0, total: 0 });
  });
});

describe('yearWinners', () => {
  const row = (restaurant: string, average: number) => ({ id: restaurant, restaurant, average, ratingCount: 5 });

  it('returns the top restaurant', () => {
    expect(yearWinners([row('Josef', 4.3), row('Hato', 3.9)]).map((r) => r.restaurant)).toEqual(['Josef']);
  });

  it('returns every restaurant sharing the top score', () => {
    expect(yearWinners([row('Josef', 3.7), row('Bederhof', 3.7), row('Hato', 3.3)]).map((r) => r.restaurant)).toEqual([
      'Josef',
      'Bederhof',
    ]);
  });

  it('is empty without a ranking', () => {
    expect(yearWinners([])).toEqual([]);
  });
});
