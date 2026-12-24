/** Reads how the phone is folded, or pretends, so the game can be tested on a desktop. */

/** How the screen is split: not at all, top and bottom, or left and right. */
export type Seam = 'none' | 'row' | 'column';
export type Pretend = 'off' | 'laptop' | 'book';

export interface FoldState {
	seam: Seam;
	isBent: boolean;
	pretend: Pretend;
}

const NEXT_PRETEND: Record<Pretend, Pretend> = { off: 'laptop', laptop: 'book', book: 'off' };
const PRETEND_SEAM: Record<Pretend, Seam> = { off: 'none', laptop: 'row', book: 'column' };
/** One fold can fire two or three queries. This is only long enough to join them. */
const JOIN_MS = 40;

export interface Fold {
	state(): FoldState;
	pretendNext(): void;
}

/** Browsers without these features never match the queries, so they stay on 'none'. */
export function watchFold(onChange: (state: FoldState) => void): Fold {
	const bent = matchMedia('(device-posture: folded)');
	const topAndBottom = matchMedia('(vertical-viewport-segments: 2)');
	const leftAndRight = matchMedia('(horizontal-viewport-segments: 2)');
	let pretend: Pretend = 'off';
	let joining = 0;

	const realSeam = (): Seam => {
		if (topAndBottom.matches) return 'row';
		return leftAndRight.matches ? 'column' : 'none';
	};
	const state = (): FoldState => {
		if (pretend !== 'off') return { seam: PRETEND_SEAM[pretend], isBent: true, pretend };
		return { seam: realSeam(), isBent: bent.matches, pretend };
	};
	const join = () => {
		clearTimeout(joining);
		joining = window.setTimeout(() => onChange(state()), JOIN_MS);
	};
	for (const query of [bent, topAndBottom, leftAndRight]) query.addEventListener('change', join);

	return {
		state,
		pretendNext() {
			pretend = NEXT_PRETEND[pretend];
			onChange(state());
		},
	};
}
