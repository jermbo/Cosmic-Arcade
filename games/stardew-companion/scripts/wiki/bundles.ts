// Reads the standard and the remixed bundles.
import type { Bundle, BundleData, BundleItem, ItemCount, Quality, RemixSlot, Room } from '../../src/core/types.ts';
import type { Gaps } from './gaps.ts';
import { itemCounts } from './items.ts';
import type { Pages } from './items.ts';
import { findTables, findTemplates, plain, readTable, section, slug, toNumber } from './wikitext.ts';
import type { Cell } from './wikitext.ts';

const ROOMS = ['Crafts Room', 'Pantry', 'Fish Tank', 'Boiler Room', 'Bulletin Board', 'Vault'];

export function readBundles(pages: Pages, gaps: Gaps): BundleData {
	const standardPage = section(pages.Bundles, 'Standard Bundles');
	const remixedPage = pages['Remixed Bundles'];
	const rooms: Room[] = ROOMS.map((name) => ({ id: slug(name), name, reward: readRoomReward(section(standardPage, name)) }));
	const standard = rooms.flatMap((room) => readBundleTables(section(standardPage, room.name), room.id, '', gaps));
	const missing = { ...readBundleTables(section(standardPage, 'Abandoned JojaMart'), 'abandoned-jojamart', '', gaps)[0], name: 'Missing Bundle' };

	const slots: RemixSlot[] = [];
	const bundles: Bundle[] = [];
	for (const room of rooms) {
		for (const place of splitPlaces(section(remixedPage, room.name))) {
			const found = readBundleTables(place, room.id, 'remix-', gaps);
			// "(3 chosen at random)" for a room with one list. No words: the farm gets all of them, or one of the "or" bundles.
			const chosen = Number(/'\((\d+) chosen at random\)/.exec(place)?.[1]);
			const hasChoice = /'''or'''/.test(place);
			slots.push({ room: room.id, count: chosen || (hasChoice ? 1 : found.length), bundles: found.map((bundle) => bundle.id) });
			bundles.push(...found);
		}
	}
	return { rooms, standard, remixed: { slots, bundles }, missing };
}

/** The parts under "Bundle 1", "Bundle 2" and so on. */
function splitPlaces(room: string): string[] {
	return room.split(/^===\s*Bundles?(?: \d)?\s*===\s*$/m).slice(1);
}

function readRoomReward(text: string): string {
	const table = findTables(text).find(({ source }) => /Reward/.test(source) && !/!\s*id=/.test(source));
	return (table && plain(readTable(table.source)[0]?.at(-1)?.text)) ?? '';
}

function readBundleTables(text: string, room: string, prefix: string, gaps: Gaps): Bundle[] {
	return findTables(text)
		.filter(({ source }) => /!\s*id=/.test(source))
		.map(({ source }) => readBundle(source, room, prefix, gaps));
}

function readBundle(source: string, room: string, prefix: string, gaps: Gaps): Bundle {
	const [header, ...body] = readTable(source);
	const heading = plain(header[0].text) ?? '';
	const name = heading.replace(/\s*\(\d+ items chosen at random\)/, '');
	const shown = Number(/\((\d+) items chosen at random\)/.exec(heading)?.[1]);
	const rewardRow = body.find((row) => row.some((cell) => /Reward:/.test(cell.text)));
	const itemRows = body.filter((row) => row !== rewardRow);
	const rows = readItemRows(itemRows);
	const gold = toNumber(plain(source.match(/<p>(.*?)<\/p>/)?.[1]));

	for (const item of rows.flat()) if (!item.source) gaps.add('Bundle items with no source on the bundle page', `${name}: ${item.item}`);
	return {
		id: prefix + slug(name),
		name: name.replace(/ Bundle$/, ''),
		room,
		pick: (source.match(/Bundle Slot\.png/g) ?? []).length,
		rows,
		...(shown ? { shown } : {}),
		...(gold ? { gold } : {}),
		reward: rewardRow ? readReward(rewardRow.at(-1)?.text ?? '') : null,
	};
}

/** "{{Name|Keg|1}}" or "[[Deluxe Bait]] (30)". */
function readReward(text: string): ItemCount | null {
	const [counted] = itemCounts(text);
	const [, name, count] = /^(.*) \((\d+)\)$/.exec(plain(text) ?? '') ?? [];
	return counted ?? (name ? { item: slug(name), count: Number(count) } : null);
}

/** A row is an item cell and a source cell. A source can cover the rows under it. */
function readItemRows(rows: Cell[][]): BundleItem[][] {
	const found: BundleItem[][] = [];
	let shared = { text: '', left: 0 };
	for (const row of rows) {
		const at = row.findIndex((cell) => /\{\{\s*(Name|Quality)\s*\|/i.test(cell.text));
		if (at < 0) continue;
		const sourceCell = row[at + 1];
		if (sourceCell) shared = { text: sourceCell.text, left: Number(/rowspan\s*=\s*"?(\d+)/.exec(sourceCell.attributes)?.[1] ?? 1) };
		const source = shared.left > 0 ? shared.text : '';
		shared.left--;
		found.push(readChoices(row[at].text, source));
	}
	return found;
}

/** One cell can hold more than one item: the farm gets one of them. */
function readChoices(itemText: string, sourceText: string): BundleItem[] {
	const parts = itemText.split(/(?=\{\{\s*(?:Name|Quality)\s*\|)/i).filter((part) => /^\{\{/.test(part));
	const sources = [...sourceText.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((match) => match[1]);
	return parts.map((part, at) => ({ ...readBundleItem(part), source: plain(sources.length === parts.length ? sources[at] : sourceText) }));
}

function readBundleItem(text: string): Omit<BundleItem, 'source'> {
	const [starred] = findTemplates(text, 'Quality');
	if (starred) {
		return { item: slug(starred.args[0]), count: Number(/\((\d+)\)/.exec(text)?.[1] ?? 1), quality: starred.args[1].toLowerCase() as Quality };
	}
	return { ...itemCounts(text)[0], quality: null };
}
