'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { type ActionFailure, AppError, actionFailure } from '@/lib/action-result';
import type { RatingOutcome } from '@/lib/rating-outcome';
import { createRatingSchema } from '@/lib/schemas';
import { verifySession } from '@/lib/verify-session';
import { isUserAssignedToEvent } from '@/services/assignments';
import { getRatingOutcome } from '@/services/rating-outcome';
import { saveRating } from '@/services/ratings';
import type { CreateRatingData } from '@/types/events';

/** On success, also where the group stands on this dinner and the next one to rate, for the sheet's closing view. */
export async function saveRatingAction(
  data: CreateRatingData,
): Promise<{ success: true; outcome: RatingOutcome } | ActionFailure> {
  const { session } = await verifySession();

  try {
    const validatedData = createRatingSchema.parse(data);

    const isAssigned = await isUserAssignedToEvent(session.user.id, validatedData.eventId);
    if (!isAssigned) {
      throw new AppError('Bewerten kannst du nur Dinner, bei denen du dabei warst.');
    }

    await saveRating(session.user.id, validatedData);
    revalidatePath('/', 'layout');

    return { success: true, outcome: await getRatingOutcome(session.user.id, validatedData.eventId) };
  } catch (error) {
    unstable_rethrow(error);
    return actionFailure(error, 'Bewertung konnte nicht gespeichert werden');
  }
}
