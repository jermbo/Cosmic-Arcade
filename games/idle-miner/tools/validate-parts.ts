// The parts and the skill tree must be sound, and an assembler must make a part that reaches home.
// Run: npm run test:parts

import { PARTS, PART_IDS } from '../src/content/parts.ts';
import { PLANETS } from '../src/content/planets.ts';
import { TREE, TREE_IDS } from '../src/content/tree.ts';
import { FORM_NAMES } from '../src/content/items.ts';
import { canPlace, place } from '../src/core/build.ts';
import { cellIdx } from '../src/core/grid.ts';
import { partKind } from '../src/core/items.ts';
import { deserialize, serialize } from '../src/core/save.ts';
import { newGame } from '../src/core/state.ts';
import { buyNode } from '../src/core/parts.ts';
import { tick } from '../src/core/tick.ts';
import { statAdd } from '../src/core/effects.ts';
import { prestige } from '../src/core/nova.ts';
import { padAt } from '../src/core/pads.ts';
import { exampleGame } from '../src/core/example.ts';

let failed = 0;
const check = (ok: boolean, what: string) => {
	if (!ok) {
		failed++;
		console.error('FAIL', what);
	}
};

// Content: every id that an entry names exists.
for (const id of PART_IDS) {
	const def = PARTS[id];
	check(PLANETS.some((p) => p.id === def.planet), `${id}: planet ${def.planet} exists`);
	check(def.takes.length > 0, `${id}: takes something`);
	for (const t of def.takes) check(!!FORM_NAMES[t.form] && t.count > 0, `${id}: input form ${t.form}`);
}
for (const id of TREE_IDS) for (const p of Object.keys(TREE[id].cost)) check(PART_IDS.includes(p as never), `${id}: part ${p} exists`);

// Rules: an assembler turns stone into bricks, a ship flies them home, and they are kept.
const g = newGame();
g.credits = 1e6;
g.runEarned = 5000;
const [px, py] = PLANETS[0].pad;
const pad = g.planets[0].pads[0];
check(!!padAt(g.planets[0], pad.at), 'pad exists');
let ax = px;
let ay = py;
search: for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (canPlace(g, 0, px + dx, py + dy, 'assembler').ok) { ax = px + dx; ay = py + dy; break search; }
const why = canPlace(g, 0, ax, ay, 'assembler');
check(why.ok, `an assembler can be placed (${why.ok ? '' : why.why})`);
place(g, 0, ax, ay, 'assembler', 0);
const asm = g.planets[0].cells[cellIdx(ax, ay)]!;
check(asm.recipe === 'brick', 'a new assembler starts on the first recipe');
asm.inb.push(...Array(6).fill(5));
asm.out.length = 0;
for (let i = 0; i < 200; i++) tick(g, 0.1);
check(asm.out.length === 2 && asm.out.every((k) => k === partKind('brick')), 'the assembler turns 6 stone into 2 bricks');
asm.out.length = 0;

// A part that arrives home is kept in fill mode, sold in sell mode.
g.planets[0].ships[0].cargo = [partKind('brick'), partKind('brick')];
g.planets[0].ships[0].ph = 1;
g.planets[0].ships[0].t = 0.999;
tick(g, 1);
check(g.parts.brick === 2, 'bricks are kept in fill mode');
g.partMode.brick = 'sell';
const before = g.credits;
g.planets[0].ships[0].cargo = [partKind('brick')];
g.planets[0].ships[0].ph = 1;
g.planets[0].ships[0].t = 0.999;
tick(g, 1);
check(g.parts.brick === 2 && g.credits > before, 'a brick is sold in sell mode');
g.partMode.brick = 'fill';

// The tree: a node costs parts, and its effect counts.
g.parts.brick = 20;
const belts = statAdd(g, 'beltSpeed');
check(buyNode(g, 'quickBelts') && g.parts.brick === 0, 'a node costs its parts');
check(statAdd(g, 'beltSpeed') > belts, 'a node gives its effect');
check(!buyNode(g, 'quickBelts'), 'a node is bought once');

// Save and nova.
const back = deserialize(serialize(g))!;
check(back.tree.includes('quickBelts') && back.partMode.brick === 'fill', 'the tree and the modes survive a save');
check(back.planets[0].cells[cellIdx(ax, ay)]?.recipe === 'brick', 'the recipe survives a save');
const nova = prestige(g);
check(nova.tree.includes('quickBelts') && nova.parts.brick === 0, 'a nova keeps the tree and resets the kept parts');

// The ?debug example: every line is built, and parts reach home.
const demo = exampleGame();
const count = (pi: number, t: string) => demo.planets[pi].cells.filter((m) => m?.t === t).length;
check(count(0, 'drill') === 2 && count(0, 'grinder') === 1 && count(0, 'assembler') === 2, 'the example has its lines on Cinder');
check(count(1, 'crusher') === 1 && count(1, 'smelter') === 1, 'the example has a crusher line on Glacia');
const start = { brick: demo.parts.brick, plate: demo.parts.plate };
for (let i = 0; i < 1800; i++) tick(demo, 0.1);
check(demo.parts.brick > start.brick && demo.parts.plate > start.plate, 'the example makes bricks and plates');

if (failed) {
	console.error(`parts: ${failed} issue(s)`);
	process.exit(1);
}
console.log('parts: ok');
