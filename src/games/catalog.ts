import { getCollection, getEntry, type CollectionEntry } from "astro:content";
import { categorySlug, engineLabel, kindLabel, type Category } from "./game-fields";
import { compareVersions, readinessLabel, readinessOf, type Readiness } from "./readiness";

export type CatalogGame = {
	entry: CollectionEntry<"games">;
	slug: string;
	/** The cabinet number: the place of the game by date, oldest is 1. */
	number: number;
	title: string;
	tagline: string;
	/** The ISO day the game joined the arcade. */
	date: string;
	/** The version of the build. An idea has none. */
	version?: string;
	readiness: Readiness;
	/** "v1.0.0", "Prototype" or "Idea". */
	readinessLabel: string;
	mobileReady: boolean;
	installable: boolean;
	/** The ISO day of the last release worth calling out. */
	updated?: string;
	categories: Category[];
	categorySlugs: string[];
	kind: string;
	engine?: string;
	hasPlay: boolean;
	palette: CollectionEntry<"games">["data"]["palette"];
	art?: CollectionEntry<"games">["data"]["art"];
	platforms?: string[];
	inputs?: string[];
};

export type SortName = "az" | "newest" | "most-ready";

type Sortable = Pick<CatalogGame, "title" | "date" | "version">;

const byTitle = (a: Sortable, b: Sortable) => a.title.localeCompare(b.title);

/** The order of each sort. Each tie sorts A to Z. */
export const SORTS: Record<SortName, (a: Sortable, b: Sortable) => number> = {
	az: byTitle,
	newest: (a, b) => b.date.localeCompare(a.date) || byTitle(a, b),
	"most-ready": (a, b) => compareVersions(b.version, a.version) || byTitle(a, b),
};

/** Oldest first, ties A to Z: the order that gives the cabinet numbers. */
const byCabinet = (a: Sortable, b: Sortable) => a.date.localeCompare(b.date) || byTitle(a, b);

/** The cabinet number of each game, by its key. */
export function cabinetNumbers<T extends Sortable>(games: T[], key: (game: T) => string): Map<string, number> {
	return new Map([...games].sort(byCabinet).map((game, index) => [key(game), index + 1]));
}

/** The place of each game in each sort, so the browser can order the cards with no rules of its own. */
export function sortPlaces(games: CatalogGame[]): Map<string, Record<SortName, number>> {
	const places = new Map(games.map((game) => [game.slug, { az: 0, newest: 0, "most-ready": 0 }]));
	for (const name of Object.keys(SORTS) as SortName[]) {
		[...games].sort(SORTS[name]).forEach((game, index) => {
			places.get(game.slug)![name] = index;
		});
	}
	return places;
}

/** Every game, A to Z by title. */
export async function loadGameCatalog(): Promise<CatalogGame[]> {
	const entries = await getCollection("games");

	const games = await Promise.all(
		entries.map(async (entry) => {
			const game = entry.data;
			const build = game.build ? await getEntry(game.build) : undefined;
			const version = build?.data.version;

			return {
				entry,
				slug: entry.id,
				number: 0,
				title: game.title,
				tagline: game.tagline,
				date: game.date.toISOString().slice(0, 10),
				version,
				readiness: readinessOf(version),
				readinessLabel: readinessLabel(version),
				mobileReady: game.platforms?.includes("mobile") ?? false,
				installable: build?.data.installable ?? false,
				updated: build?.data.updated,
				categories: game.categories,
				categorySlugs: game.categories.map(categorySlug),
				kind: kindLabel(game.kind),
				engine: build ? engineLabel(build.data.engine) : undefined,
				hasPlay: Boolean(build),
				palette: game.palette,
				art: game.art,
				platforms: game.platforms,
				inputs: game.inputs,
			} satisfies CatalogGame;
		}),
	);

	const numbers = cabinetNumbers(games, (game) => game.slug);
	for (const game of games) game.number = numbers.get(game.slug)!;
	return games.sort(byTitle);
}

export function catalogCounts(games: CatalogGame[]) {
	const ready = games.filter((g) => g.readiness === "ready").length;
	const prototype = games.filter((g) => g.readiness === "prototype").length;
	return { total: games.length, ready, prototype };
}

export function neighborsInCatalog(
	games: CatalogGame[],
	slug: string,
	count = 3,
): CatalogGame[] {
	const index = games.findIndex((g) => g.slug === slug);
	if (index < 0) return games.slice(0, count);
	const out: CatalogGame[] = [];
	for (let i = 1; i <= count; i++) {
		out.push(games[(index + i) % games.length]);
	}
	return out;
}
