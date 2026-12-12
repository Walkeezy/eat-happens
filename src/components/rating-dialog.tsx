'use client';

import dynamic from 'next/dynamic';
import type { FC, ReactNode } from 'react';
import { FormPlaceholder, LazyDialog } from '@/components/lazy-dialog';
import { displayCalendarDate } from '@/lib/calendar-date';

const loadRatingForm = () => import('@/components/rating-form').then((module) => module.RatingForm);

const RatingForm = dynamic(loadRatingForm, { ssr: false, loading: () => <FormPlaceholder className="h-72" /> });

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
