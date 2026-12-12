/** A dinner as the rating sheet needs it: what to rate and the line under the title. */
export type DinnerToRate = {
  eventId: string;
  restaurant: string;
  date: string;
  /** "gewählt von Adrian", "deine Wahl", or null when nobody is recorded (see pickedByLabel). */
  pickedBy: string | null;
};

/** Returned by saveRatingAction: where the group stands on the rated dinner, and what to rate next. */
export type RatingOutcome = {
  rated: number;
  total: number;
  /** Display names of the guests who have not rated this dinner yet. */
  missing: string[];
  /** The person's newest dinner still waiting for their stars, if any. */
  next: DinnerToRate | null;
  /** Whether the dinner's scores are still sealed: its year is running and no admin released it early. */
  sealed: boolean;
};

/** "Marc", "Marc und Nino", "Jan, Marc und Nino". */
export function joinNames(names: string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} und ${names.at(-1)}`;
}

/**
 * The group's progress after a rating, in the voice of the group. Only who has rated is told, never how: scores
 * of the current year stay sealed until the reveal on 1 January, unless an admin released the year early.
 */
export function progressLine({ rated, total, missing, sealed }: RatingOutcome): string {
  if (missing.length === 0) {
    return sealed
      ? `Alle ${total} haben bewertet. Das Ergebnis gibt's am 1. Januar.`
      : `Alle ${total} haben bewertet. Das Urteil steht.`;
  }
  if (missing.length === 1) {
    return `${rated} von ${total} haben bewertet. Nur noch ${missing[0]} fehlt.`;
  }
  return `${rated} von ${total} haben bewertet. Es fehlen noch ${joinNames(missing)}.`;
}
