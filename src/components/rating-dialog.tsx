'use client';

import dynamic from 'next/dynamic';
import type { FC, ReactNode } from 'react';
import { LazyDialog } from '@/components/lazy-dialog';
import { displayCalendarDate } from '@/lib/calendar-date';

const loadRatingForm = () => import('@/components/rating-form').then((module) => module.RatingForm);

/**
 * Same rows, heights and gaps as RatingForm (three label + star rows, the button and its note), so the sheet opens at
 * its final height instead of growing once the form's chunk arrives.
 */
function RatingFormSkeleton() {
  return (
    <div aria-hidden className="animate-pulse space-y-6">
      {[0, 1, 2].map((row) => (
        <div key={row} className="grid gap-2">
          <div className="h-5 w-28 rounded bg-foreground/8" />
          <div className="h-12 rounded-lg bg-foreground/8" />
        </div>
      ))}
      <div className="flex flex-col items-center gap-2 pt-2">
        <div className="h-9 w-full rounded-md bg-foreground/8 pointer-coarse:h-11 sm:w-40" />
        <div className="h-4 w-64 max-w-full rounded bg-foreground/8" />
      </div>
    </div>
  );
}

const RatingForm = dynamic(loadRatingForm, { ssr: false, loading: () => <RatingFormSkeleton /> });

type Props = {
  eventId: string;
  restaurant: string;
  date: string;
  /** "gewählt von Adrian" or "deine Wahl", if known (see pickedByLabel). */
  pickedBy?: string | null;
  trigger: ReactNode;
};

/** The sheet names the dinner it rates: with two open dinners on the home page, the trigger is hidden behind it. */
export const RatingDialog: FC<Props> = ({ eventId, restaurant, date, pickedBy, trigger }) => (
  <LazyDialog
    title={`${restaurant}: Wie war's?`}
    description={[displayCalendarDate(date), pickedBy].filter(Boolean).join(' · ')}
    trigger={trigger}
    preloadForm={loadRatingForm}
  >
    {(close) => <RatingForm eventId={eventId} restaurant={restaurant} onSaved={close} />}
  </LazyDialog>
);
