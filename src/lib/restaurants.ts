/** One row of the restaurant list. Built on the server (see `restaurant-rows.ts`), filtered and sorted in the browser. */
export type RestaurantRow = {
  id: string;
  restaurant: string;
  date: string;
  /** Formatted on the server, so the list needs no date code in the browser. */
  displayDate: string;
  pickerName: string | null;
  costPerPerson: number | null;
  /** The current year's group scores stay hidden until January (or until an admin releases the year), just like on the statistics page. */
  ratingsHidden: boolean;
  overall: number | undefined;
  food: number | undefined;
  ambience: number | undefined;
  pricePerformance: number | undefined;
};

export type RestaurantSort = 'date' | 'rating' | 'cost';

/** Lower-cased and without accents, so "cafe" finds "Café". */
function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/** Missing values always sink to the bottom, whatever the direction. */
function compareDescending(a: number | null | undefined, b: number | null | undefined): number {
  if (a == null || b == null) {
    return (a == null ? 1 : 0) - (b == null ? 1 : 0);
  }

  return b - a;
}

export function filterAndSortRestaurants(rows: RestaurantRow[], query: string, sort: RestaurantSort): RestaurantRow[] {
  const needle = normalize(query);
  const byDate = (a: RestaurantRow, b: RestaurantRow) => b.date.localeCompare(a.date);
  const comparators: Record<RestaurantSort, (a: RestaurantRow, b: RestaurantRow) => number> = {
    date: byDate,
    rating: (a, b) => compareDescending(a.overall, b.overall) || byDate(a, b),
    cost: (a, b) => compareDescending(a.costPerPerson, b.costPerPerson) || byDate(a, b),
  };

  return rows.filter((row) => normalize(row.restaurant).includes(needle)).sort(comparators[sort]);
}
