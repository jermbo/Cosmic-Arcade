// The words of the tutorial. There is one guide for each game, and a short one for the puzzles.

import { REWARD_CHAIN, REWARD_GROUP, POWER_KINDS } from '../../rules/colors/color-powers.js';
import { COMBO_TRIES } from '../../rules/lines/lines-board.js';
import { LINES_POWERS, REWARD_LINES, REWARD_COMBO, GEM_GLINTS } from '../../rules/lines/lines-game.js';
import { RISE_POWERS, SLOW_SECONDS } from '../../rules/rise/rise-game.js';
import { MODES, isPuzzleMode } from '../../rules/modes.js';
import { drawDropPicture, drawMatchPicture, drawPowerUpsPicture, drawEndPicture } from './tutorial-pictures.js';
import { drawLinesPicture, drawComboPicture, drawRisePicture, drawTouchPicture } from './mode-pictures.js';

const key = (name) => `<kbd class="tutorial__key">${name}</kbd>`;
/** The line of keys. It shows only with a mouse. */
const keysLine = (text) => `<br /><span class="tutorial__keys">Keys: ${text}</span>`;

const COLOR_PAGES = [
	{
		title: 'Drop into the well',
		text: 'Drag a piece up into the well and let go. It <b>rises and sticks to the ceiling</b>. The ghost shows where each block lands. <b>Pieces never turn: you get what you get.</b> New pieces come only when you have used every piece in the tray.',
		draw: drawDropPicture,
	},
	{
		title: 'Match 3 or more',
		text: 'Link 3 or more blocks of one color. They can bend around corners, but <b>not diagonally</b>. They break, the blocks below rise, and new matches chain. <b>Each chain step raises the multiplier.</b> <b>Big groups pay more:</b> 5 blocks pay ×2, 6 pay ×3, and so on.',
		draw: drawMatchPicture,
	},
	{
		title: 'Earn power-ups',
		text: `A chain of ${REWARD_CHAIN} or a group of ${REWARD_GROUP} earns a power-up. In Endless it waits in the bar under the well until you tap it. In Timed it acts by itself. You get all three kinds in turn, never the same one twice in a row. <b>Prism</b> paints a piece one color. <b>Blast</b> clears a 3×3 area. <b>Remix</b> shuffles every block on the board.`,
		draw: (ctx, time) => drawPowerUpsPicture(ctx, time, POWER_KINDS),
	},
	{
		title: 'Keep room to play',
		text: `The game ends when no piece fits. Endless has no clock. Timed starts with 60 seconds, and good chains add time. <b>Combos earn Plunks (✦).</b> Spend them in the Shop, on boosts before a game, on a Reroll, or to keep going when you run out of room.${keysLine(`${key('←')} ${key('→')} move · ${key('↓')} next piece · ${key('Space')} drop`)}`,
		draw: drawEndPicture,
	},
];

const LINES_PAGES = [
	{
		title: 'Fill a line',
		text: `Drag a piece to <b>any open spot</b>. Fill a whole row or column and it clears. Colors do not matter, and blocks never move. <b>Clear more lines at once for many more points.</b> The game ends when no piece fits.${keysLine(`${key('←')} ${key('→')} ${key('↑')} ${key('↓')} move · ${key('Tab')} next piece · ${key('Space')} place`)}`,
		draw: drawLinesPicture,
	},
	{
		title: 'Keep the combo',
		text: `Each clear raises the <b>combo</b>: ×2, ×3 and more points. It ends after ${COMBO_TRIES} pieces in a row that clear nothing. The dots show how many you have left. <b>Gems</b> pay ${GEM_GLINTS} Plunks (✦) when their block clears. In Timed, every clear adds time.`,
		draw: drawComboPicture,
	},
	{
		title: 'Earn power-ups',
		text: `Clear ${REWARD_LINES} lines with one piece, or reach a combo of ${REWARD_COMBO}. <b>Turn</b> lets you turn one piece: tap it to turn it again. <b>Blast</b> clears a 3×3 area. <b>Single</b> makes a piece 1 block.`,
		draw: (ctx, time) => drawPowerUpsPicture(ctx, time, Object.keys(LINES_POWERS)),
	},
];

const PUZZLE_PAGES = [
	{
		title: 'Clear the whole board',
		text: 'You get a set list of pieces, and nothing is random. <b>Clear every block to solve it.</b> A retry is free. A longer combo and more lines at once give more stars. Every puzzle can be solved.',
		draw: drawLinesPicture,
	},
];

const RISE_PAGES = [
	{
		title: 'Steer it up',
		text: 'Pieces float up and stick to the ceiling. Fill a whole row to clear it. Every level is faster and pays more. You can pick a faster start. In Timed, every clear adds time. The game ends when a new piece has no room.',
		draw: drawRisePicture,
	},
	{
		title: 'Drag, tap, flick',
		text: `<b>Drag</b> to move. <b>Tap</b> to turn. <b>Flick up</b> to send it up. <b>Flick down</b>, or tap the Hold card, to keep a piece for later. You can hold once for each piece. The buttons work too, and you can hide them in Settings.${keysLine(`${key('←')} ${key('→')} move · ${key('↑')} turn · ${key('Space')} send up · ${key('C')} hold · ${key('1')} ${key('2')} ${key('3')} power-ups`)}`,
		draw: drawTouchPicture,
	},
	{
		title: 'Earn power-ups',
		text: `Rows fill the meter beside the well, and more rows at once fill it much faster. A full meter earns a power-up. Tap it to use it. <b>Bomb</b> turns your piece into a bomb. <b>Slow</b> lasts ${SLOW_SECONDS} seconds. <b>Clear</b> takes the 2 fullest rows.`,
		draw: (ctx, time) => drawPowerUpsPicture(ctx, time, Object.keys(RISE_POWERS)),
	},
];

/** The pages of each guide. */
export const GUIDES = { colors: COLOR_PAGES, lines: LINES_PAGES, rise: RISE_PAGES, puzzle: PUZZLE_PAGES };

/** The guide that explains a mode. */
export const guideOf = (mode) => (isPuzzleMode(mode) ? 'puzzle' : MODES[mode].rules);
