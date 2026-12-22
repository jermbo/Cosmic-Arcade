// Power-ups that come by weight. Lines and Rise both use it.
// A higher weight comes more often. The same power-up never comes twice in a row.

/** Picks the next kind from { kind: weight }. */
export function pickWeighted(game, weights) {
	const kinds = Object.keys(weights).filter((kind) => kind !== game.lastPower);
	let left = game.rngMisc() * kinds.reduce((sum, kind) => sum + weights[kind], 0);
	const picked = kinds.find((kind) => (left -= weights[kind]) < 0) ?? kinds[kinds.length - 1];
	game.lastPower = picked;
	return picked;
}

/** Puts an earned power-up in the bag. Returns { kind, lost }. A full bag loses it. */
export function putInBag(game, weights) {
	if (game.bag.length >= game.bagSize) return { kind: null, lost: true };
	const kind = pickWeighted(game, weights);
	game.bag.push(kind);
	game.stats.earned++;
	return { kind, lost: false };
}
