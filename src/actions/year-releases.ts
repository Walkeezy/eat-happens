'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { z } from 'zod';
import { type ActionResult, AppError, actionFailure } from '@/lib/action-result';
import { calendarYear, todayCalendarDate } from '@/lib/calendar-date';
import { requireAdmin } from '@/lib/verify-session';
import { releaseYear } from '@/services/year-releases';

const releaseYearSchema = z.number().int();

export async function releaseYearAction(year: number): Promise<ActionResult> {
  const { user } = await requireAdmin();

  try {
    const validatedYear = releaseYearSchema.parse(year);
    // Past years are public anyway, future ones have nothing to show yet.
    if (validatedYear !== calendarYear(todayCalendarDate())) {
      throw new AppError('Nur das laufende Jahr kann freigegeben werden');
    }

    await releaseYear(validatedYear, user.id);
    // Scores show up on every page - the overview, the restaurants and the statistics.
    revalidatePath('/', 'layout');

    return { success: true };
  } catch (error) {
    unstable_rethrow(error);
    return actionFailure(error, 'Statistiken konnten nicht freigegeben werden');
  }
}
