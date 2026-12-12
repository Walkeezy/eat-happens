'use client';

import { Slot } from '@radix-ui/react-slot';
import dynamic from 'next/dynamic';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { DialogShell, loadDialogShell } from '@/components/lazy-dialog';
import { displayCalendarDate } from '@/lib/calendar-date';
import type { DinnerToRate, RatingOutcome } from '@/lib/rating-outcome';
import type { RatingFormData } from '@/lib/schemas';

const loadRatingModule = () => import('@/components/rating-form');
const preloadAll = () => void Promise.all([loadDialogShell(), loadRatingModule()]);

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

const RatingForm = dynamic(() => loadRatingModule().then((module) => module.RatingForm), {
  ssr: false,
  loading: () => <RatingFormSkeleton />,
});
const RatingDone = dynamic(() => loadRatingModule().then((module) => module.RatingDone), { ssr: false });

type Sheet = { dinner: DinnerToRate; result: { outcome: RatingOutcome; scores: RatingFormData } | null };

type ContextValue = { openRating: (dinner: DinnerToRate) => void };

const RatingSheetContext = createContext<ContextValue | null>(null);

/**
 * The one rating sheet of the app, mounted with the app shell rather than next to a button. Saving a rating
 * re-renders the page without that dinner (and its button); the sheet stays, shows where the group stands and
 * hands over to the next open dinner.
 */
export function RatingSheetProvider({ children }: { children: ReactNode }) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [open, setOpen] = useState(false);

  // On touch screens there is no hover to warn us: fetch the chunks once the browser is idle.
  useEffect(() => {
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(preloadAll);
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(preloadAll, 2000);
    return () => clearTimeout(id);
  }, []);

  const openRating = (dinner: DinnerToRate) => {
    setSheet({ dinner, result: null });
    setOpen(true);
    preloadAll();
  };

  const dinner = sheet?.dinner;
  const result = sheet?.result;

  return (
    <RatingSheetContext.Provider value={{ openRating }}>
      {children}
      {sheet && dinner ? (
        <DialogShell
          open={open}
          onOpenChange={setOpen}
          title={result ? `${dinner.restaurant}: Urteil gefällt` : `${dinner.restaurant}: Wie war's?`}
          description={[displayCalendarDate(dinner.date), dinner.pickedBy].filter(Boolean).join(' · ')}
        >
          {result ? (
            <RatingDone
              date={dinner.date}
              outcome={result.outcome}
              scores={result.scores}
              onNext={(next) => setSheet({ dinner: next, result: null })}
              onClose={() => setOpen(false)}
            />
          ) : (
            <RatingForm
              key={dinner.eventId}
              eventId={dinner.eventId}
              onSaved={(outcome, scores) => setSheet({ dinner, result: { outcome, scores } })}
            />
          )}
        </DialogShell>
      ) : null}
    </RatingSheetContext.Provider>
  );
}

/** Turns its child (usually a Button) into the trigger that opens the rating sheet for this dinner. */
export function RateButton({ dinner, children }: { dinner: DinnerToRate; children: ReactNode }) {
  const context = useContext(RatingSheetContext);
  if (!context) {
    throw new Error('RateButton needs a RatingSheetProvider above it');
  }

  return (
    <Slot aria-haspopup="dialog" onClick={() => context.openRating(dinner)} onPointerEnter={preloadAll} onFocus={preloadAll}>
      {children}
    </Slot>
  );
}
