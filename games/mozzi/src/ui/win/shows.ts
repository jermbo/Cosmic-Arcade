/**
 * The win shows: Mozzi leaps out of the status line and uses the window as a trampoline.
 * Each show plays on a finished window and returns how long until the results card, in ms.
 * Which one plays is picked in src/app/wins.ts.
 */
import { audio } from '../../app/audio.ts';
import type { WinShow } from '../../app/wins.ts';
import { tileCenter } from '../Fx.svelte';
import type { Stage } from './stage.ts';

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));

/** Low to high, for landings. */
const NOTES = ['num0', 'num1', 'num2', 'num3', 'color0', 'color1', 'color2', 'color3'] as const;

// ---------------------------------------------------------------- the jumper

interface Spot {
	x: number;
	y: number;
	/** When it lands here, in ms. */
	at: number;
	/** The jump to here: how high it goes, and how far it turns (a lean, or whole turns from 180 up). */
	lift: number;
	turn: number;
	/** Its size on landing. */
	grow: number;
}

/** How squashed a jumper is after a hard landing: it wobbles and settles. */
const wobble = (ms: number, power = 1.5) => Math.cos(ms / 45) * Math.exp(-ms / 110) * power;
const squash = (grow: number, q: number) => `scale(${grow * (1 + 0.18 * q)}, ${grow * (1 - 0.2 * q)})`;

/** Where a jumper is at a time: arcs between its spots, with a squash near each landing. */
function jump(spots: Spot[], width: number, ms: number): string {
	let h = 1;
	while (h < spots.length - 1 && ms > spots[h].at) h++;
	const a = spots[h - 1];
	const b = spots[h];
	const t = clamp((ms - a.at) / (b.at - a.at));
	const edge = Math.min(t, 1 - t);
	const after = ms - spots[spots.length - 1].at;
	const q = after > 0 ? wobble(after) : edge < 0.16 ? 1 - edge / 0.16 : -0.35;
	const turn = Math.abs(b.turn) >= 180 ? b.turn * t : b.turn * Math.sin(Math.PI * t);
	const x = mix(a.x, b.x, t) - width / 2;
	const y = mix(a.y, b.y, t) - b.lift * 4 * t * (1 - t) - width / 2;
	return `translate(${x}px, ${y}px) rotate(${turn}deg) ${squash(mix(a.grow, b.grow, t), q)}`;
}

/** Where a jumper stands on a tile. */
const onTile = (s: Stage, i: number) => ({ x: (i % 4) * (s.cell + s.gap) + s.cell / 2, y: (i >> 2) * (s.cell + s.gap) + s.cell * 0.32 });

const fromBar = (s: Stage, width: number): Spot => ({ x: s.bar.x, y: s.bar.y, at: 0, lift: 0, turn: 0, grow: s.bar.w / width });

const FACE =
	'<span class="mz-face"><span class="mz-eye l"><i></i></span><span class="mz-eye r"><i></i></span><span class="mz-cheek l"></span><span class="mz-cheek r"></span><span class="mz-mouth"></span></span>';
const part = (c: number) => `<span class="mz-t k${c} t${c}"></span>`;
const BODY = `<span class="mz-body">${[0, 1, 2, 3].map(part).join('')}</span>`;

/** Puts a Mozzi in the window: the same parts and moods as Mozzi.svelte. `color` makes it just one of its tiles. */
function addMozzi(s: Stage, width: number, color?: number) {
	const base = color === undefined ? 'mozzi win-mozzi' : 'mozzi win-mozzi win-part';
	const el = s.add(base, `--mz:${width}px;--lx:0;--ly:0`, (color === undefined ? BODY : part(color)) + FACE);
	const mood = (name: 'idle' | 'happy' | 'cheer', look = 0) => {
		el.className = `${base} mood-${name}`;
		el.style.setProperty('--ly', String(look));
	};
	mood('happy');
	return { el, mood };
}

// ---------------------------------------------------------------- what the window does

/** A landing: the tile dents, springs up, and plays its note (0 low .. 7 high). */
function dent(s: Stage, tile: number, landing: number, pitch: number, power = 1) {
	const at = Math.max(0, landing - 30);
	s.anim(
		s.tiles[tile],
		[
			{ transform: 'none', easing: 'ease-out' },
			{ transform: `translateY(${0.7 * power}em) scale(${1 + 0.1 * power}, ${1 - 0.26 * power})`, offset: 0.2, easing: 'ease-in-out' },
			{ transform: `translateY(${-0.45 * power}em) scale(0.95, 1.08)`, offset: 0.5, easing: 'ease-in-out' },
			{ transform: 'translateY(0.12em) scale(1.03, 0.97)', offset: 0.75, easing: 'ease-in-out' },
			{ transform: 'none' },
		],
		{ duration: 520, delay: at, fill: 'none' },
	);
	s.at(at, () => {
		const { cx, cy } = tileCenter(tile);
		s.burst('glue', cx, cy + 30, 5);
		s.burst('mote', cx, cy, 4);
		audio.play(NOTES[Math.min(NOTES.length - 1, pitch)]);
		s.buzz(6);
	});
}

/** The big landing in the middle: the chord, glass confetti, and every tile thrown out and back. */
function slam(s: Stage, at: number) {
	s.at(at, () => {
		audio.play('glue');
		audio.play('solve', { delay: 0.08 });
		s.buzz(35);
		s.burst('shard', 200, 200, 36);
	});
	s.tiles.forEach((tile, i) => {
		const dx = (i % 4) - 1.5;
		const dy = (i >> 2) - 1.5;
		const out = s.cell * 0.3;
		s.anim(
			tile,
			[
				{ transform: 'none', easing: 'cubic-bezier(0.1,0.7,0.4,1)' },
				{ transform: `translate(${dx * out}px, ${dy * out - s.cell * 0.28}px) rotate(${dx * 11}deg) scale(1.06)`, offset: 0.4, easing: 'cubic-bezier(0.5,0,0.8,0.5)' },
				{ transform: 'translateY(0.15em) scale(1.07, 0.9)', offset: 0.78, easing: 'ease-out' },
				{ transform: 'none' },
			],
			{ duration: 680, delay: at + (Math.hypot(dx, dy) - 0.7) * 70, fill: 'none' },
		);
	});
}

/** From the big landing to the results card. */
const AFTER_SLAM = 1250;

// ---------------------------------------------------------------- the shows

/** Six bounces across the window, then a spinning jump into the middle. */
function bounce(s: Stage): number {
	const HOP = 290;
	const LEAP = 680;
	const path = [13, 8, 5, 2, 7, 10];
	const width = s.cell * 0.95;
	const spots = [fromBar(s, width)];
	path.forEach((tile, k) => {
		const p = onTile(s, tile);
		spots.push({ ...p, at: (k + 1) * HOP, lift: s.cell * 0.75, turn: p.x > spots[k].x ? 12 : -12, grow: 1 });
		dent(s, tile, (k + 1) * HOP, k);
	});
	const land = path.length * HOP + LEAP;
	spots.push({ x: s.size / 2, y: s.size / 2, at: land, lift: s.size * 0.55, turn: 360, grow: 1.9 });
	const { el, mood } = addMozzi(s, width);
	s.sample(el, 0, land + 320, (ms) => jump(spots, width, ms));
	s.at(land, () => mood('cheer'));
	slam(s, land);
	return land + AFTER_SLAM;
}

/** Over all 16 tiles, faster and bigger with each bounce, up the scale twice, then a double spin into the middle. */
function everyTile(s: Stage): number {
	const path = [12, 13, 14, 15, 11, 10, 9, 8, 4, 5, 6, 7, 3, 2, 1, 0];
	const width = s.cell * 0.95;
	const spots = [fromBar(s, width)];
	let at = 0;
	path.forEach((tile, k) => {
		const far = k / (path.length - 1);
		at += k === 0 ? 300 : mix(230, 85, smooth(k / 11));
		const p = onTile(s, tile);
		spots.push({ ...p, at, lift: s.cell * mix(0.7, 0.3, far), turn: p.x >= spots[k].x ? 10 : -10, grow: mix(0.6, 1.15, far) });
		dent(s, tile, at, k % NOTES.length, mix(0.8, 1.1, far));
	});
	const land = at + 700;
	spots.push({ x: s.size / 2, y: s.size / 2, at: land, lift: s.size * 0.45, turn: 720, grow: 2 });
	const { el, mood } = addMozzi(s, width);
	s.sample(el, 0, land + 320, (ms) => jump(spots, width, ms));
	s.at(land, () => mood('cheer'));
	slam(s, land);
	return land + AFTER_SLAM;
}

/** Three bounces, then up and out of sight. A shadow grows, Mozzi slams down, and twelve tiles fly up and rain back. */
function cannonball(s: Stage): number {
	const UP = 380;
	const HANG = 520;
	const DOWN = 230;
	const { size, cell } = s;
	const mid = size / 2;
	const width = cell * 0.95;
	const spots = [fromBar(s, width)];
	[13, 6, 9].forEach((tile, k) => {
		const p = onTile(s, tile);
		const at = 290 + k * 330;
		spots.push({ ...p, at, lift: cell * (0.7 + k * 0.45), turn: p.x > spots[k].x ? 12 : -12, grow: 1 });
		dent(s, tile, at, k * 2, 0.9 + k * 0.2);
	});
	const last = spots[spots.length - 1];
	const off = last.at;
	const gone = off + UP;
	const land = gone + HANG + DOWN;
	const top = -size * 1.1 - width;

	const { el, mood } = addMozzi(s, width);
	const place = (x: number, y: number, shape: string) => `translate(${x - width / 2}px, ${y - width / 2}px) rotate(0deg) ${shape}`;
	s.sample(el, 0, land + 350, (ms) => {
		if (ms < off) return jump(spots, width, ms);
		if (ms >= land) return place(mid, mid, squash(2.1, wobble(ms - land, 1.9)));
		if (ms >= land - DOWN) return place(mid, mix(top, mid, clamp((ms - land + DOWN) / DOWN) ** 2), 'scale(1.9, 2.4)');
		const t = clamp((ms - off) / UP);
		const crouch = t < 0.18 ? Math.sin((t / 0.18) * Math.PI) : 0;
		return place(mix(last.x, mid, t), mix(last.y, top, clamp((t - 0.18) / 0.82) ** 1.4), `scale(${1 - 0.1 * t + 0.3 * crouch}, ${1 + 0.3 * t - 0.45 * crouch})`);
	});
	s.at(off + 60, () => audio.play('color3'));

	// Something big is coming: its shadow, and the window trembles.
	const w = cell * 2.2;
	const shadow = s.add('win-shadow', `left:${mid - w / 2}px;top:${mid - w / 2 + cell * 0.5}px;width:${w}px;height:${w * 0.8}px`);
	s.anim(shadow, [{ opacity: 0, transform: 'scale(0.15)' }, { opacity: 1, transform: 'scale(1)' }], { duration: land - gone, delay: gone, easing: 'ease-in' });
	s.anim(shadow, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: land, fill: 'forwards' });
	const TREMBLE = DOWN + 260;
	s.sample(s.grid, land - TREMBLE, TREMBLE, (ms) => `translateX(${ms >= TREMBLE ? 0 : Math.sin(ms / 14) * 1.6}px)`);

	s.at(land, () => {
		mood('idle', -1); // it looks up at what it did
		audio.play('glue');
		audio.play('locked');
		s.buzz(45);
		s.burst('shard', 200, 200, 36);
	});
	// The four middle tiles take the hit. The other twelve go up, and drop back one by one.
	for (const tile of [5, 6, 9, 10]) dent(s, tile, land + 30, 0, 1.2);
	const FLIGHT = 620;
	const NEXT = 62;
	const SETTLE = 200;
	const rain = [1, 14, 7, 8, 3, 12, 2, 13, 4, 11, 0, 15];
	rain.forEach((tile, k) => {
		const high = onTile(s, tile).y + cell * 1.7 + size * 0.35;
		const out = ((tile % 4) - 1.5) * cell * 0.25;
		const tilt = ((tile * 7) % 5) * 18 - 36;
		const flight = FLIGHT + k * NEXT;
		s.sample(s.tiles[tile], land, flight + SETTLE, (ms) => {
			const t = clamp(ms / flight);
			const h = 4 * t * (1 - t);
			const b = ms > flight ? Math.sin(((ms - flight) / SETTLE) * Math.PI) : 0;
			return `translate(${out * h}px, ${b * cell * 0.06 - high * h}px) rotate(${tilt * h}deg) scale(${1 + b * 0.1}, ${1 - b * 0.16})`;
		});
		s.at(land + flight, () => {
			if (k % 2 === 0) audio.play(NOTES[(k / 2) % NOTES.length], { gain: 0.8 });
			const { cx, cy } = tileCenter(tile);
			s.burst('glue', cx, cy + 30, 4);
		});
	});
	const done = land + FLIGHT + rain.length * NEXT;
	s.at(done, () => {
		mood('cheer');
		audio.play('solve');
		s.burst('shard', 200, 200, 20);
	});
	return done + 850;
}

/** Mozzi pops into its four tiles. Each one bounces over the tiles of its own color, then they crash together. */
function splitUp(s: Stage): number {
	const HOP = 330;
	const FIRST = 300;
	const CANON = 85; // each color starts a little after the one before
	const LEAP = 640;
	const mid = s.size / 2;
	const width = s.cell * 0.62;
	const whole = s.cell * 1.85; // Mozzi at the end; one of its tiles is 47% of that
	const land = FIRST + 3 * HOP + 3 * CANON + LEAP;
	for (const c of [0, 1, 2, 3]) {
		const start = c * CANON;
		const side = { x: (c % 2) - 0.5, y: (c >> 1) - 0.5 };
		const spots: Spot[] = [{ x: s.bar.x + side.x * s.bar.w * 0.53, y: s.bar.y + side.y * s.bar.w * 0.53, at: start, lift: 0, turn: 0, grow: (s.bar.w * 0.47) / width }];
		// Every finished window has four tiles of each color. It takes them from the bottom up.
		const own = s.colors.flatMap((k, i) => (k === c ? [i] : [])).reverse();
		own.forEach((tile, k) => {
			const p = onTile(s, tile);
			const at = start + FIRST + k * HOP;
			spots.push({ ...p, at, lift: s.cell * 0.8, turn: p.x >= spots[k].x ? 16 : -16, grow: 1 });
			dent(s, tile, at, c + k, 0.75);
		});
		spots.push({ x: mid + side.x * whole * 0.53, y: mid + side.y * whole * 0.53, at: land, lift: s.size * 0.4, turn: c % 2 ? 360 : -360, grow: (whole * 0.47) / width });
		const { el } = addMozzi(s, width, c);
		s.sample(el, 0, land, (ms) => jump(spots, width, Math.max(ms, start)));
		s.toggle(el, land, false);
	}
	// Whole again.
	const { el, mood } = addMozzi(s, whole);
	s.toggle(el, land, true);
	s.sample(el, land, 400, (ms) => `translate(${mid - whole / 2}px, ${mid - whole / 2}px) ${squash(1, wobble(ms))}`);
	s.at(land + 180, () => mood('cheer'));
	slam(s, land);
	return land + AFTER_SLAM;
}

export const SHOWS: Record<WinShow, (s: Stage) => number> = { bounce, 'every-tile': everyTile, cannonball, 'split-up': splitUp };
