import type { SortName } from "./catalog";

/** The facts of a game that the filters read. */
export type FilterableGame = {
	ready: boolean;
	mobile: boolean;
	installable: boolean;
	/** URL names of its categories, such as "puzzle". */
	categories: string[];
};

export type Filters = {
	ready: boolean;
	mobile: boolean;
	installable: boolean;
	/** The URL name of the category that is on, if any. */
	category?: string;
	sort: SortName;
};

export const TOGGLES = ["ready", "mobile", "installable"] as const;
const SORT_NAMES: SortName[] = ["az", "newest", "most-ready"];

export const NO_FILTERS: Filters = { ready: false, mobile: false, installable: false, sort: "az" };

/**
 * Reads the filters from the URL query, such as "?category=puzzle&installable".
 * A name or value that the page does not know is ignored.
 */
export function readFilters(query: URLSearchParams, categories: readonly string[]): Filters {
	const category = query.get("category") ?? undefined;
	const sort = query.get("sort") as SortName | null;
	return {
		ready: query.has("ready"),
		mobile: query.has("mobile"),
		installable: query.has("installable"),
		category: category && categories.includes(category) ? category : undefined,
		sort: sort && SORT_NAMES.includes(sort) ? sort : "az",
	};
}

/** The URL query of the filters. A to Z and the toggles that are off are left out. */
export function writeFilters(filters: Filters): string {
	const parts: string[] = [];
	if (filters.category) parts.push(`category=${encodeURIComponent(filters.category)}`);
	for (const toggle of TOGGLES) if (filters[toggle]) parts.push(toggle);
	if (filters.sort !== "az") parts.push(`sort=${filters.sort}`);
	return parts.length ? `?${parts.join("&")}` : "";
}

export function hasFilters(filters: Filters): boolean {
	return Boolean(filters.category) || TOGGLES.some((toggle) => filters[toggle]);
}

/** True when the game passes the toggles that are on. */
function passesToggles(game: FilterableGame, filters: Filters): boolean {
	return TOGGLES.every((toggle) => !filters[toggle] || game[toggle]);
}

/** True when the game passes all filters that are on (AND). */
export function matches(game: FilterableGame, filters: Filters): boolean {
	return passesToggles(game, filters) && (!filters.category || game.categories.includes(filters.category));
}

/** The count on each category chip: its games that pass the other filters that are on. */
export function categoryCounts(games: FilterableGame[], filters: Filters, categories: readonly string[]) {
	const counts = new Map(categories.map((category) => [category, 0]));
	for (const game of games) {
		if (!passesToggles(game, filters)) continue;
		for (const category of game.categories) counts.set(category, (counts.get(category) ?? 0) + 1);
	}
	return counts;
}
