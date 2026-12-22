/** How many days a game shows "New" or "Updated". */
export const FRESH_DAYS = 21;

export type FreshBadge = "new" | "updated";

const DAY_MS = 86_400_000;

/** Whole days from one ISO day (YYYY-MM-DD) to another. */
function daysBetween(from: string, to: string): number {
	return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

const isFresh = (day: string | undefined, today: string) =>
	day !== undefined && daysBetween(day, today) >= 0 && daysBetween(day, today) < FRESH_DAYS;

/**
 * The badge of a game on the day of a visit. "New" for 21 days after the date of its entry,
 * "Updated" for 21 days after its update date. "New" wins when both are true.
 */
export function freshBadge(added: string, updated: string | undefined, today: string): FreshBadge | undefined {
	if (isFresh(added, today)) return "new";
	if (isFresh(updated, today)) return "updated";
	return undefined;
}

/** The ISO day of a date in the visitor's own time zone. */
export function localDay(date = new Date()): string {
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
