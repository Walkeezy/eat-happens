import { Star } from 'lucide-react';
import { Banner, BannerIcon } from '@/components/banner';
import { RatingDialog } from '@/components/rating-dialog';
import { RestaurantLink } from '@/components/restaurant-link';
import { Button } from '@/components/shadcn/button';
import { displayCalendarDate } from '@/lib/calendar-date';
import { pickedByLabel } from '@/lib/user';
import type { EventWithDetails } from '@/types/events';

export function RateLastDinnerBanner({ event, currentUserId }: { event: EventWithDetails; currentUserId: string }) {
  return (
    <Banner
      icon={
        <BannerIcon>
          <Star />
        </BannerIcon>
      }
      title="Wie war das letzte Dinner?"
      description={
        <>
          <RestaurantLink id={event.id}>{event.restaurant}</RestaurantLink> · {displayCalendarDate(event.date)}
        </>
      }
      action={
        <RatingDialog
          eventId={event.id}
          restaurant={event.restaurant}
          date={event.date}
          pickedBy={pickedByLabel(event.pickedByUser, currentUserId)}
          trigger={<Button>Jetzt bewerten</Button>}
        />
      }
    />
  );
}
