export const ratingCategories = [
  { key: 'foodScore', label: 'Essen', shortLabel: 'Essen' },
  { key: 'ambienceScore', label: 'Ambiente/Service', shortLabel: 'Ambiente' },
  { key: 'pricePerformanceScore', label: 'Preis-Leistung', shortLabel: 'P/L' },
] as const;

/** What each star means, shown next to the category once a star is picked, so everyone rates on the same scale. */
export const scoreLabels: Record<number, string> = {
  1: 'Nie wieder',
  2: 'Naja',
  3: 'Solide',
  4: 'Gerne wieder',
  5: 'Hall of Fame',
};
