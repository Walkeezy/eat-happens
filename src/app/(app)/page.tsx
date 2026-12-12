import { CalendarOff, ChevronRight } from 'lucide-react';
import NextLink from 'next/link';
import { EventCard } from '@/components/event-card';
import { PageHeader } from '@/components/layout/page-header';
import { Section } from '@/components/layout/section';
import { NextPickerBanner } from '@/components/next-picker-banner';
import { OpenDinners } from '@/components/open-dinners';
import { PushBanner } from '@/components/push-banner';
import { Badge } from '@/components/shadcn/badge';
import { Button } from '@/components/shadcn/button';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/shadcn/empty';
import { StandingsCard } from '@/components/standings-card';
import { calendarYear, todayCalendarDate } from '@/lib/calendar-date';
import { determineNextPicker, upcomingPickers } from '@/lib/pick-rotation';
import { shouldHideRatings } from '@/lib/ratings-visibility';
import { ratingProgress, revealPhase } from '@/lib/standings';
import { displayName } from '@/lib/user';
import { verifySession } from '@/lib/verify-session';
import { getAllConfirmedUsers } from '@/services/assignments';
import { getEvents } from '@/services/events';
import { vapidPublicKey } from '@/services/push';
import { getPublicYearRanking } from '@/services/statistics';
import { getReleasedYears } from '@/services/year-releases';

export default async function HomePage() {
  // The queries start right away; only the ratings-visibility step waits for the verified session.
  const sessionPromise = verifySession();
  const today = todayCalendarDate();
  const year = calendarYear(today);
  const [{ session }, events, confirmedUsers, releasedYears, yearRanking, lastYearRanking] = await Promise.all([
    sessionPromise,
    getEvents({
      upToDate: today,
      shape: 'cards',
      currentUserId: sessionPromise.then(({ user }) => user.id),
    }),
    getAllConfirmedUsers(),
    getReleasedYears(),
    // Empty while the year is sealed; filled once an admin released it early.
    getPublicYearRanking(year),
    getPublicYearRanking(year - 1),
  ]);
  const nextPicker = determineNextPicker(confirmedUsers, events);
  const upcoming = upcomingPickers(confirmedUsers, events, 2);
  const pushKey = vapidPublicKey();

  // Dinners the user attended but has not rated yet (events come newest first). They all live in OpenDinners at the
  // top; the list below holds the rest of this year, so no dinner shows up twice.
  const isOpenForUser = (event: (typeof events)[number]) =>
    event.assignedUsers?.some((user) => user.id === session.user.id) === true &&
    !event.ratings?.some((rating) => rating.userId === session.user.id);
  const openEvents = events.filter(isOpenForUser);
  // Only this year's dinners; older ones live in the Restaurants tab.
  const yearEvents = events.filter((event) => !isOpenForUser(event) && calendarYear(event.date) === year);
  const hasOpenEvents = openEvents.length > 0;
  const hasOpenThisYear = openEvents.some((event) => calendarYear(event.date) === year);

  // One or two dinners fill the row instead of leaving a lone card in a three-column grid.
  const gridColumns = (count: number) =>
    count >= 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : count === 2 ? 'sm:grid-cols-2' : '';
  const renderGrid = (gridEvents: typeof events) => (
    <div className={`grid grid-cols-1 gap-3 ${gridColumns(gridEvents.length)}`}>
      {gridEvents.map((event) => (
        <EventCard
          key={event.id}
          event={event}
          currentUserId={session.user.id}
          hideRatings={shouldHideRatings(event.date, releasedYears)}
        />
      ))}
    </div>
  );

  return (
    <>
      <PageHeader title={`Hoi ${displayName(session.user)}`} barTitle="Übersicht" />

      <div className="space-y-3">
        {/* While ratings are owed, they lead; who picks next is the quieter, secondary news. */}
        {hasOpenEvents ? <OpenDinners events={openEvents} currentUserId={session.user.id} /> : null}
        <NextPickerBanner {...nextPicker} upcoming={upcoming} compact={hasOpenEvents} />
        {events.length > 0 ? (
          <StandingsCard
            phase={revealPhase(today)}
            year={year}
            progress={ratingProgress(events, today)}
            yearRanking={yearRanking}
            lastYearRanking={lastYearRanking}
          />
        ) : null}
        {pushKey ? <PushBanner publicKey={pushKey} /> : null}
      </div>

      {events.length === 0 ? (
        <Empty className="mt-8">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarOff />
            </EmptyMedia>
            <EmptyTitle>Noch kein Dinner</EmptyTitle>
            <EmptyDescription>Sobald das erste Dinner eingetragen ist, wird hier bewertet.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="mt-8 space-y-4">
          {yearEvents.length > 0 ? (
            <Section
              title={hasOpenEvents ? `Weitere Dinner ${year}` : `Dinner ${year}`}
              badge={<Badge variant="outline">{yearEvents.length}</Badge>}
            >
              {releasedYears.has(year) ? null : (
                <p className="-mt-1 text-sm text-muted-foreground">
                  Die Wertungen {year} bleiben bis 1.&nbsp;Januar geheim.
                </p>
              )}
              {renderGrid(yearEvents)}
            </Section>
          ) : hasOpenThisYear ? null : (
            <p className="text-sm text-muted-foreground">Dieses Jahr noch kein Dinner. Wer aussucht, steht oben.</p>
          )}
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <NextLink href="/restaurants">
              Alle Dinner
              <ChevronRight aria-hidden />
            </NextLink>
          </Button>
        </div>
      )}
    </>
  );
}
