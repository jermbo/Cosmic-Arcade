import { getCollection, type CollectionEntry } from "astro:content";

export type Chapter = {
	entry: CollectionEntry<"rules">;
	/** The last part of the entry's path, used in its URL. */
	id: string;
};

/** The chapters of a game's rulebook, in reading order. A game without rules has none. */
export async function loadRules(slug: string): Promise<Chapter[]> {
	const entries = await getCollection("rules", ({ id }) => id.startsWith(`${slug}/rules/`));
	return entries
		.sort((a, b) => a.data.order - b.data.order)
		.map((entry) => ({ entry, id: entry.id.split("/").pop()! }));
}

/** One path for each game that has rules. */
export async function gamesWithRules() {
	const games = await getCollection("games");
	const all = await Promise.all(games.map(async (game) => ({ game, chapters: await loadRules(game.id) })));
	return all.filter((item) => item.chapters.length > 0);
}
