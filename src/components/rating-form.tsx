'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Gavel } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { saveRatingAction } from '@/actions/ratings';
import { Button } from '@/components/shadcn/button';
import { Form, FormField, FormItem, FormLabel } from '@/components/shadcn/form';
import { StarVoting } from '@/components/star-voting';
import { ratingCategories, scoreLabels } from '@/lib/constants';
import { type DinnerToRate, joinNames, progressLine, type RatingOutcome } from '@/lib/rating-outcome';
import { shouldHideRatings } from '@/lib/ratings-visibility';
import { type RatingFormData, ratingSchema } from '@/lib/schemas';

type Props = {
  eventId: string;
  /** Called with where the group stands and the stars just given, once the rating is saved. */
  onSaved: (outcome: RatingOutcome, scores: RatingFormData) => void;
};

const emptyScores: RatingFormData = { foodScore: 0, ambienceScore: 0, pricePerformanceScore: 0 };

const draftKey = (eventId: string) => `rating-draft:${eventId}`;

/**
 * Stars picked but not yet submitted, kept per dinner in sessionStorage: closing the sheet by a stray tap, or the
 * phone dropping the app in the background, must not wipe a half-done rating. Cleared once the rating is saved.
 */
function readDraft(eventId: string): RatingFormData {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(draftKey(eventId)) ?? 'null');
    const valid = (value: unknown) =>
      Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 5 ? Number(value) : 0;
    return parsed
      ? {
          foodScore: valid(parsed.foodScore),
          ambienceScore: valid(parsed.ambienceScore),
          pricePerformanceScore: valid(parsed.pricePerformanceScore),
        }
      : emptyScores;
  } catch {
    return emptyScores;
  }
}

function writeDraft(eventId: string, scores: Partial<RatingFormData> | null) {
  try {
    if (scores) {
      sessionStorage.setItem(draftKey(eventId), JSON.stringify(scores));
    } else {
      sessionStorage.removeItem(draftKey(eventId));
    }
  } catch {
    // Storage can be unavailable (private mode, quota); the draft is a convenience, the form works without it.
  }
}

/** Loaded on demand by the rating sheet, so react-hook-form and zod stay out of the first page load. */
export function RatingForm({ eventId, onSaved }: Props) {
  const form = useForm<RatingFormData>({
    resolver: zodResolver(ratingSchema),
    // Client-only component (the rating sheet loads it with ssr: false), so sessionStorage is available here.
    defaultValues: readDraft(eventId),
  });
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const subscription = form.watch((scores) => writeDraft(eventId, scores));
    return () => subscription.unsubscribe();
  }, [form, eventId]);

  // Radix focuses the close button when the sheet opens; once the form is there, start on the first category
  // instead. A frame later, so this runs after Radix's own focus, also when the form chunk arrives with the sheet.
  useEffect(() => {
    const frame = requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);

  const onSubmit = async (data: RatingFormData) => {
    // The action revalidates the layout, so the page re-renders with the new rating in the same round trip.
    let result: Awaited<ReturnType<typeof saveRatingAction>>;
    try {
      result = await saveRatingAction({ eventId, ...data });
    } catch {
      // The request never got an answer (offline, connection dropped). Nothing was saved; the stars stay put.
      form.setError('root', { message: 'Keine Verbindung. Deine Sterne sind noch da, versuch es gleich nochmals.' });
      return;
    }

    if (!result.success) {
      form.setError('root', { message: result.error });
      return;
    }

    writeDraft(eventId, null);
    onSaved(result.outcome, data);
  };

  // One message for every category still without stars, instead of the same line under each of them.
  const { errors } = form.formState;
  const missing = ratingCategories.filter(({ key }) => errors[key]).map(({ label }) => label);

  return (
    <Form {...form}>
      <form ref={formRef} onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {ratingCategories.map(({ key, label }, index) => (
          <FormField
            key={key}
            control={form.control}
            name={key}
            render={({ field, fieldState }) => (
              <FormItem>
                {/* min-h-5: the row keeps its height before and after a star is picked, and matches RatingFormSkeleton. */}
                <div className="flex min-h-5 items-baseline justify-between gap-3">
                  <FormLabel>{label}</FormLabel>
                  <span aria-live="polite" className="text-sm font-medium">
                    {scoreLabels[field.value] ?? ''}
                  </span>
                </div>
                {/* field.onChange (not setValue) re-validates, so the missing-categories message updates on the first star. */}
                <StarVoting
                  label={label}
                  score={field.value}
                  onScoreChange={field.onChange}
                  invalid={fieldState.invalid}
                  autoFocus={index === 0}
                />
              </FormItem>
            )}
          />
        ))}

        {missing.length > 0 ? (
          <p role="alert" className="text-sm text-destructive">
            Fehlt noch: {joinNames(missing)}.
          </p>
        ) : null}

        {errors.root ? (
          <p role="alert" className="text-sm text-destructive">
            {errors.root.message}
          </p>
        ) : null}

        <div className="flex flex-col items-center gap-2 pt-2">
          <Button type="submit" disabled={form.formState.isSubmitting} className="w-full sm:w-auto">
            {form.formState.isSubmitting ? 'Speichere...' : 'Bewertung abgeben'}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Abgegeben ist abgegeben: Ändern geht danach nicht mehr.
          </p>
        </div>
      </form>
    </Form>
  );
}

type DoneProps = {
  date: string;
  outcome: RatingOutcome;
  scores: RatingFormData;
  onNext: (next: DinnerToRate) => void;
  onClose: () => void;
};

/**
 * The sheet's closing view after a rating: the verdict is in (one gavel strike), the person's own stars, how far
 * the group is, and straight on to the next dinner that still waits, if there is one.
 */
export function RatingDone({ date, outcome, scores, onNext, onClose }: DoneProps) {
  const actionRef = useRef<HTMLButtonElement>(null);
  const { next } = outcome;

  // The form that had focus is gone; put it on the next step, so keyboard and screen-reader users land there.
  useEffect(() => {
    const frame = requestAnimationFrame(() => actionRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="space-y-6">
      <div role="status" className="flex items-start gap-4">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-star/15 text-star-strong">
          <Gavel aria-hidden className="size-7 origin-bottom-left animate-gavel-strike" />
        </div>
        <div className="min-w-0 space-y-1">
          <p className="font-semibold">Merci, deine Stimme zählt.</p>
          <p className="text-sm text-muted-foreground">{progressLine(outcome, shouldHideRatings(date))}</p>
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-2 rounded-lg bg-muted p-3 text-center">
        {ratingCategories.map(({ key, shortLabel }) => (
          <div key={key}>
            <dt className="text-xs text-muted-foreground">{shortLabel}</dt>
            <dd className="font-semibold tabular-nums">
              {scores[key]} <span className="sr-only">von 5,</span>
              <span className="block text-xs font-normal text-muted-foreground">{scoreLabels[scores[key]]}</span>
            </dd>
          </div>
        ))}
      </dl>

      {next ? (
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <Button ref={actionRef} className="w-full sm:w-auto" onClick={() => onNext(next)}>
            Weiter: {next.restaurant}
          </Button>
          <Button variant="ghost" className="w-full sm:w-auto" onClick={onClose}>
            Später
          </Button>
        </div>
      ) : (
        <div className="flex justify-center">
          <Button ref={actionRef} className="w-full sm:w-auto" onClick={onClose}>
            Fertig
          </Button>
        </div>
      )}
    </div>
  );
}
