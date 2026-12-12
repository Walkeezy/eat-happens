import { describe, expect, it } from 'vitest';
import { determineNextPicker, pickRotation, type RotationCandidate, upcomingPickers } from './pick-rotation';

const users: RotationCandidate[] = pickRotation.map((label) => ({
  id: label.toLowerCase(),
  name: `${label} Muster`,
  firstName: label,
  email: `${label.toLowerCase()}@example.com`,
}));

/** Events are stored newest first, so the helper takes the chronological order and reverses it. */
const history = (...pickedByUserIds: (string | null)[]) =>
  pickedByUserIds.map((pickedByUserId) => ({ pickedByUserId })).reverse();

describe('determineNextPicker', () => {
  it('starts at the top of the rotation without any events', () => {
    expect(determineNextPicker(users, [])).toMatchObject({ name: 'Nino', isMakeUpTurn: false });
  });

  it('returns the matched user', () => {
    expect(determineNextPicker(users, []).user?.id).toBe('nino');
  });

  it('follows the regular order', () => {
    expect(determineNextPicker(users, history('nino'))).toMatchObject({ name: 'Kevin', isMakeUpTurn: false });
    expect(determineNextPicker(users, history('nino', 'kevin'))).toMatchObject({ name: 'Marc', isMakeUpTurn: false });
  });

  it('wraps around after the last person', () => {
    const full = history('nino', 'kevin', 'marc', 'jan', 'adrian', 'remo');

    expect(determineNextPicker(users, full)).toMatchObject({ name: 'Nino', isMakeUpTurn: false });
  });

  it('gives the turn back to whoever was passed over', () => {
    // Marc was next in line but Jan picked instead.
    const events = history('nino', 'kevin', 'jan');

    expect(determineNextPicker(users, events)).toMatchObject({ name: 'Marc', isMakeUpTurn: true });
  });

  it('continues the regular order after the make-up turn is taken', () => {
    // Marc was passed over, took his make-up turn afterwards - Jan already picked, so Adrian is next.
    const events = history('nino', 'kevin', 'jan', 'marc');

    expect(determineNextPicker(users, events)).toMatchObject({ name: 'Adrian', isMakeUpTurn: false });
  });

  it('drops the make-up turn when the same person is passed over twice', () => {
    // Marc was passed over by Jan and then by Adrian - the regular order resumes with Remo.
    const events = history('nino', 'kevin', 'jan', 'adrian');

    expect(determineNextPicker(users, events)).toMatchObject({ name: 'Remo', isMakeUpTurn: false });
  });

  it('never names the person who just picked', () => {
    // Remo picked while it was Nino's turn, so Nino is owed - and then takes that make-up turn.
    // The regular order must have moved past Nino by then, otherwise he is named twice in a row.
    expect(determineNextPicker(users, history('remo', 'nino'))).toMatchObject({ name: 'Kevin', isMakeUpTurn: false });
  });

  it('keeps the regular order moving when the make-up turn wraps the rotation', () => {
    // Marc picked twice, so Jan was passed over, took his make-up turn, and Adrian followed in regular order.
    const events = history('kevin', 'marc', 'marc', 'jan', 'adrian');

    expect(determineNextPicker(users, events)).toMatchObject({ name: 'Remo', isMakeUpTurn: false });
  });

  it('does not stall on events without a recorded picker', () => {
    // Nobody was recorded for the third dinner, so Marc is owed and the regular order moves on to Jan.
    expect(determineNextPicker(users, history('nino', 'kevin', null))).toMatchObject({ name: 'Marc', isMakeUpTurn: true });
    expect(determineNextPicker(users, history('nino', 'kevin', null, null))).toMatchObject({
      name: 'Jan',
      isMakeUpTurn: false,
    });
  });

  it('treats a picker outside the rotation like an unknown picker', () => {
    const events = history('nino', 'kevin', 'guest');

    expect(determineNextPicker(users, events)).toMatchObject({ name: 'Marc', isMakeUpTurn: true });
  });

  it('still names the person when no user account matches the rotation label', () => {
    const withoutKevin = users.filter((user) => user.id !== 'kevin');

    expect(determineNextPicker(withoutKevin, history('nino'))).toMatchObject({
      name: 'Kevin',
      user: null,
      isMakeUpTurn: false,
    });
  });

  it('matches users by full name or email when the first name is missing', () => {
    const [nino, kevin] = users;
    const sparse: RotationCandidate[] = [
      { ...nino, firstName: null },
      { ...kevin, firstName: null, name: null },
    ];

    expect(determineNextPicker(sparse, []).user?.id).toBe('nino');
    expect(determineNextPicker(sparse, history('nino')).user?.id).toBe('kevin');
  });

  it('reads the event list newest first', () => {
    const newestFirst = [{ pickedByUserId: 'kevin' }, { pickedByUserId: 'nino' }];

    expect(determineNextPicker(users, newestFirst)).toMatchObject({ name: 'Marc', isMakeUpTurn: false });
  });
});

describe('upcomingPickers', () => {
  const names = (events: { pickedByUserId: string | null }[]) => upcomingPickers(users, events, 2).map(({ name }) => name);

  it('continues the regular order after the next picker', () => {
    // Marc is next, then Jan and Adrian.
    expect(names(history('nino', 'kevin'))).toEqual(['Jan', 'Adrian']);
  });

  it('wraps around the end of the rotation', () => {
    // Adrian is next, then Remo and Nino.
    expect(names(history('nino', 'kevin', 'marc', 'jan'))).toEqual(['Remo', 'Nino']);
  });

  it('returns to the regular order after a make-up turn', () => {
    // Jan picked in Marc's place: Marc makes up, then the order goes on after Jan.
    expect(names(history('nino', 'kevin', 'jan'))).toEqual(['Adrian', 'Remo']);
  });

  it('never repeats someone when asked for more than the rotation holds', () => {
    expect(upcomingPickers(users, [], 10)).toHaveLength(pickRotation.length - 1);
  });

  it('keeps the label when nobody matches it', () => {
    const withoutJan = users.filter((user) => user.firstName !== 'Jan');

    expect(upcomingPickers(withoutJan, history('nino', 'kevin'), 1)).toEqual([{ name: 'Jan', user: null }]);
  });
});
