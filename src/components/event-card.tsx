import { CalendarIcon, ChevronDown, ChevronRight, Star, UserRound, Wallet } from 'lucide-react';
import NextLink from 'next/link';
import type { FC, ReactNode } from 'react';
import { AvatarStack } from '@/components/avatar-stack';
import { RatingRow } from '@/components/rating-row';
import { restaurantHref } from '@/components/restaurant-link';
import { Card } from '@/components/shadcn/card';
import { displayCalendarDate } from '@/lib/calendar-date';
import { formatCurrency } from '@/lib/format';
import { pickedByLabel } from '@/lib/user';
import type { EventWithDetails } from '@/types/events';

type Props = {
  event: EventWithDetails;
  currentUserId: string;
  hideRatings: boolean;
};

export const EventCard: FC<Props> = ({ event, currentUserId, hideRatings }) => {
  const isUserAssigned = event.assignedUsers?.some((user) => user.id === currentUserId);
  const userRating = event.ratings?.find((rating) => rating.userId === currentUserId);
  const hasUnratedAssignment = isUserAssigned && !userRating;

  // Calculate average rating - either from category ratings or legacy
  const categoryRatings = [event.averageFoodRating, event.averageAmbienceRating, event.averagePricePerformanceRating].filter(
    (v): v is number => v !== undefined,
  );
  const averageRating =
    categoryRatings.length > 0
      ? categoryRatings.reduce((sum, v) => sum + v, 0) / categoryRatings.length
      : event.averageLegacyRating;

  const showAverageRating = !hideRatings && averageRating !== undefined && averageRating > 0;
  const assignedUsers = event.assignedUsers ?? [];
  const hasAssignedUsers = assignedUsers.length > 0;
  const ratedUserIds = new Set(event.ratings?.map((rating) => rating.userId));
  const ratedCount = assignedUsers.filter((user) => ratedUserIds.has(user.id)).length;

  // content-visibility lets the browser skip layout and paint for cards below the fold; the intrinsic size keeps the scrollbar steady.
  return (
    <Card className="group relative h-full gap-0 p-4 transition-colors [contain-intrinsic-size:auto_11rem] [content-visibility:auto] hover:border-primary/40">
      <div className="flex items-start justify-between gap-3">
        <h3 className="line-clamp-2 leading-snug font-semibold">
          {/* The overlay makes the whole card a link; the rating controls below sit on top of it. */}
          <NextLink href={restaurantHref(event.id)} className="after:absolute after:inset-0">
            {event.restaurant}
          </NextLink>
        </h3>
        <div className="flex shrink-0 items-center gap-1">
          {!hasUnratedAssignment && showAverageRating ? (
            <div className="flex items-center gap-1 rounded-full bg-star/15 px-2 py-0.5 text-sm font-bold">
              <Star className="size-3.5 fill-star text-star-strong" />
              {averageRating.toFixed(1)}
            </div>
          ) : null}
          <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
        </div>
      </div>

      {/* Two fixed lines, so every card reads the same way: when and who chose it, then what it cost. */}
      <div className="mt-1.5 space-y-1 text-xs text-muted-foreground">
        <p className="flex flex-wrap gap-x-3 gap-y-1">
          <Meta icon={<CalendarIcon />}>{displayCalendarDate(event.date)}</Meta>
          {event.pickedByUser && <Meta icon={<UserRound />}>{pickedByLabel(event.pickedByUser, currentUserId)}</Meta>}
        </p>
        {event.totalCost !== null && (
          <p>
            <Meta icon={<Wallet />}>
              {formatCurrency(event.totalCost)}
              {hasAssignedUsers && ` · ${formatCurrency(Number(event.totalCost) / assignedUsers.length)} p.P.`}
            </Meta>
          </p>
        )}
      </div>

      {/* Dinners the user still owes stars for are listed in OpenDinners above the cards, never as a card. */}
      {hasAssignedUsers && (
        <details className="group/ratings relative z-10 mt-auto pt-3">
          <summary className="-mx-2 flex cursor-pointer list-none items-center gap-2 rounded-lg px-2 py-1.5 pointer-coarse:py-2 hover:bg-muted [&::-webkit-details-marker]:hidden">
            <AvatarStack users={assignedUsers} ratedUserIds={ratedUserIds} />
            <span className="text-xs text-muted-foreground">
              {ratedCount} / {assignedUsers.length} bewertet
            </span>
            <ChevronDown className="ml-auto size-4 text-muted-foreground transition-transform group-open/ratings:rotate-180" />
          </summary>
          <ul className="mt-2 divide-y rounded-lg bg-muted/70">
            {assignedUsers.map((user) => (
              <RatingRow
                key={user.id}
                user={user}
                rating={event.ratings?.find((rating) => rating.userId === user.id)}
                isCurrentUser={user.id === currentUserId}
                hideRatings={hideRatings}
                className="min-h-11 px-2 py-1.5"
              />
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
};

function Meta({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 [&_svg]:size-3 [&_svg]:shrink-0">
      {icon}
      {children}
    </span>
  );
}
