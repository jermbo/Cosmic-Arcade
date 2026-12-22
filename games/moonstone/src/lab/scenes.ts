/** The moments the lab plays. Each is a real game on a board that is about to do just that thing. */
import { newGame, playSwap } from '../core/game.ts';
import type { Game } from '../core/game.ts';
import { findMoves } from '../core/matches.ts';
import type { Special, Step } from '../core/types.ts';

export interface Moment {
	game: Game;
	from: number;
	to: number;
	played: { game: Game; steps: Step[] };
}

interface Scene {
	label: string;
	/** Changes a fresh board before a move is looked for. */
	prepare?: (game: Game) => void;
	/** True when these steps show what the scene is for. */
	shows: (steps: Step[]) => boolean;
}

type ClearStep = Extract<Step, { type: 'clear' }>;
const clearsOf = (steps: Step[]) => steps.filter((step): step is ClearStep => step.type === 'clear');
const firstBlasts = (steps: Step[]) => clearsOf(steps)[0].blasts;
/** Short scenes, so the thing to look at is not lost in a long chain. */
const isShort = (steps: Step[]) => clearsOf(steps).length <= 2;

/** Puts a special on some of the board, so one of the moves will set it off. */
const addSpecials = (special: Special, every: number) => (game: Game) => {
	game.board = game.board.map((piece, cell) => (piece && cell % every === 3 ? { ...piece, special, stone: special === 'moonstone' ? null : piece.stone } : piece));
};

export const SCENES = {
	match: { label: 'Match', shows: (steps) => clearsOf(steps).length === 1 && clearsOf(steps)[0].gone.length === 3 },
	chain: { label: 'Chain', shows: (steps) => clearsOf(steps).length >= 4 && clearsOf(steps).length <= 6 },
	make: { label: 'Make a special', shows: (steps) => isShort(steps) && clearsOf(steps)[0].made.length > 0 },
	comet: { label: 'Comet', prepare: addSpecials('comet-row', 9), shows: (steps) => isShort(steps) && firstBlasts(steps).some((blast) => blast.shape === 'row') },
	supernova: { label: 'Supernova', prepare: addSpecials('supernova', 11), shows: (steps) => isShort(steps) && firstBlasts(steps).some((blast) => blast.shape === 'burst') },
	moonstone: { label: 'Moonstone', prepare: addSpecials('moonstone', 60), shows: (steps) => isShort(steps) && firstBlasts(steps).some((blast) => blast.shape === 'beams') },
	moon: { label: 'Full moon', prepare: (game) => void (game.moon = game.moonGoal - 1), shows: (steps) => isShort(steps) && steps.some((step) => step.type === 'fall' && step.moonDrop) },
} satisfies Record<string, Scene>;

export type SceneId = keyof typeof SCENES;
export const SCENE_IDS = Object.keys(SCENES) as SceneId[];

const MOST_BOARDS = 400;

/** Deals boards from `seed` on until one has a move that shows the scene. */
export function findMoment(id: SceneId, seed: number): Moment | null {
	const scene: Scene = SCENES[id];
	for (let index = 0; index < MOST_BOARDS; index++) {
		const game = newGame('zen', seed + index * 7919);
		scene.prepare?.(game);
		for (const [from, to] of findMoves(game.board)) {
			const played = playSwap(game, from, to);
			if (played && scene.shows(played.steps)) return { game, from, to, played };
		}
	}
	return null;
}
