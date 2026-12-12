import { calendarYear, isClosedCalendarYear, isValidCalendarDate, todayCalendarDate } from './calendar-date';
import type { RatingScores } from './scores';

function calendarDateFromEventDate(eventDate: string): string | null {
  if (isValidCalendarDate(eventDate)) {
    return eventDate;
  }

  const prefix = eventDate.slice(0, 10);
  if (isValidCalendarDate(prefix)) {
    return prefix;
  }

  return null;
}

/** The years whose ratings an admin made public before they ended (see the `year_release` table). */
export type ReleasedYears = ReadonlySet<number>;

/**
 * Whether a year's group scores and rankings are public: always once the year is over, before that only after an
 * admin released it.
 */
export function isYearPublic(year: number, releasedYears: ReleasedYears, today = todayCalendarDate()): boolean {
  return isClosedCalendarYear(year, today) || releasedYears.has(year);
}

/** The current year's scores stay hidden until January, unless an admin released the year early. */
export function shouldHideRatings(eventDate: string, releasedYears: ReleasedYears): boolean {
  const calendarDate = calendarDateFromEventDate(eventDate);
  if (!calendarDate) {
    return false;
  }

  const year = calendarYear(calendarDate);

  return year === calendarYear(todayCalendarDate()) && !releasedYears.has(year);
}

type IdentifiedRating = RatingScores & { userId: string };

type EventRatingsVisibility<TRating extends IdentifiedRating> = {
  date: string;
  ratings?: TRating[];
  averageLegacyRating?: number;
  averageFoodRating?: number;
  averageAmbienceRating?: number;
  averagePricePerformanceRating?: number;
};

export function applyRatingsVisibility<TRating extends IdentifiedRating, TEvent extends EventRatingsVisibility<TRating>>(
  event: TEvent,
  releasedYears: ReleasedYears,
  currentUserId?: string,
): TEvent {
  if (!shouldHideRatings(event.date, releasedYears)) {
    return event;
  }

  return {
    ...event,
    averageLegacyRating: undefined,
    averageFoodRating: undefined,
    averageAmbienceRating: undefined,
    averagePricePerformanceRating: undefined,
    ratings: event.ratings?.map((rating) =>
      rating.userId === currentUserId
        ? rating
        : {
            ...rating,
            legacyScore: null,
            foodScore: null,
            ambienceScore: null,
            pricePerformanceScore: null,
          },
    ),
  };
}
