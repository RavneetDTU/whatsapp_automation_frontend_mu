export interface StoreMatchCalendar {
  id: number;
  display_name: string;
  location: string;
}

function storeToken(value: string): string {
  let text = (value || '').toLowerCase();
  for (const word of ['branch', 'store']) {
    text = text.replaceAll(word, ' ');
  }
  return text.replace(/[^a-z0-9]/gi, '');
}

/** Preselect a store only when the lead branch matches exactly one calendar. */
export function matchConnectedStore(
  branch: string | null | undefined,
  calendars: StoreMatchCalendar[],
): number | null {
  const token = storeToken(branch ?? '');
  if (token.length < 4) return null;
  const hits = new Set<number>();
  for (const calendar of calendars) {
    const candidates = [storeToken(calendar.display_name), storeToken(calendar.location)];
    const matched = candidates.some((candidate) => {
      if (!candidate) return false;
      return token === candidate || candidate.startsWith(token) || token.startsWith(candidate);
    });
    if (matched) hits.add(calendar.id);
  }
  if (hits.size !== 1) return null;
  return [...hits][0];
}
