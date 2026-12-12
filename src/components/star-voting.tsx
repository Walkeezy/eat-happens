import { Star } from 'lucide-react';
import { type FC, type KeyboardEvent, useId, useState } from 'react';
import { scoreLabels } from '@/lib/constants';
import { cn } from '@/lib/shadcn-utils';

const stars = [1, 2, 3, 4, 5] as const;

type Props = {
  /** Names the group for screen readers, e.g. "Essen". */
  label: string;
  score: number;
  onScoreChange: (score: number) => void;
  invalid?: boolean;
  /** Marks the star that takes focus when the sheet opens. */
  autoFocus?: boolean;
};

/**
 * Five stars as native radio buttons, drawn as stars: one tab stop per category, arrow keys move the choice and
 * screen readers announce "2 Sterne: Naja, ausgewählt" for free. The keys 1-5 pick a score directly on top.
 */
export const StarVoting: FC<Props> = ({ label, score, onScoreChange, invalid, autoFocus }) => {
  const name = useId();
  const [hoveredStar, setHoveredStar] = useState(0);
  const focusStar = score >= 1 && score <= 5 ? score : 1;

  const onKeyDown = (event: KeyboardEvent<HTMLFieldSetElement>) => {
    if (!/^[1-5]$/.test(event.key)) {
      return;
    }

    event.preventDefault();
    const star = Number(event.key);
    onScoreChange(star);
    event.currentTarget.querySelector<HTMLInputElement>(`input[value="${star}"]`)?.focus();
  };

  return (
    <fieldset
      aria-label={label}
      aria-invalid={invalid || undefined}
      onKeyDown={onKeyDown}
      className="m-0 flex min-w-0 items-center justify-center gap-2 rounded-lg border-0 bg-muted p-0"
    >
      {stars.map((star) => (
        <label
          key={star}
          className="cursor-pointer touch-manipulation rounded-sm p-2 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
          onMouseEnter={() => setHoveredStar(star)}
          onMouseLeave={() => setHoveredStar(0)}
        >
          <input
            type="radio"
            name={name}
            value={star}
            checked={star === score}
            onChange={() => onScoreChange(star)}
            aria-label={`${star} ${star === 1 ? 'Stern' : 'Sterne'}: ${scoreLabels[star]}`}
            data-autofocus={autoFocus && star === focusStar ? true : undefined}
            className="sr-only"
          />
          <Star
            aria-hidden
            className={cn(
              'size-8 transition-all active:scale-125',
              star <= (hoveredStar || score) ? 'fill-star text-star' : 'text-muted-foreground/40',
            )}
          />
        </label>
      ))}
    </fieldset>
  );
};
