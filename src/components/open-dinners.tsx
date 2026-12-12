import { Star } from 'lucide-react';
import { BannerIcon } from '@/components/banner';
import { RateButton } from '@/components/rating-sheet';
import { RestaurantLink } from '@/components/restaurant-link';
import { Button } from '@/components/shadcn/button';
import { displayCalendarDate } from '@/lib/calendar-date';
import { cn } from '@/lib/shadcn-utils';
import { pickedByLabel } from '@/lib/user';
import type { EventWithDetails } from '@/types/events';

type Props = {
  /** Dinners the current user attended but has not rated yet, newest first. */
  events: EventWithDetails[];
  currentUserId: string;
};

/**
 * Every dinner still waiting for the current user's stars, in one place at the top of the home page. The newest one
 * gets the big button; older ones follow as compact rows, so the page never shows two equal calls to action.
 */
export function OpenDinners({ events, currentUserId }: Props) {
  const title = events.length === 1 ? 'Deine Sterne fehlen noch' : `${events.length} Dinner warten auf deine Sterne`;

  return (
    <section aria-labelledby="open-dinners-title" className="rounded-xl border bg-card p-4 shadow-xs">
      <div className="flex items-center gap-3">
        <BannerIcon>
          <Star />
        </BannerIcon>
        <h2 id="open-dinners-title" className="leading-snug font-semibold">
          {title}
        </h2>
      </div>

      <ul className="mt-4 divide-y">
        {events.map((event, index) => {
          const isNewest = index === 0;
          const detailsId = `open-dinner-${event.id}`;
          const details = [displayCalendarDate(event.date), pickedByLabel(event.pickedByUser, currentUserId)]
            .filter(Boolean)
            .join(' · ');

          return (
            <li
              key={event.id}
              className={cn(
                'flex gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center',
                isNewest ? 'flex-col' : 'flex-row items-center',
              )}
            >
              <div id={detailsId} className="min-w-0 flex-1">
                {/* The clamp sits on the inner span: on the link, its overflow would clip the link's touch area. */}
                <RestaurantLink id={event.id} className="relative touch-target inline-block max-w-full rounded-xs align-top">
                  <span className="line-clamp-2">{event.restaurant}</span>
                </RestaurantLink>
                <p className="mt-0.5 text-sm text-muted-foreground">{details}</p>
              </div>
              <RateButton
                dinner={{
                  eventId: event.id,
                  restaurant: event.restaurant,
                  date: event.date,
                  pickedBy: pickedByLabel(event.pickedByUser, currentUserId),
                }}
              >
                {isNewest ? (
                  <Button aria-describedby={detailsId} className="w-full sm:w-auto">
                    Jetzt bewerten
                  </Button>
                ) : (
                  <Button aria-describedby={detailsId} variant="outline" className="shrink-0">
                    Bewerten
                  </Button>
                )}
              </RateButton>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
