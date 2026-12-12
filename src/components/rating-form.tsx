'use client';

import { zodResolver } from '@hookform/resolvers/zod';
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

/** Loaded on demand by RatingDialog, so react-hook-form and zod stay out of the first page load. */
export function RatingForm({ eventId, restaurant, onSaved }: Props) {
  const form = useForm<RatingFormData>({
    resolver: zodResolver(ratingSchema),
    defaultValues: {
      foodScore: 0,
      ambienceScore: 0,
      pricePerformanceScore: 0,
    },
  });

  const onSubmit = async (data: RatingFormData) => {
    // The action revalidates the layout, so the page re-renders with the new rating in the same round trip.
    const result = await saveRatingAction({ eventId, ...data });

    if (!result.success) {
      form.setError('root', { message: result.error });
      return;
    }

    toast.success(`Merci! Deine Bewertung für ${restaurant} ist drin.`);
    onSaved();
  };

  // One message for every category still without stars, instead of the same line under each of them.
  const { errors } = form.formState;
  const missing = ratingCategories.filter(({ key }) => errors[key]).map(({ label }) => label);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {ratingCategories.map(({ key, label }) => (
          <FormField
            key={key}
            control={form.control}
            name={key}
            render={({ field }) => (
              <FormItem>
                <div className="flex items-baseline justify-between gap-3">
                  <FormLabel>{label}</FormLabel>
                  <span aria-live="polite" className="text-sm font-medium">
                    {scoreLabels[field.value] ?? ''}
                  </span>
                </div>
                {/* field.onChange (not setValue) re-validates, so the missing-categories message updates on the first star. */}
                <StarVoting score={field.value} onScoreChange={field.onChange} />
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
