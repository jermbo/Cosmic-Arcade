// The parts panel: what is in the hold, what to do with each new part, and the skill tree.

import { PARTS, PART_IDS, PART_MODE_NAMES } from '../../content/parts.ts';
import type { PartId } from '../../content/parts.ts';
import { TREE, TREE_IDS } from '../../content/tree.ts';
import type { TreeId } from '../../content/tree.ts';
import { fmt } from '../../core/format.ts';
import { buyNode, canBuyNode, cyclePartMode } from '../../core/parts.ts';
import type { Game } from '../../core/game.ts';
import { openPanel } from '../modal.ts';
import { host } from './host.ts';

export function openParts() {
	openPanel({
		id: 'parts',
		title: 'Parts',
		render: () => {
			const g = host.game();
			const held = PART_IDS.map((id) => partRow(g, id)).join('');
			const tree = TREE_IDS.map((id) => nodeRow(g, id)).join('');
			return `<p>Parts that ships bring home are kept, or sold. Kept parts unlock the skill tree.</p><div class="rows">${held}</div><h3 class="panel__sub">Skill tree</h3><div class="rows">${tree}</div>`;
		},
		act: (name, el) => {
			const g = host.game();
			if (name === 'mode') {
				cyclePartMode(g, el.dataset.arg as PartId);
				host.sound('click');
			} else if (name === 'node') {
				if (buyNode(g, el.dataset.arg as TreeId)) {
					host.sound('upgrade');
					host.afterBuy();
				} else host.sound('error');
			}
		},
	});
}

function partRow(g: Game, id: PartId) {
	const def = PARTS[id];
	return `<div class="row"><div><div class="row__name">${def.name}<small>${g.parts[id]} kept</small></div><div class="row__desc">${def.desc} Sells for ${fmt(def.value)}.</div></div><button class="btn btn--small" data-act="mode" data-arg="${id}" title="Tap to change">${PART_MODE_NAMES[g.partMode[id]]}</button></div>`;
}

function nodeRow(g: Game, id: TreeId) {
	const def = TREE[id];
	const done = g.tree.includes(id);
	const cost = PART_IDS.filter((p) => def.cost[p]).map((p) => `${def.cost[p]} ${PARTS[p].plural}`).join(' + ');
	const button = done ? '<button class="btn btn--small" disabled>Done</button>' : `<button class="btn btn--small" data-act="node" data-arg="${id}" ${canBuyNode(g, id) ? '' : 'disabled'}>Unlock</button>`;
	return `<div class="row ${done ? 'row--done' : ''}"><div><div class="row__name">${def.name}</div><div class="row__desc">${def.desc}${done ? '' : ` Costs ${cost}.`}</div></div>${button}</div>`;
}
