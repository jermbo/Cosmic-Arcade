/**
 * The Cosmic Arcade logo: four narrow strips around one wide "open" strip, like the
 * home page with a game open. See docs/initiatives/arcade/site-voice/decision-log.md.
 */

/** Strip colors, left to right. The open strip is the middle one. */
export const LOGO_STRIPS = {
	/** Kerplunk coral, Crash Report gold. */
	left: ['#FF6F59', '#F2C14E'],
	/** Hueway purple, a little deeper so white text passes 4.5:1 (4.9:1). */
	open: '#7556EC',
	/** Bobble teal, Mozzi pink. */
	right: ['#4A90A4', '#E58FB4'],
} as const;

/** Text and marks on the open strip. */
export const LOGO_ON_OPEN = '#FFFFFF';

/** The dot at the foot of each narrow strip. */
export const LOGO_DOT = '#1A1220';

/**
 * Sora Bold "A", from the font file, in font units (1000 per em). Baseline at y 0,
 * cap height 730, x from 13 to 769.
 */
export const SORA_A_PATH =
	'M13 0L254 -730L519 -730L769 0L599 0L540 -181L235 -181L177 0L13 0ZM495 -317L404 -596L367 -596L278 -317L495 -317Z';
