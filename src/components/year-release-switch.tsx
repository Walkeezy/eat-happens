'use client';

import { useId, useState, useTransition } from 'react';
import { releaseYearAction } from '@/actions/year-releases';
import { Button } from '@/components/shadcn/button';
import { cn } from '@/lib/shadcn-utils';

type Props = {
  year: number;
  released: boolean;
  canRelease: boolean;
  /** What the switch says under its label: who released the year, or what still blocks the release. */
  description: string;
};

/**
 * The switch that makes the current year's ratings public. A release cannot be taken back, so turning it on asks
 * once more before it calls the action; once released, the switch stays on and locked.
 */
export function YearReleaseSwitch({ year, released, canRelease, description }: Props) {
  const labelId = useId();
  const descriptionId = useId();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const checked = released || confirming || pending;

  const release = () => {
    startTransition(async () => {
      // The action revalidates the layout, so the page re-renders as released in the same round trip.
      const result = await releaseYearAction(year);
      // Loaded with the first toast, like the toaster itself, so sonner stays out of this page's first-load bundle.
      const { toast } = await import('sonner');

      if (result.success) {
        toast.success(`Die Statistiken ${year} sind jetzt für alle sichtbar`);
      } else {
        toast.error(result.error);
      }
      setConfirming(false);
    });
  };

  return (
    <div className="rounded-xl border bg-card p-4 shadow-xs">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1 space-y-1">
          <p id={labelId} className="font-medium">
            Statistiken {year} freigeben
          </p>
          <p id={descriptionId} className="text-sm text-muted-foreground">
            {description}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-labelledby={labelId}
          aria-describedby={descriptionId}
          disabled={released || !canRelease || pending}
          onClick={() => setConfirming((value) => !value)}
          className={cn(
            'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
            checked ? 'bg-primary' : 'bg-foreground/15',
          )}
        >
          <span
            aria-hidden
            className={cn(
              'pointer-events-none block size-5 rounded-full bg-background shadow-sm ring-0 transition-transform',
              checked ? 'translate-x-5' : 'translate-x-0',
            )}
          />
        </button>
      </div>

      {confirming && !released ? (
        <div className="mt-4 space-y-3 rounded-lg bg-muted p-3">
          <p className="text-sm">
            Danach sehen alle die Ranglisten und Bewertungen von {year}, und in {year} kann kein Dinner mehr geplant werden.
            Das lässt sich nicht rückgängig machen.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" disabled={pending} onClick={() => setConfirming(false)}>
              Abbrechen
            </Button>
            <Button size="sm" disabled={pending} onClick={release}>
              {pending ? 'Wird freigegeben …' : 'Jetzt freigeben'}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
