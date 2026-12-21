import { BOSSES } from './data/bosses.ts';
import { CHARMS } from './data/charms.ts';
import { NUMBERS } from './data/numbers.ts';
import { PACKS } from './data/packs.ts';
import { TRICKS } from './data/tricks.ts';
import { UPGRADES } from './data/upgrades.ts';
import { isBoss, type RunState } from './run.ts';
import { slotsFull } from './shop.ts';
import type { KlonkTable } from './table.ts';

// Play-test commands in the browser console: `klonk.help()`. On in dev, or with ?dev in the address.
// Documented in docs/initiatives/solitary/klonk/play-test-commands.md: change both together.

/** What the commands need from the Klonk screen. */
export interface KlonkDevHost {
	run(): RunState | null;
	/** The table in play, if one is. */
	table(): KlonkTable | null;
	/** Show the run again after a change: the table as it is, or the shop. Saves it. */
	redraw(): void;
	/** Deal a fresh table at the run's index. */
	deal(): void;
	/** Go to the shop with fresh packs. */
	shop(): void;
}

const SUITS = 'SHDC';
const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

/** "AH", "10s", "qd", or 0–51, to a card id. */
function cardId(card: string | number): number | null {
	if (typeof card === 'number') return card >= 0 && card < 52 ? card : null;
	const m = /^(a|[2-9]|10|j|q|k)\s*([shdc])$/i.exec(card.trim());
	if (!m) return null;
	return SUITS.indexOf(m[2].toUpperCase()) * 13 + RANKS.indexOf(m[1].toUpperCase()) - 1;
}

const cardName = (id: number) => `${RANKS[(id % 13) + 1]}${'♠♥♦♣'[Math.floor(id / 13)]}`;

export function installKlonkDev(host: KlonkDevHost) {
	const say = (text: string) => {
		console.info(`%cKlonk%c ${text}`, 'background:#e8b23a;color:#1d1a24;font-weight:700;padding:1px 5px', '');
		return undefined;
	};
	/** Runs `fn` with the run, or says why it can't. */
	const withRun = (fn: (run: RunState) => string | void) => {
		const run = host.run();
		if (!run) return say('Start or continue a Klonk run first.');
		const text = fn(run);
		if (text) say(text);
		return undefined;
	};
	const pickFrom = (kind: string, ids: string[], id: string | undefined, use: (id: string) => string | void) => {
		if (!id || !ids.includes(id)) {
			say(`${id ? `No ${kind} "${id}". ` : ''}${kind[0].toUpperCase() + kind.slice(1)}s: ${ids.join(', ')}`);
			return undefined;
		}
		return withRun(() => use(id));
	};

	const commands = {
		help() {
			console.table({
				'klonk.coins(50)': 'Add Coins',
				'klonk.charm("pennyJar")': 'Add a Charm. No name lists them',
				'klonk.trick("hold")': 'Add a Trick. No name lists them',
				'klonk.upgrade("AH", "gold")': 'Upgrade a card. "random" for a random card; a 3rd number does several',
				'klonk.drop("pennyJar")': 'Remove a Charm or Trick',
				'klonk.passes(1)': 'Add passes to this table',
				'klonk.score()': 'Set the score to the target. A number adds that many points',
				'klonk.table(4)': 'Deal table 4 now (endless past 9)',
				'klonk.boss("muzzle")': 'Deal the next boss table with this twist. No name lists them',
				'klonk.shop()': 'Go to the shop with fresh packs',
				'klonk.pack("foilCharm")': 'Put this pack first in the shop. No name lists them',
				'klonk.list()': 'All the ids',
				'klonk.run()': 'The run state (for a look)',
			});
			return undefined;
		},
		coins(n = 50) {
			return withRun((run) => {
				run.coins = Math.max(0, run.coins + n);
				host.redraw();
				return `${run.coins} Coins.`;
			});
		},
		charm(id?: string) {
			return pickFrom('charm', Object.keys(CHARMS), id, (charm) => {
				const run = host.run()!;
				if (run.charms.includes(charm)) return `You already have ${CHARMS[charm].name}.`;
				if (slotsFull(run, 'charm')) return `Charm slots are full (${NUMBERS.charmSlots}). klonk.drop("${run.charms[0]}") makes room.`;
				run.charms.push(charm);
				host.redraw();
				return `Added ${CHARMS[charm].name}. Pass and Second Wind Charms start next table.`;
			});
		},
		trick(id?: string) {
			return pickFrom('trick', Object.keys(TRICKS), id, (trick) => {
				const run = host.run()!;
				if (slotsFull(run, 'trick')) return `Trick slots are full (${NUMBERS.trickSlots}). klonk.drop("${run.tricks[0]}") makes room.`;
				run.tricks.push(trick);
				host.redraw();
				return `Added ${TRICKS[trick].name}.`;
			});
		},
		upgrade(card: string | number = 'random', kind = 'gold', count = 1) {
			if (!UPGRADES[kind]) return say(`No upgrade "${kind}". Upgrades: ${Object.keys(UPGRADES).join(', ')}`);
			return withRun((run) => {
				const ids: number[] = [];
				if (card === 'random') {
					const plain = [...Array(52).keys()].filter((id) => !(id in run.upgrades));
					for (let i = 0; i < count && plain.length; i++) ids.push(...plain.splice(Math.floor(Math.random() * plain.length), 1));
				} else {
					const id = cardId(card);
					if (id === null) return `Can't read "${card}". Try "AH", "10S", "QD" or a number 0–51.`;
					ids.push(id);
				}
				for (const id of ids) run.upgrades[id] = kind;
				host.redraw();
				return `${UPGRADES[kind].name}: ${ids.map(cardName).join(' ')}.`;
			});
		},
		drop(id: string) {
			return withRun((run) => {
				if (run.charms.includes(id)) run.charms = run.charms.filter((c) => c !== id);
				else if (run.tricks.includes(id)) run.tricks.splice(run.tricks.indexOf(id), 1);
				else return `You have no "${id}". Charms: ${run.charms.join(', ') || 'none'}. Tricks: ${run.tricks.join(', ') || 'none'}.`;
				host.redraw();
				return `Dropped ${id}.`;
			});
		},
		passes(n = 1) {
			return withRun((run) => {
				if (!host.table() || !run.table) return 'Only on a table.';
				run.table.passes = Math.max(run.table.pass, run.table.passes + n);
				host.redraw();
				return `Pass ${run.table.pass} of ${run.table.passes}.`;
			});
		},
		score(n?: number) {
			return withRun((run) => {
				const table = host.table();
				if (!table || !run.table) return 'Only on a table.';
				run.table.score = n === undefined ? Math.max(run.table.score, table.target) : run.table.score + n;
				host.redraw();
				return `Score ${run.table.score} of ${table.target}.`;
			});
		},
		table(n: number) {
			return withRun((run) => {
				if (!Number.isInteger(n) || n < 1) return 'Give a table number from 1.';
				run.index = n - 1;
				run.endless = n > NUMBERS.runTables;
				run.boss = null;
				host.deal();
			});
		},
		boss(id?: string) {
			return pickFrom('boss', Object.keys(BOSSES), id, (boss) => {
				const run = host.run()!;
				while (!isBoss(run.index)) run.index++;
				run.endless = run.index >= NUMBERS.runTables;
				run.boss = boss;
				host.deal();
			});
		},
		shop() {
			return withRun(() => host.shop());
		},
		pack(id?: string) {
			return pickFrom('pack', Object.keys(PACKS), id, (pack) => {
				const run = host.run()!;
				if (run.phase !== 'shop' || !run.shop) host.shop();
				const shop = host.run()!.shop;
				if (!shop) return 'Could not open the shop.';
				shop.packs[0] = { id: pack, bought: false };
				host.redraw();
				return `${pack} is first in the shop.`;
			});
		},
		list() {
			say(`Charms: ${Object.keys(CHARMS).join(', ')}`);
			say(`Tricks: ${Object.keys(TRICKS).join(', ')}`);
			say(`Upgrades: ${Object.keys(UPGRADES).join(', ')}`);
			say(`Bosses: ${Object.keys(BOSSES).join(', ')}`);
			say(`Packs: ${Object.keys(PACKS).join(', ')}`);
			return undefined;
		},
		run() {
			return host.run();
		},
	};
	Object.assign(window, { klonk: commands });
	say('Play-test commands are on. Type klonk.help()');
}
