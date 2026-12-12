import { Star } from 'lucide-react';
import { type FC, useState } from 'react';
import { scoreLabels } from '@/lib/constants';
import { cn } from '@/lib/shadcn-utils';

type Props = {
  score: number;
  onScoreChange: (score: number) => void;
};

export const StarVoting: FC<Props> = ({ score, onScoreChange }) => {
  const [hoveredStar, setHoveredStar] = useState(0);

  return (
    <div className="flex items-center justify-center gap-2 rounded-lg bg-muted">
      {Array.from({ length: 5 }, (_, i) => i + 1).map((star) => (
        <button
          key={star}
          type="button"
          className="touch-manipulation rounded-sm p-2"
          aria-label={`${star} ${star === 1 ? 'Stern' : 'Sterne'}: ${scoreLabels[star]}`}
          onClick={() => onScoreChange(star)}
          onMouseEnter={() => setHoveredStar(star)}
          onMouseLeave={() => setHoveredStar(0)}
        >
          <Star
            aria-hidden
            className={cn(
              'size-8 transition-all active:scale-125',
              star <= (hoveredStar || score) ? 'fill-star text-star' : 'text-muted-foreground/40',
            )}
          />
        </button>
      ))}
    </div>
  );
};
