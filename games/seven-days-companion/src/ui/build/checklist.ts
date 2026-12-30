// What a base needs for horde night, and what this one still misses. Each line has the button that helps.
import { FITTINGS } from '../../config/blocks.ts';
import type { Held } from '../../engine/build/hand.ts';
import { fittingOf, isFitting } from '../../engine/cell.ts';
import { analysis } from '../../state/analysis.svelte.ts';
import { actions } from '../../state/build/actions.svelte.ts';
import { stands } from '../../state/build/stands.svelte.ts';
import { store } from '../../state/designs.svelte.ts';
import { router } from '../../state/router.svelte.ts';
import { settings } from '../../state/settings.svelte.ts';
import { workspace } from '../../state/workspace.svelte.ts';
import { zombies } from '../../state/zombies.svelte.ts';
import { verdictOf } from '../verdict.ts';
import { count, materialsText } from '../words.ts';

export interface Need {
	name: string;
	text: string;
	/** `info` is only good to know: a base can do without. */
	look: 'done' | 'todo' | 'wait' | 'info';
	buttons: { label: string; act: () => void }[];
}

const HOME = ['land-claim', 'bed', 'storage', 'workbench', 'forge', 'campfire'];
const LIGHTS = ['torch', 'light'];
const WAITING = 'Looking…';

const fittingId = (id: string) => FITTINGS.findIndex((one) => one.id === id);

/** Closes the list, because the next step is on the base. */
function onBase(act: () => void) {
	return () => {
		if (router.sheet) router.closeSheet();
		act();
	};
}
const take = (label: string, held: Held) => ({ label, act: onBase(() => actions.take(held)) });
const buildRamp = () => take('Build a ramp', { kind: 'ramp' });

function standing(): Need {
	const verdict = verdictOf(analysis.stability);
	const falls = analysis.stability?.falls ?? 0;
	const addPillars = { label: 'Add pillars', act: () => void analysis.addPillars(zombies.report?.routes[0].cells ?? []) };
	const text = falls || !analysis.stability?.blocks ? verdict.long : analysis.stability.close ? 'But some blocks are close to the limit.' : 'With room to spare.';
	return { name: 'It stands', text, look: verdict.look === 'none' ? 'wait' : falls ? 'todo' : 'done', buttons: falls ? [addPillars] : [] };
}

function place(): Need {
	const name = 'You have a place to fight';
	const free = stands.all.find((recipe) => !stands.isUsed(recipe));
	const build = take('Build a fighting spot', { kind: 'stand' });
	const buttons = [free ? { label: 'Use the fighting spot', act: () => stands.use(free) } : build, { label: 'Choose a floor', act: onBase(() => zombies.askForSpot()) }];
	if (store.stand === null) return { name, text: 'Where do you stand on horde night?', look: 'todo', buttons };
	if (zombies.report) return { name, text: `You stand on ${store.open.spots[store.open.spotAt].name}.`, look: 'done', buttons: [] };
	return zombies.isSearching ? { name, text: WAITING, look: 'wait', buttons: [] } : { name, text: 'Nobody can stand there now.', look: 'todo', buttons };
}

function way(): Need {
	const name = 'They have one open way to you';
	const main = zombies.report?.routes[0];
	if (!main) return { name, text: store.stand === null ? 'First choose where you stand.' : WAITING, look: 'wait', buttons: [] };
	if (!main.arrives) return { name, text: 'They cannot get to you, so they hit your base.', look: 'todo', buttons: [buildRamp()] };
	if (main.breaks.length) return { name, text: `They break ${count(main.breaks.length, 'block')} to get to you.`, look: 'todo', buttons: [buildRamp()] };
	const show = { label: 'Show the way', act: onBase(() => (workspace.showsRoute = true)) };
	return { name, text: `They walk ${count(main.cells.length - 1, 'step')}.`, look: 'done', buttons: workspace.showsRoute ? [] : [show] };
}

function reach(): Need {
	const name = 'You can hit them on the way';
	const report = zombies.spotReports[store.open.spotAt];
	if (!report) return { name, text: store.stand === null ? 'First choose where you stand.' : WAITING, look: 'wait', buttons: [] };
	const seen = `You see ${report.seen.length} of ${count(report.route.length, 'step')}`;
	if (report.inReach.length) return { name, text: `${seen}, and a club reaches ${report.inReach.length}.`, look: 'done', buttons: [] };
	return { name, text: `${seen}, but a club reaches none.`, look: 'todo', buttons: [take('Build a fighting spot', { kind: 'stand' })] };
}

function home(has: ReadonlySet<string>): Need {
	const missing = HOME.filter((id) => !has.has(id));
	const names = missing.map((id) => FITTINGS[fittingId(id)].name.toLowerCase()).join(', ');
	const next = missing.length ? [take(`Place a ${FITTINGS[fittingId(missing[0])].name.toLowerCase()}`, { kind: 'block', fitting: fittingId(missing[0]) })] : [];
	return { name: 'You can live and work in it', text: missing.length ? `Not here yet: ${names}.` : 'All there.', look: missing.length ? 'info' : 'done', buttons: next };
}

function light(has: ReadonlySet<string>): Need {
	const isLit = LIGHTS.some((id) => has.has(id));
	return { name: 'You can see at night', text: isLit ? 'It has light.' : 'No torch or light yet.', look: isLit ? 'done' : 'info', buttons: isLit ? [] : [take('Place a torch', { kind: 'block', fitting: fittingId('torch') })] };
}

function cost(): Need {
	const text = materialsText(analysis.cost.first, settings.data);
	return { name: 'What to gather', text: text || 'Nothing yet.', look: 'info', buttons: text ? [{ label: 'Show me how to build it', act: () => router.go('construction') }] : [] };
}

export function checklist(): Need[] {
	const has = new Set(store.grid.cells.reduce<string[]>((found, cell) => {
		if (isFitting(cell)) found.push(FITTINGS[fittingOf(cell)].id);
		return found;
	}, []));
	return [standing(), place(), way(), reach(), light(has), home(has), cost()];
}
