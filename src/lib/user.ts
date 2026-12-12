export const getInitials = (name: string | null) => {
  if (!name) {
    return '?';
  }

  return name
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
};

export function displayName(user: { firstName?: string | null; name?: string | null; email?: string | null }): string {
  return user.firstName || user.name || user.email || 'Unbekannt';
}

/** "deine Wahl" when the current user chose the restaurant, otherwise "gewählt von Adrian"; null when nobody is recorded. */
export function pickedByLabel(
  picker: { id: string; firstName?: string | null; name?: string | null; email?: string | null } | null | undefined,
  currentUserId: string,
): string | null {
  if (!picker) {
    return null;
  }

  return picker.id === currentUserId ? 'deine Wahl' : `gewählt von ${displayName(picker)}`;
}
