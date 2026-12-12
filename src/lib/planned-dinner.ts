import { calendarDaysBetween, displayWeekdayDate } from './calendar-date';
import { joinNames } from './rating-outcome';

/**
 * The home page's headline for a dinner that is entered but still ahead: who chose which restaurant. Without a
 * recorded picker it simply names the dinner.
 */
export function plannedDinnerTitle(restaurant: string, pickerName: string | null, pickedByCurrentUser: boolean): string {
  if (pickedByCurrentUser) {
    return `Du hast gewählt: ${restaurant}`;
  }

  return pickerName ? `${pickerName} hat gewählt: ${restaurant}` : `Nächstes Dinner: ${restaurant}`;
}

/** "Dienstag, 15. Dezember · in 3 Tagen", with "morgen" for the day before. */
export function plannedDinnerWhen(date: string, today: string): string {
  const days = calendarDaysBetween(today, date);

  return `${displayWeekdayDate(date)} · ${days === 1 ? 'morgen' : `in ${days} Tagen`}`;
}

/** Who picks once the planned dinners are through: "Danach ist Kevin dran, dann Marc und Jan." */
export function afterPlannedDinnerLine(next: string, following: string[]): string {
  return following.length > 0 ? `Danach ist ${next} dran, dann ${joinNames(following)}.` : `Danach ist ${next} dran.`;
}
