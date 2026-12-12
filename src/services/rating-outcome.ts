import 'server-only';
import { and, asc, desc, eq, isNull, lte } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '@/db';
import { event, eventAssignment, rating, user } from '@/db/schema';
import { todayCalendarDate } from '@/lib/calendar-date';
import type { RatingOutcome } from '@/lib/rating-outcome';
import { shouldHideRatings } from '@/lib/ratings-visibility';
import { displayName, pickedByLabel } from '@/lib/user';
import { getReleasedYears } from '@/services/year-releases';

/**
 * What the rating sheet shows once a rating is saved: how far the group is with this dinner (only who has rated,
 * never the scores, which stay hidden until the year's reveal or an early release), and the person's next dinner
 * still waiting for stars.
 */
export async function getRatingOutcome(userId: string, eventId: string): Promise<RatingOutcome> {
  const picker = alias(user, 'picker');

  const [guests, [next], [dinner], releasedYears] = await Promise.all([
    db
      .select({
        id: user.id,
        firstName: user.firstName,
        name: user.name,
        email: user.email,
        ratingId: rating.id,
      })
      .from(eventAssignment)
      .innerJoin(user, eq(user.id, eventAssignment.userId))
      .leftJoin(rating, and(eq(rating.eventId, eventAssignment.eventId), eq(rating.userId, eventAssignment.userId)))
      .where(eq(eventAssignment.eventId, eventId))
      .orderBy(asc(user.firstName)),
    db
      .select({
        eventId: event.id,
        restaurant: event.restaurant,
        date: event.date,
        picker: { id: picker.id, firstName: picker.firstName, name: picker.name, email: picker.email },
      })
      .from(eventAssignment)
      .innerJoin(event, eq(event.id, eventAssignment.eventId))
      .leftJoin(rating, and(eq(rating.eventId, eventAssignment.eventId), eq(rating.userId, eventAssignment.userId)))
      .leftJoin(picker, eq(picker.id, event.pickedByUserId))
      .where(and(eq(eventAssignment.userId, userId), isNull(rating.id), lte(event.date, todayCalendarDate())))
      .orderBy(desc(event.date))
      .limit(1),
    db.select({ date: event.date }).from(event).where(eq(event.id, eventId)).limit(1),
    getReleasedYears(),
  ]);

  return {
    rated: guests.filter((guest) => guest.ratingId !== null).length,
    total: guests.length,
    missing: guests.filter((guest) => guest.ratingId === null).map((guest) => displayName(guest)),
    next: next
      ? {
          eventId: next.eventId,
          restaurant: next.restaurant,
          date: next.date,
          // A left-joined picker comes back with every field null when nobody is recorded.
          pickedBy: pickedByLabel(next.picker?.id ? next.picker : null, userId),
        }
      : null,
    sealed: dinner ? shouldHideRatings(dinner.date, releasedYears) : false,
  };
}
