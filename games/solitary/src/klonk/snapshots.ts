import type { ChangeKind } from '../game/session.ts';
import type { RunState, TableState } from './run.ts';
import type { Streak } from './scoring.ts';

// The parts of a table and its run that undo (the Rewind Trick) puts back.
// The card piles come back through the session's own history; this holds the rest.

export interface Snapshot {
	kind: ChangeKind;
	/** This step turned the stock over. Rewind never goes back past one. */
	turn: boolean;
	streak: Streak;
	score: number;
	scored: number[];
	cleared: string[];
	anyColor: boolean;
	bestStreak: number;
	coins: number;
	coinsEarned: number;
	upgrades: Record<number, string>;
}

export function takeSnapshot(run: RunState, progress: TableState, kind: ChangeKind, turn: boolean): Snapshot {
	return {
		kind,
		turn,
		streak: { ...progress.streak },
		score: progress.score,
		scored: progress.scored.slice(),
		cleared: progress.cleared.slice(),
		anyColor: progress.anyColor,
		bestStreak: progress.bestStreak,
		coins: run.coins,
		coinsEarned: run.stats.coinsEarned,
		upgrades: { ...run.upgrades },
	};
}

export function restoreSnapshot(run: RunState, progress: TableState, snap: Snapshot) {
	progress.streak = snap.streak;
	progress.score = snap.score;
	progress.scored = snap.scored;
	progress.cleared = snap.cleared;
	progress.anyColor = snap.anyColor;
	progress.bestStreak = snap.bestStreak;
	run.coins = snap.coins;
	run.stats.coinsEarned = snap.coinsEarned;
	run.upgrades = snap.upgrades;
}
