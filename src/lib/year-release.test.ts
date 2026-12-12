import { describe, expect, it } from 'vitest';
import { buildYearReleaseStatus, type YearReleaseEvent } from './year-release';

const anna = { id: 'anna', name: 'Anna' };
const ben = { id: 'ben', name: 'Ben' };

const dinner = (overrides: Partial<YearReleaseEvent>): YearReleaseEvent => ({
  id: 'e1',
  restaurant: 'Krone',
  date: '2026-03-01',
  guests: [anna, ben],
  ratedUserIds: ['anna', 'ben'],
  ...overrides,
});

describe('buildYearReleaseStatus', () => {
  const today = '2026-12-12';

  it('allows the release once every guest has rated every dinner', () => {
    const status = buildYearReleaseStatus({
      year: 2026,
      today,
      release: null,
      events: [dinner({ id: 'e1' }), dinner({ id: 'e2', date: today })],
    });

    expect(status).toMatchObject({ expectedRatings: 4, givenRatings: 4, missing: [], planned: [], canRelease: true });
  });

  it('lists the guests who still owe a rating', () => {
    const status = buildYearReleaseStatus({
      year: 2026,
      today,
      release: null,
      events: [
        dinner({ id: 'e2', restaurant: 'Löwen', date: '2026-05-01', ratedUserIds: [] }),
        dinner({ id: 'e1', date: '2026-03-01', ratedUserIds: ['anna'] }),
      ],
    });

    expect(status.expectedRatings).toBe(4);
    expect(status.givenRatings).toBe(1);
    expect(status.missing).toEqual([
      { eventId: 'e1', restaurant: 'Krone', date: '2026-03-01', people: ['Ben'] },
      { eventId: 'e2', restaurant: 'Löwen', date: '2026-05-01', people: ['Anna', 'Ben'] },
    ]);
    expect(status.canRelease).toBe(false);
  });

  it('does not count ratings from people who were not on the guest list', () => {
    const status = buildYearReleaseStatus({
      year: 2026,
      today,
      release: null,
      events: [dinner({ guests: [anna], ratedUserIds: ['ben'] })],
    });

    expect(status.givenRatings).toBe(0);
    expect(status.missing).toHaveLength(1);
  });

  it('blocks the release while a dinner is still planned for the year', () => {
    const status = buildYearReleaseStatus({
      year: 2026,
      today,
      release: null,
      events: [dinner({ id: 'e1' }), dinner({ id: 'e2', restaurant: 'Sonne', date: '2026-12-20', ratedUserIds: [] })],
    });

    expect(status.planned).toEqual([{ eventId: 'e2', restaurant: 'Sonne', date: '2026-12-20' }]);
    expect(status.expectedRatings).toBe(2);
    expect(status.canRelease).toBe(false);
  });

  it('cannot release a year twice', () => {
    const status = buildYearReleaseStatus({
      year: 2026,
      today,
      release: { releasedAt: new Date('2026-12-10T12:00:00Z'), releasedByName: 'Anna' },
      events: [dinner({})],
    });

    expect(status.canRelease).toBe(false);
  });
});
