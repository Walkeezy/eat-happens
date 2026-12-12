'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { saveRatingAction } from '@/actions/ratings';
import { Button } from '@/components/shadcn/button';
import { Form, FormField, FormItem, FormLabel } from '@/components/shadcn/form';
import { StarVoting } from '@/components/star-voting';
import { ratingCategories, scoreLabels } from '@/lib/constants';
import { type RatingFormData, ratingSchema } from '@/lib/schemas';

type Props = {
  eventId: string;
  restaurant: string;
  onSaved: () => void;
};

/** "Essen", "Essen und Preis-Leistung", "Essen, Ambiente/Service und Preis-Leistung". */
function joinLabels(labels: string[]): string {
  return labels.length < 2 ? labels.join('') : `${labels.slice(0, -1).join(', ')} und ${labels.at(-1)}`;
}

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

/** Loaded on demand by RatingDialog, so react-hook-form and zod stay out of the first page load. */
export function RatingForm({ eventId, restaurant, onSaved }: Props) {
  const form = useForm<RatingFormData>({
    resolver: zodResolver(ratingSchema),
    // Client-only component (RatingDialog loads it with ssr: false), so sessionStorage is available here.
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
    toast.success(`Merci! Deine Bewertung für ${restaurant} ist drin.`);
    onSaved();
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
            Fehlt noch: {joinLabels(missing)}.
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
