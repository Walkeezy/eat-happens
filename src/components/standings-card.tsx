import { ChevronRight, Star, Trophy } from 'lucide-react';
import type { Route } from 'next';
import NextLink from 'next/link';
import { joinNames } from '@/lib/rating-outcome';
import type { RevealPhase } from '@/lib/standings';
import { yearWinners } from '@/lib/standings';
import type { RankedRestaurant } from '@/lib/statistics';

type Props = {
  phase: RevealPhase;
  /** The current year and how many of its ratings are in. */
  year: number;
  progress: { rated: number; total: number };
  /** The current year's ranking, best first; empty while the year is sealed (no admin released it early). */
  yearRanking: RankedRestaurant[];
  /** The last closed year's ranking, best first; empty when that year has no ratings. */
  lastYearRanking: RankedRestaurant[];
};

const score = (value: number) => value.toFixed(1);

/**
 * The ranking on the home page without breaking the seal: how many of this year's ratings are in, last year's
 * winner, a countdown in December and the fresh verdict in January. Once an admin released the current year early,
 * its verdict takes over right away. The whole card leads to the statistics.
 */
export function StandingsCard({ phase, year, progress, yearRanking, lastYearRanking }: Props) {
  const lastYear = year - 1;
  const isReleased = yearRanking.length > 0;
  const lastYearWinners = yearWinners(lastYearRanking);
  const hasProgress = progress.total > 0;
  const isVerdict = isReleased || (phase.kind === 'verdict' && lastYearWinners.length > 0);
  // The verdict on show: the released current year, else last year's.
  const verdictYear = isReleased ? year : lastYear;
  const ranking = isReleased ? yearRanking : lastYearRanking;
  const winners = isReleased ? yearWinners(yearRanking) : lastYearWinners;

  if (!hasProgress && winners.length === 0) {
    return null;
  }

  const title = isVerdict
    ? `Das Urteil ${verdictYear} ist gefallen`
    : phase.kind === 'countdown'
      ? phase.daysLeft === 1
        ? 'Morgen wird enthüllt'
        : `Noch ${phase.daysLeft} Tage bis zur Enthüllung`
      : `Rangliste ${year}: geheim bis 1.\u00a0Januar`;

  const progressLine =
    progress.rated === progress.total
      ? `Alle ${progress.total} Bewertungen für ${year} sind drin.`
      : `${progress.rated} von ${progress.total} Bewertungen für ${year} sind drin.`;

  const winnerNames = joinNames(winners.map((row) => row.restaurant));
  const runnersUp = ranking.slice(winners.length, winners.length + 2);
  const href = (isVerdict ? `/statistics?year=${verdictYear}` : '/statistics') as Route;

  return (
    <section
      aria-labelledby="standings-title"
      className="relative rounded-xl border bg-card p-4 shadow-xs transition-colors hover:border-primary/40"
    >
      <div className="flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-star/15 text-star-strong">
          <Trophy className="size-5" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="standings-title" className="leading-snug font-semibold">
            {/* The overlay makes the whole card the link to the statistics. */}
            <NextLink href={href} className="after:absolute after:inset-0 after:rounded-xl">
              {title}
            </NextLink>
          </h2>
          {hasProgress && !isVerdict ? <p className="text-sm text-muted-foreground">{progressLine}</p> : null}
        </div>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </div>

      {isVerdict ? (
        <div className="mt-4 border-t pt-4">
          <p className="text-sm text-muted-foreground">{winners.length > 1 ? 'Geteilter Sieg' : 'Sieger'}</p>
          <p className="flex items-baseline gap-2 text-2xl font-bold tracking-tight text-balance">
            <span className="min-w-0">{winnerNames}</span>
            <span className="inline-flex shrink-0 items-center gap-1 text-lg tabular-nums">
              <Star className="size-4 fill-star text-star-strong" aria-hidden />
              {score(winners[0].average)}
            </span>
          </p>
          {runnersUp.length > 0 ? (
            <p className="mt-1 text-sm text-muted-foreground tabular-nums">
              {runnersUp
                .map((row, index) => `${winners.length + index + 1}. ${row.restaurant} ${score(row.average)}`)
                .join(' · ')}
            </p>
          ) : null}
        </div>
      ) : winners.length > 0 ? (
        <p className="mt-3 flex items-center gap-2 border-t pt-3 text-sm">
          <span className="min-w-0 flex-1">
            <span className="text-muted-foreground">
              {winners.length > 1 ? `Geteilter Sieg ${lastYear}: ` : `Sieger ${lastYear}: `}
            </span>
            <span className="font-medium">{winnerNames}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-semibold tabular-nums">
            <Star className="size-3.5 fill-star text-star-strong" aria-hidden />
            {score(winners[0].average)}
          </span>
        </p>
      ) : null}
    </section>
  );
}
