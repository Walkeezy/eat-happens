import { calendarYear } from './calendar-date';
import type { RankedRestaurant } from './statistics';

/**
 * Where the year stands for the home page's standings block. The current year's scores stay sealed until the
 * reveal on 1 January: in December the block counts down to it, in January it shows the fresh verdict.
 */
export type RevealPhase = { kind: 'countdown'; daysLeft: number } | { kind: 'verdict' } | { kind: 'running' };

export function revealPhase(today: string): RevealPhase {
  const month = Number(today.slice(5, 7));

  if (month === 12) {
    // Days until 1 January, so on 31 December one day is left.
    const day = Number(today.slice(8, 10));
    return { kind: 'countdown', daysLeft: 32 - day };
  }

  return month === 1 ? { kind: 'verdict' } : { kind: 'running' };
}

type ProgressEvent = {
  date: string;
  assignedUsers?: { id: string }[];
  ratings?: { userId: string }[];
};

/**
 * How many of this year's ratings are in: every guest of a dinner that already took place owes one. Ratings from
 * people who were not on the guest list do not count, so the sum never runs past the total.
 */
export function ratingProgress(events: ProgressEvent[], today: string): { rated: number; total: number } {
  const year = calendarYear(today);
  let rated = 0;
  let total = 0;

  for (const event of events) {
    if (calendarYear(event.date) !== year || event.date > today) {
      continue;
    }

    const guests = new Set(event.assignedUsers?.map((user) => user.id));
    total += guests.size;
    rated += new Set(event.ratings?.filter((rating) => guests.has(rating.userId)).map((rating) => rating.userId)).size;
  }

  return { rated, total };
}

/** Everyone sharing the top score; more than one means a shared win. */
export function yearWinners(ranking: RankedRestaurant[]): RankedRestaurant[] {
  const [first] = ranking;
  return first ? ranking.filter((row) => row.average === first.average) : [];
}
