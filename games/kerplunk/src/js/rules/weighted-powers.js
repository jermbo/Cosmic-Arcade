// Power-ups that come by weight. Kerblam and Kerfloat both use it.

/** Picks the next kind from { kind: weight }. A higher weight comes more often. The same kind never comes twice in a row. */
export function pickWeighted(game, weights) {
	const kinds = Object.keys(weights).filter((kind) => kind !== game.lastPower);
	const roll = game.rngMisc() * kinds.reduce((sum, kind) => sum + weights[kind], 0);
	game.lastPower = kindAt(roll, kinds, weights);
	return game.lastPower;
}

/** The weights lie one after the other on a line. This gives the kind that the roll lands on. */
function kindAt(roll, kinds, weights) {
	let end = 0;
	for (const kind of kinds) {
		end += weights[kind];
		if (roll < end) return kind;
	}
	return kinds[kinds.length - 1];
}
