import { getCollection, getEntry, type CollectionEntry } from "astro:content";

export type Chapter = {
	entry: CollectionEntry<"rules">;
	/** The file name of the chapter, used in its URL. */
	id: string;
};

/**
 * The chapters of a game's rulebook, in reading order. They come from the rules folder of the
 * game's project. A game with no build or no rules has none.
 */
export async function loadRules(game: CollectionEntry<"games">): Promise<Chapter[]> {
	const build = game.data.build ? await getEntry(game.data.build) : undefined;
	if (!build) return [];
	const folder = build.data.folder.split(/[\\/]/).pop();
	const entries = await getCollection("rules", ({ id }) => id.startsWith(`${folder}/rules/`));
	return entries
		.sort((a, b) => a.data.order - b.data.order)
		.map((entry) => ({ entry, id: entry.id.split("/").pop()! }));
}

/** One path for each game that has rules. */
export async function gamesWithRules() {
	const games = await getCollection("games");
	const all = await Promise.all(games.map(async (game) => ({ game, chapters: await loadRules(game) })));
	return all.filter((item) => item.chapters.length > 0);
}
