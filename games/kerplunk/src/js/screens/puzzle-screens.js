// The two screens of Puzzle: the list of puzzles, and the result after one.

import { PUZZLES } from '../rules/lines/puzzle-list.js';
import { MOST_STARS, starsOf, isPuzzleOpen, nextPuzzle, totalStars } from '../shop/puzzle-stars.js';
import { store } from '../app/storage.js';
import { $, showModal, makeElement, setPlunkText } from '../app/dom.js';
import { state } from '../play/session.js';

const starText = (count) => '★'.repeat(count) + '☆'.repeat(MOST_STARS - count);

/** Stars earned of all stars, for the Puzzle bar: "12 / 90". */
export const starProgress = () => `${totalStars(store.puzzleStars)} / ${PUZZLES.length * MOST_STARS}`;

export function openPuzzleList() {
	$('puzzle-progress').textContent = `★ ${starProgress()}`;
	const grid = $('puzzle-grid');
	grid.textContent = '';
	PUZZLES.forEach((_, number) => grid.append(puzzleButton(number)));
	showModal('screen-puzzles');
}

function puzzleButton(number) {
	const stars = starsOf(store.puzzleStars, number);
	const isOpen = isPuzzleOpen(store.puzzleStars, number);
	const button = makeElement('button', `puzzle-card${stars ? ' is-solved' : ''}`);
	button.type = 'button';
	button.disabled = !isOpen;
	button.dataset.action = 'play-puzzle';
	button.dataset.number = number;
	button.setAttribute('aria-label', `Puzzle ${number + 1}, ${isOpen ? `${stars} of ${MOST_STARS} stars` : 'locked'}`);
	button.append(makeElement('span', 'puzzle-card__number', number + 1), makeElement('span', 'puzzle-card__stars', starText(stars)));
	return button;
}

/** glints is what the new stars paid. */
export function showPuzzleResult({ game, glints }) {
	const { isSolved, stars, number } = game;
	const blocksLeft = game.blockCount();
	const next = nextPuzzle(store.puzzleStars, number, PUZZLES.length);
	$('puzzle-kicker').textContent = `Puzzle ${number + 1}`;
	$('puzzle-title').textContent = isSolved ? 'Solved!' : 'Not yet';
	$('puzzle-stars').hidden = !isSolved;
	$('puzzle-stars').textContent = starText(stars);
	$('puzzle-stars').setAttribute('aria-label', `${stars} of ${MOST_STARS} stars`);
	setPlunkText($('puzzle-note'), isSolved ? solvedNote(game, glints) : `${blocksLeft} ${blocksLeft === 1 ? 'block is' : 'blocks are'} left. Every puzzle can be solved.`);
	$('puzzle-next').hidden = !isSolved || next === null;
	$('puzzle-next').dataset.number = next ?? 0;
	$('puzzle-retry-over').classList.toggle('button--big', !isSolved);
	showModal('screen-puzzle-over');
}

function solvedNote(game, glints) {
	const score = `${game.score.toLocaleString()} points.`;
	const goal = game.stars < MOST_STARS ? ` Get ${game.puzzle.threeStars.toLocaleString()} for 3 stars.` : ' The best score there is!';
	return score + goal + (glints ? ` ✦ ${glints} earned.` : '');
}

/** The puzzle of the HUD: what the player needs for 3 stars. */
export const puzzleGoal = () => state.game.puzzle.threeStars;
