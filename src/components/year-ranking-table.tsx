import { Star } from 'lucide-react';
import NextLink from 'next/link';
import { RestaurantLink, restaurantHref } from '@/components/restaurant-link';
import { type Column, Table } from '@/components/table';
import { cn } from '@/lib/shadcn-utils';
import { competitionRanks, type RankedRestaurant } from '@/lib/statistics';

type RankedRow = RankedRestaurant & { rank: number };

const columns: Column<RankedRow>[] = [
  {
    id: 'rank',
    header: '#',
    className: 'w-10',
    cell: (row) => (
      <span className="inline-flex w-6 justify-center text-xs font-bold text-muted-foreground">{row.rank}</span>
    ),
  },
  {
    id: 'restaurant',
    header: 'Restaurant',
    className: 'whitespace-normal',
    cell: (row) => <RestaurantLink id={row.id}>{row.restaurant}</RestaurantLink>,
  },
  {
    id: 'average',
    header: 'Ø',
    cell: (row) => (
      <div className="flex items-center gap-1">
        <Star className="size-3.5 fill-star text-star-strong" />
        <span className="font-bold">{row.average.toFixed(1)}</span>
      </div>
    ),
  },
  {
    id: 'ratingCount',
    header: 'Bewertungen',
    className: 'hidden text-right sm:table-cell',
    cell: (row) => <span className="text-muted-foreground">{row.ratingCount}</span>,
  },
];

/** Step height and colour by rank, so a shared first place stands equally tall. Gold is the stars' colour. */
const steps: Record<number, string> = {
  1: 'h-28 bg-star sm:h-32',
  2: 'h-20 bg-medal-silver sm:h-24',
  3: 'h-14 bg-medal-bronze sm:h-16',
};

/** Second, first, third from left to right; the list itself stays in rank order for screen readers. */
const placeOrder = ['order-2', 'order-1', 'order-3'];

function Podium({ rows }: { rows: RankedRow[] }) {
  return (
    <ol aria-label="Podest" className="mx-auto grid max-w-2xl grid-cols-3 items-end gap-2 pt-3 sm:gap-3">
      {rows.map((row, index) => (
        <li key={row.id} className={cn('flex min-w-0 flex-col items-center text-center', placeOrder[index])}>
          <NextLink
            href={restaurantHref(row.id)}
            className="type-display line-clamp-3 rounded-xs text-sm leading-tight [overflow-wrap:anywhere] hyphens-auto underline decoration-muted-foreground/40 underline-offset-4 hover:decoration-current sm:text-lg"
          >
            <span className="sr-only">Platz {row.rank}: </span>
            {row.restaurant}
          </NextLink>
          <span className="mt-1 mb-2 inline-flex items-center gap-1 text-sm font-bold tabular-nums">
            <Star className="size-3.5 fill-star text-star-strong" aria-hidden />
            {row.average.toFixed(1)}
          </span>
          <div
            aria-hidden
            className={cn(
              'flex w-full items-start justify-center rounded-t-xl pt-2 text-medal-foreground',
              steps[row.rank] ?? steps[3],
            )}
          >
            <span className="type-display text-4xl leading-none sm:text-5xl">{row.rank}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** The year's ranking: the top three on a podium, everyone after them in the table below. */
export const YearRankingTable = ({ events }: { events: RankedRestaurant[] }) => {
  const ranks = competitionRanks(events);
  const rows = events.map((row, index) => ({ ...row, rank: ranks[index] }));
  const rest = rows.slice(3);

  return (
    <div className="space-y-4">
      <Podium rows={rows.slice(0, 3)} />
      {rest.length > 0 ? (
        <Table rows={rest} columns={columns} rowKey={(row) => row.id} rowHref={(row) => restaurantHref(row.id)} />
      ) : null}
    </div>
  );
};
