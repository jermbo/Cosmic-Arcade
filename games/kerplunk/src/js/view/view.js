// The View draws the game on the canvas, and moves what it shows a little each frame.
// It never changes the rules: the Game says where every block is, and the view slides it there.
// Each frame the page calls update(dt) and then draw().
//
// The work is split into files: layout.js (where things go), block-motion.js (how blocks move),
// remix-show.js (the Remix), and the draw-*.js files, ghost.js and power-bar.js (the drawing).
// What only one game has is in its own view: see basic-view.js.

import { buildSprites } from './sprites/block-sprites.js';
import { LIGHT } from '../looks/themes.js';
import { tuning } from '../feel/tuning.js';
import { Effects } from './effects.js';
import { viewOf } from './game-views.js';
import { newBlockVisual, updateBlocks, updateDying, hasSpringingBlocks } from './block-motion.js';
import { startRemix, updateRemix } from './remix-show.js';
import { buildWellLayer, drawWell } from './draw-well.js';
import { drawBlocks, drawDying } from './draw-blocks.js';
import { drawGhost } from './ghost.js';
import { drawTray, drawDragged, drawHint } from './draw-tray.js';
import { drawBar, drawAim } from './power-bar.js';

const motion = tuning.motion;
const MAX_PIXEL_RATIO = 2; // a sharper canvas costs more pixels each frame, and the eye cannot tell at phone size
const RETURN_TIME = 0.18; // seconds for a piece to fly back to the tray
const CHIP_POP_SPEED = 3; // a new chip in the bar pops in 1/3 of a second

export class View {
	constructor(canvas) {
		this.canvas = canvas;
		this.ctx = canvas.getContext('2d');
		this.effects = new Effects();
		this.game = null;
		this.theme = LIGHT;
		this.style = 'patterns';
		this.sprites = null;
		this.cell = 40;
		this.time = 0; // seconds since the page opened, for pulses and blinks

		// What moves on the board.
		this.blockVisuals = new Map(); // block id → its visual (see block-motion.js)
		this.dying = []; // cleared blocks that still play their clear
		this.holdFalls = false; // true while a clear plays: blocks wait before they rise
		this.remix = null; // the Remix show while it plays (see remix-show.js)
		this.remixStyle = motion.remixStyle; // a key of REMIX_STYLES
		this.landedThisFrame = 0;
		this.floating = null; // Rise: where the floating piece is drawn: { id, cells, x, y }

		// What the player is doing.
		this.drag = null; // the piece in the player's hand
		this.returning = null; // a piece flying back to the tray: { slot, x, y, t }
		this.keyCursor = null; // the keyboard selection: { slot, col }
		this.hint = false; // show the drag hint of a first game
		this.power = null; // the power-up being used: { kind, stage, color }
		this.aim = null; // where a Blast would land: { x, y }

		// Small animations.
		this.appear = []; // for each tray slot: 0 when a new piece just came, 1 when it has popped in
		this.chipPop = []; // the same for each chip in the bar
		this.lastBagSize = 0;
		this.previewCache = { key: '', cells: new Set(), ghost: new Set() };

		// Hooks the page sets, for sound and buzzing.
		this.onLand = null; // (blocksThatLanded)
		this.onRemix = null; // (event, value, sound)
	}

	/** What only the game in play has (see basic-view.js). */
	get gameView() {
		return viewOf(this.game);
	}

	// ---- setup ----

	/** A new theme or block style: the block images and the well are drawn again. */
	setLooks(theme, style) {
		this.theme = theme;
		this.style = style;
		this.effects.theme = theme;
		this.sprites = null;
		if (this.w) this.layout();
	}

	/** The canvas changed size. */
	resize() {
		const rect = this.canvas.getBoundingClientRect();
		this.w = Math.max(1, rect.width);
		this.h = Math.max(1, rect.height);
		this.pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
		this.canvas.width = Math.round(this.w * this.pixelRatio);
		this.canvas.height = Math.round(this.h * this.pixelRatio);
		this.layout();
	}

	/** Works out where everything goes, and draws the block images again if the cell size changed. */
	layout() {
		const { game } = this;
		const places = this.gameView.layout({
			width: this.w,
			height: this.h,
			cols: game ? game.cols : 7,
			rows: game ? game.rows : 9,
			slotCount: game ? game.pieces.length : 2,
			shadowOffset: this.theme.shadowOffset,
			game,
		});
		Object.assign(this, places);
		const px = Math.round(this.cell * this.pixelRatio);
		if (!this.sprites || this.sprites.px !== px) this.sprites = buildSprites(px, { style: this.style, theme: this.theme });
		this.wellLayer = buildWellLayer(this);
	}

	/** Shows a new game. Its blocks (from a warm-up) rise into the well one after another. */
	setGame(game) {
		this.game = game;
		this.blockVisuals.clear();
		this.dying = [];
		this.remix = null;
		this.drag = null;
		this.returning = null;
		this.keyCursor = null;
		this.floating = null;
		this.appear = game.pieces.map(() => 0);
		this.effects.clear();
		this.power = null;
		this.aim = null;
		this.chipPop = [];
		this.lastBagSize = game.bag.length;
		this.layout();
		game.grid.forEach((block, index) => {
			if (!block) return;
			const x = game.columnOf(index);
			const y = game.rowOf(index);
			this.blockVisuals.set(block.id, newBlockVisual(x, y + game.rows + 1, 0.05 * x + 0.04 * y));
		});
	}

	// ---- what the page tells the view ----

	/** Starts the rise of newly placed blocks from where the piece was let go (left, top in cells). */
	dropIn(placed, left, top) {
		for (const { block, dx, dy, y } of placed) {
			const startY = Math.max(top + dy, y);
			this.blockVisuals.set(block.id, { ...newBlockVisual(left + dx, startY), vy: motion.dropSpeed, dropped: true });
		}
	}

	/** Blocks that are already in their place (Rise): they only squash. */
	landInPlace(placed) {
		for (const { block, x, y } of placed) this.blockVisuals.set(block.id, { ...newBlockVisual(x, y), sx: 1 + motion.landSquash * 0.67, sy: 1 - motion.landSquash });
	}

	/** A slot got a new piece: it pops in. */
	pieceSpawned(slot) {
		this.appear[slot] = 0;
		this.previewCache.key = '';
	}

	/** Marks cleared blocks to flash and break apart. Each can wait a delay first. */
	killBlocks(cleared) {
		for (const { block, x, y, delay } of cleared) {
			const visual = this.blockVisuals.get(block.id);
			this.dying.push({ block, x, y: visual ? visual.y : y, t: 0, delay: delay || 0 });
			this.blockVisuals.delete(block.id);
		}
	}

	/** Plays the Remix show for these moves. view.remix is null again when it is over. */
	startRemix(moves, styleName = this.remixStyle) {
		startRemix(this, moves, styleName);
	}

	/** True when every block is in its cell and no clear is playing. */
	get settled() {
		if (this.dying.length) return false;
		const { game } = this;
		if (!game) return true;
		return game.grid.every((block, index) => {
			if (!block) return true;
			const visual = this.blockVisuals.get(block.id);
			if (!visual) return true;
			return visual.delay <= 0 && visual.y === game.rowOf(index) && Math.abs(visual.x - game.columnOf(index)) <= 0.01;
		});
	}

	/** What moves on the canvas now, so the main loop draws every frame; '' when all is still. */
	get motion() {
		if (this.effects.isPlaying) return 'effects';
		if (this.drag) return 'drag';
		if (this.returning) return 'piece back';
		if (this.remix) return 'remix';
		if (this.power) return 'power-up';
		if (this.appear.some((shown) => shown < 1)) return 'tray pop';
		if (this.chipPop.some((shown) => (shown ?? 1) < 1)) return 'chip pop';
		if (!this.game) return '';
		if (this.gameView.isMoving(this)) return 'steering';
		if (this.hint) return 'hint';
		if (!this.settled) return 'blocks';
		if (hasSpringingBlocks(this)) return 'squash';
		return '';
	}

	/**
	 * True when a slow pulse shows on a still board: a column in danger glows, block faces blink,
	 * or the keyboard ghost marches. The main loop draws these at a low frame rate.
	 */
	get hasAmbient() {
		const { game } = this;
		if (!game) return false;
		if (this.keyCursor) return true;
		if (this.gameView.isGlowing(this)) return true;
		if (this.sprites && this.sprites.blink.length) return true;
		for (let x = 0; x < game.cols; x++) if (game.dangerOf(x) > 0) return true;
		return false;
	}

	// ---- where things are (under-finger.js finds what a touch is on) ----

	/** The center of cell (x, y) in pixels. */
	cellCenter(x, y) {
		return { x: this.boardX + (x + 0.5) * this.cell, y: this.boardY + (y + 0.5) * this.cell };
	}

	/** Where a tray piece is drawn: its top left corner, and the size of its blocks. */
	slotPiecePos(slot, piece) {
		const box = this.slots[slot];
		const size = this.trayCell;
		return { x: box.x + box.w / 2 - (piece.w * size) / 2, y: box.y + box.h / 2 - (piece.h * size) / 2, size };
	}

	// ---- each frame ----

	update(dt) {
		this.time += dt;
		this.effects.update(dt);
		this.appear = this.appear.map((shown) => Math.min(1, shown + dt / Math.max(0.01, motion.trayPop)));
		if (this.returning) {
			this.returning.t += dt / RETURN_TIME;
			if (this.returning.t >= 1) this.returning = null;
		}
		if (!this.game) return;
		updateBlocks(this, dt);
		updateRemix(this, dt);
		this.gameView.update(this, dt);
		this.updateChips(dt);
		// The blocks of a dropped piece that hit the stack this frame: one thud for all of them.
		if (this.landedThisFrame && this.onLand) this.onLand(this.landedThisFrame);
		this.landedThisFrame = 0;
		updateDying(this, dt);
	}

	/** A power-up that just came into the bag pops in. */
	updateChips(dt) {
		const bagSize = this.game.bag.length;
		if (bagSize > this.lastBagSize) this.chipPop[bagSize - 1] = 0;
		this.lastBagSize = bagSize;
		this.chipPop = this.chipPop.map((shown) => Math.min(1, (shown ?? 1) + dt * CHIP_POP_SPEED));
	}

	draw() {
		const { ctx, pixelRatio, effects, gameView } = this;
		ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
		ctx.clearRect(0, 0, this.w, this.h);
		if (!this.game) {
			effects.drawStickers(ctx, this.cell);
			return;
		}
		// The well shakes. The bar, the tray and the stickers stay still.
		ctx.save();
		ctx.translate(effects.shakeX, effects.shakeY);
		drawWell(this);
		gameView.drawBehindBlocks(this);
		drawGhost(this);
		drawBlocks(this);
		drawDying(this);
		gameView.drawInWell(this);
		effects.drawRings(ctx);
		ctx.restore();
		drawAim(this);
		drawBar(this);
		drawTray(this);
		gameView.drawBesideWell(this);
		drawDragged(this);
		drawHint(this);
		effects.drawStickers(ctx, this.cell);
		effects.drawFlash(ctx, this.w, this.h);
	}
}
