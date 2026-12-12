import { CalendarOff } from 'lucide-react';
import { EventCard } from '@/components/event-card';
import { PageHeader } from '@/components/layout/page-header';
import { Section } from '@/components/layout/section';
import { NextPickerBanner } from '@/components/next-picker-banner';
import { OpenDinners } from '@/components/open-dinners';
import { PushBanner } from '@/components/push-banner';
import { Badge } from '@/components/shadcn/badge';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/shadcn/empty';
import { groupByCalendarYear, todayCalendarDate } from '@/lib/calendar-date';
import { determineNextPicker } from '@/lib/pick-rotation';
import { shouldHideRatings } from '@/lib/ratings-visibility';
import { displayName } from '@/lib/user';
import { verifySession } from '@/lib/verify-session';
import { getAllConfirmedUsers } from '@/services/assignments';
import { getEvents } from '@/services/events';
import { vapidPublicKey } from '@/services/push';

export default async function HomePage() {
  // The queries start right away; only the ratings-visibility step waits for the verified session.
  const sessionPromise = verifySession();
  const [{ session }, events, confirmedUsers] = await Promise.all([
    sessionPromise,
    getEvents({
      upToDate: todayCalendarDate(),
      shape: 'cards',
      currentUserId: sessionPromise.then(({ user }) => user.id),
    }),
    getAllConfirmedUsers(),
  ]);
  const nextPicker = determineNextPicker(confirmedUsers, events);
  const pushKey = vapidPublicKey();

  // Dinners the user attended but has not rated yet (events come newest first). They all live in OpenDinners at the
  // top; the list below holds everything else, so no dinner shows up twice.
  const isOpenForUser = (event: (typeof events)[number]) =>
    event.assignedUsers?.some((user) => user.id === session.user.id) === true &&
    !event.ratings?.some((rating) => rating.userId === session.user.id);
  const openEvents = events.filter(isOpenForUser);
  const otherEvents = events.filter((event) => !isOpenForUser(event));
  const hasOpenEvents = openEvents.length > 0;

  const renderGrid = (gridEvents: typeof events) => (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {gridEvents.map((event) => (
        <EventCard
          key={event.id}
          event={event}
          currentUserId={session.user.id}
          hideRatings={shouldHideRatings(event.date)}
        />
      ))}
    </div>
  );

  return (
    <>
      <PageHeader title={`Hoi ${displayName(session.user)}`} />

      <div className="space-y-3">
        {/* While ratings are owed, they lead; who picks next is the quieter, secondary news. */}
        {hasOpenEvents ? <OpenDinners events={openEvents} currentUserId={session.user.id} /> : null}
        <NextPickerBanner {...nextPicker} compact={hasOpenEvents} />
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
        <div className="mt-8 space-y-8">
          {otherEvents.length > 0 && (
            <Section
              title={hasOpenEvents ? 'Alle anderen Dinner' : 'Alle Dinner'}
              badge={<Badge variant="outline">{otherEvents.length}</Badge>}
            >
              <div className="space-y-2">
                {groupByCalendarYear(otherEvents).map(({ year, items }) => (
                  <div key={year}>
                    <h3 className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 -mx-4 bg-muted/85 px-4 py-2 text-sm font-semibold text-muted-foreground backdrop-blur-lg sm:-mx-6 sm:px-6">
                      {year}
                    </h3>
                    {renderGrid(items)}
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>
      )}
    </>
  );
}
