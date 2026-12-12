import { CalendarHeart } from 'lucide-react';
import type { FC } from 'react';
import { Avatar } from '@/components/avatar';
import { Banner } from '@/components/banner';
import { plannedDinnerTitle, plannedDinnerWhen } from '@/lib/planned-dinner';
import { cn } from '@/lib/shadcn-utils';
import { displayName, getInitials } from '@/lib/user';

type Picker = { id: string; name: string | null; firstName: string | null; email: string; image?: string | null };

type Props = {
  restaurant: string;
  date: string;
  today: string;
  /** Who chose the restaurant; null when nobody is recorded. */
  picker: Picker | null;
  currentUserId: string;
  /** Who picks after this dinner (see afterPlannedDinnerLine); left out on all but the last planned dinner. */
  afterLine?: string;
  /** Smaller, while open ratings lead the page. */
  compact?: boolean;
};

/**
 * A dinner that is entered but still ahead: who chose which restaurant, and when. It takes the place of
 * NextPickerBanner on the home page, since the choice is made and the date is the news.
 */
export const PlannedDinnerBanner: FC<Props> = ({
  restaurant,
  date,
  today,
  picker,
  currentUserId,
  afterLine,
  compact = false,
}) => {
  const size = compact ? 'size-10' : 'size-12';

  return (
    <Banner
      variant="highlight"
      icon={
        picker ? (
          <Avatar
            src={picker.image}
            fallback={getInitials(picker.name ?? displayName(picker))}
            className={cn(size, 'ring-2 ring-primary/30')}
            fallbackClassName="bg-primary font-semibold text-primary-foreground"
          />
        ) : (
          <div className={cn('flex items-center justify-center rounded-full bg-primary text-primary-foreground', size)}>
            <CalendarHeart className="size-5" aria-hidden />
          </div>
        )
      }
      title={
        <span className={compact ? undefined : 'text-lg'}>
          {plannedDinnerTitle(restaurant, picker ? displayName(picker) : null, picker?.id === currentUserId)}
        </span>
      }
      description={
        <>
          {plannedDinnerWhen(date, today)}
          {afterLine ? <span className="mt-1 block text-foreground">{afterLine}</span> : null}
        </>
      }
    />
  );
};
