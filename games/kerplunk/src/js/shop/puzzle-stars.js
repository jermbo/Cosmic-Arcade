// The stars of the puzzles, and which puzzles are open. Pure functions.
// stars is the saved data: { puzzle number: 1 to 3 }.

export const MOST_STARS = 3;
const OPEN_UNSOLVED = 3; // this many unsolved puzzles are open, so one hard puzzle never stops the player

export const starsOf = (stars, number) => stars[number] ?? 0;
export const totalStars = (stars) => Object.values(stars).reduce((sum, count) => sum + count, 0);

/** A puzzle is open when fewer than OPEN_UNSOLVED puzzles before it are unsolved. */
export function isPuzzleOpen(stars, number) {
	let unsolved = 0;
	for (let before = 0; before < number; before++) if (!starsOf(stars, before)) unsolved++;
	return unsolved < OPEN_UNSOLVED;
}

/** The stars after a solved puzzle: { stars, newStars }. A worse result changes nothing. */
export function recordStars(stars, number, earned) {
	const newStars = Math.max(0, earned - starsOf(stars, number));
	return { newStars, stars: newStars ? { ...stars, [number]: earned } : stars };
}

/** The next puzzle to play: the first unsolved one after this, then the first unsolved one, or null when all are solved. */
export function nextPuzzle(stars, number, count) {
	const isUnsolved = (candidate) => !starsOf(stars, candidate) && isPuzzleOpen(stars, candidate);
	for (let step = 1; step < count; step++) if (isUnsolved((number + step) % count)) return (number + step) % count;
	return null;
}
