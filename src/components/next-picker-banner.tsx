import { UtensilsCrossed } from 'lucide-react';
import type { FC } from 'react';
import { Avatar } from '@/components/avatar';
import { Banner } from '@/components/banner';
import type { NextPicker } from '@/lib/pick-rotation';
import { cn } from '@/lib/shadcn-utils';
import { displayName, getInitials } from '@/lib/user';

type Props = NextPicker & {
  /** Who picks after them, in order (see upcomingPickers). */
  upcoming: Omit<NextPicker, 'isMakeUpTurn'>[];
  /** Smaller, while open ratings lead the page; who picks next is then the secondary news. */
  compact?: boolean;
};

export const NextPickerBanner: FC<Props> = ({ name, user, isMakeUpTurn, upcoming, compact = false }) => {
  const pickerName = user ? displayName(user) : name;
  const upcomingNames = upcoming.map((picker) => (picker.user ? displayName(picker.user) : picker.name));

  return (
    <Banner
      variant="highlight"
      icon={
        user ? (
          <Avatar
            src={user.image}
            fallback={getInitials(user.name ?? name)}
            className={cn(compact ? 'size-10' : 'size-12', 'ring-2 ring-primary/30')}
            fallbackClassName="bg-primary font-semibold text-primary-foreground"
          />
        ) : (
          <div
            className={cn(
              'flex items-center justify-center rounded-full bg-primary text-primary-foreground',
              compact ? 'size-10' : 'size-12',
            )}
          >
            <UtensilsCrossed className="size-5" />
          </div>
        )
      }
      title={<span className={compact ? undefined : 'text-lg'}>{pickerName} ist dran mit Aussuchen</span>}
      description={
        <>
          {isMakeUpTurn
            ? 'Nachholrunde: Letztes Mal übersprungen, jetzt erst recht.'
            : 'Die Reihenfolge ist fix, Ausreden zählen nicht.'}
          {upcomingNames.length > 0 ? (
            <span className="mt-1 block text-foreground">Danach: {upcomingNames.join(', ')}</span>
          ) : null}
        </>
      }
    />
  );
};
