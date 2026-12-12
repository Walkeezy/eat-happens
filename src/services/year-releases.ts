import 'server-only';
import { and, eq, gte, lte } from 'drizzle-orm';
import { cache } from 'react';
import { type DbClient, db } from '@/db';
import { event, yearRelease } from '@/db/schema';
import { AppError } from '@/lib/action-result';
import { calendarYear, calendarYearRange, todayCalendarDate } from '@/lib/calendar-date';
import type { ReleasedYears } from '@/lib/ratings-visibility';
import { displayName } from '@/lib/user';
import { buildYearReleaseStatus, type YearReleaseStatus } from '@/lib/year-release';
import { userSummaryColumns } from '@/services/users';

/**
 * The years an admin released early. Cached per request: every page that shows scores asks for it, often from
 * several services at once, and one tiny query is enough.
 */
export const getReleasedYears = cache(async (): Promise<ReleasedYears> => {
  const rows = await db.select({ year: yearRelease.year }).from(yearRelease);

  return new Set(rows.map((row) => row.year));
});

async function isYearReleased(year: number, client: DbClient): Promise<boolean> {
  const [row] = await client.select({ year: yearRelease.year }).from(yearRelease).where(eq(yearRelease.year, year)).limit(1);

  return row !== undefined;
}

/**
 * Once a year is released no further dinner may be planned in it: its guests could not rate it before the scores
 * went public. Creating a dinner, moving one into the year or moving one of its dinners into the future is refused;
 * editing a dinner that stays where it is (cost, guests, picker) is fine. `current` is the dinner before the edit.
 */
export async function assertYearOpenForDinner(date: string, client: DbClient, current?: { date: string }) {
  const year = calendarYear(date);
  const staysInYear = current !== undefined && calendarYear(current.date) === year;
  const movedIntoFuture = current !== undefined && current.date !== date && date > todayCalendarDate();
  if (staysInYear && !movedIntoFuture) {
    return;
  }

  if (await isYearReleased(year, client)) {
    throw new AppError(`Die Statistiken ${year} sind freigegeben – in diesem Jahr kann kein Dinner mehr geplant werden`);
  }
}

export async function getYearReleaseStatus(year: number, client: DbClient = db): Promise<YearReleaseStatus> {
  const { start, end } = calendarYearRange(year);
  const [events, release] = await Promise.all([
    client.query.event.findMany({
      where: and(gte(event.date, start), lte(event.date, end)),
      columns: { id: true, restaurant: true, date: true },
      with: {
        assignments: { columns: { userId: true }, with: { user: { columns: userSummaryColumns } } },
        ratings: { columns: { userId: true } },
      },
    }),
    client.query.yearRelease.findFirst({
      where: eq(yearRelease.year, year),
      with: { releasedByUser: { columns: userSummaryColumns } },
    }),
  ]);

  return buildYearReleaseStatus({
    year,
    today: todayCalendarDate(),
    release: release
      ? {
          releasedAt: release.releasedAt,
          releasedByName: release.releasedByUser ? displayName(release.releasedByUser) : null,
        }
      : null,
    events: events.map((item) => ({
      id: item.id,
      restaurant: item.restaurant,
      date: item.date,
      guests: item.assignments.map((assignment) => ({
        id: assignment.userId,
        name: displayName(assignment.user),
      })),
      ratedUserIds: item.ratings.map((rating) => rating.userId),
    })),
  });
}

/** Makes the year's ratings public for everyone. Checked again here, so a stale admin page cannot skip the rules. */
export async function releaseYear(year: number, releasedBy: string): Promise<void> {
  await db.transaction(async (tx) => {
    const status = await getYearReleaseStatus(year, tx);

    if (status.release) {
      throw new AppError(`Die Statistiken ${year} sind bereits freigegeben`);
    }
    if (status.planned.length > 0) {
      throw new AppError(`Für ${year} sind noch Dinner geplant`);
    }
    if (status.missing.length > 0) {
      throw new AppError(`Es fehlen noch ${status.expectedRatings - status.givenRatings} Bewertungen`);
    }

    await tx.insert(yearRelease).values({ year, releasedBy }).onConflictDoNothing();
  });
}
