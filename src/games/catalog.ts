import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { engineLabel, kindLabel, statusLabel } from './game-fields';

export type CatalogGame = {
	entry: CollectionEntry<'games'>;
	slug: string;
	number: number;
	title: string;
	tagline: string;
	status: string;
	statusRaw: CollectionEntry<'games'>['data']['status'];
	kind: string;
	engine?: string;
	hasPlay: boolean;
	palette: CollectionEntry<'games'>['data']['palette'];
	art?: CollectionEntry<'games'>['data']['art'];
	date: Date;
	platforms?: string[];
	inputs?: string[];
};

export async function loadGameCatalog(): Promise<CatalogGame[]> {
	const entries = await getCollection('games');
	const sorted = [...entries].sort((a, b) => a.data.title.localeCompare(b.data.title));

	return Promise.all(
		sorted.map(async (entry, index) => {
			const game = entry.data;
			const build =
				game.kind === 'video' && game.build ? await getEntry(game.build) : undefined;

			return {
				entry,
				slug: entry.id,
				number: index + 1,
				title: game.title,
				tagline: game.tagline,
				status: statusLabel(game.status),
				statusRaw: game.status,
				kind: kindLabel(game.kind),
				engine: build ? engineLabel(build.data.engine) : undefined,
				hasPlay: Boolean(build),
				palette: game.palette,
				art: game.art,
				date: game.date,
				platforms: game.kind === 'video' ? game.platforms : undefined,
				inputs: game.kind === 'video' ? game.inputs : undefined,
			};
		}),
	);
}

export function catalogCounts(games: CatalogGame[]) {
	const playable = games.filter((g) => g.statusRaw === 'playable' || g.statusRaw === 'released').length;
	const prototype = games.filter((g) => g.statusRaw === 'prototype').length;
	return { total: games.length, playable, prototype };
}

export function neighborsInCatalog(games: CatalogGame[], slug: string, count = 3): CatalogGame[] {
	const index = games.findIndex((g) => g.slug === slug);
	if (index < 0) return games.slice(0, count);
	const out: CatalogGame[] = [];
	for (let i = 1; i <= count; i++) {
		out.push(games[(index + i) % games.length]);
	}
	return out;
}