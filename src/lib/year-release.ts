/** One dinner of the year as the release check sees it: who was on the guest list and who of them has rated. */
export type YearReleaseEvent = {
  id: string;
  restaurant: string;
  date: string;
  guests: { id: string; name: string }[];
  ratedUserIds: string[];
};

type MissingRatingsRow = {
  eventId: string;
  restaurant: string;
  date: string;
  /** The guests who have not rated this dinner yet, by name. */
  people: string[];
};

type PlannedDinnerRow = {
  eventId: string;
  restaurant: string;
  date: string;
};

export type YearReleaseStatus = {
  year: number;
  /** Set once the year is released; a release cannot be taken back. */
  release: { releasedAt: Date; releasedByName: string | null } | null;
  /** Ratings the guests of the dinners that already took place owe, and how many of them are in. */
  expectedRatings: number;
  givenRatings: number;
  missing: MissingRatingsRow[];
  /** Dinners later this year. They block the release: nobody could rate them before it. */
  planned: PlannedDinnerRow[];
  canRelease: boolean;
};

/**
 * Whether a year can be released: every guest of every dinner that took place has rated it, and no further dinner
 * is planned for the year. Ratings from people who were not on the guest list (imported dinners) do not count.
 */
export function buildYearReleaseStatus(input: {
  year: number;
  today: string;
  events: YearReleaseEvent[];
  release: YearReleaseStatus['release'];
}): YearReleaseStatus {
  const { year, today, events, release } = input;
  const byDate = (a: { date: string }, b: { date: string }) => a.date.localeCompare(b.date);

  const past = events.filter((event) => event.date <= today).sort(byDate);
  const planned = events
    .filter((event) => event.date > today)
    .sort(byDate)
    .map(({ id, restaurant, date }) => ({ eventId: id, restaurant, date }));

  let expectedRatings = 0;
  let givenRatings = 0;
  const missing: MissingRatingsRow[] = [];

  for (const event of past) {
    const rated = new Set(event.ratedUserIds);
    const unrated = event.guests.filter((guest) => !rated.has(guest.id));
    expectedRatings += event.guests.length;
    givenRatings += event.guests.length - unrated.length;

    if (unrated.length > 0) {
      missing.push({
        eventId: event.id,
        restaurant: event.restaurant,
        date: event.date,
        people: unrated.map((guest) => guest.name).sort((a, b) => a.localeCompare(b)),
      });
    }
  }

  return {
    year,
    release,
    expectedRatings,
    givenRatings,
    missing,
    planned,
    canRelease: release === null && missing.length === 0 && planned.length === 0,
  };
}
