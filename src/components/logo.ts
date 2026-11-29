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

/** Four-point sparkle, in a 24 × 24 box. */
export const SPARKLE_PATH =
	'M12 0C12.9 7.2 16.8 11.1 24 12C16.8 12.9 12.9 16.8 12 24C11.1 16.8 7.2 12.9 0 12C7.2 11.1 11.1 7.2 12 0Z';

/**
 * Sora Bold "A", from the font file, in font units (1000 per em). Baseline at y 0,
 * cap height 730, x from 13 to 769.
 */
export const SORA_A_PATH =
	'M13 0L254 -730L519 -730L769 0L599 0L540 -181L235 -181L177 0L13 0ZM495 -317L404 -596L367 -596L278 -317L495 -317Z';
