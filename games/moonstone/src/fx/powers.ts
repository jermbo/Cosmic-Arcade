/** The three powers of the temple, and the moment one is made. Places and sizes are in cells. */
import { BEAM_CHARGE_MS, BEAM_GAP_MS } from '../core/blasts.ts';
import { BLAST_MS_PER_CELL, SIZE } from '../core/tuning.ts';
import type { Blast } from '../core/types.ts';
import type { LightCanvas } from './light-canvas.ts';
import { between, centerOf, easeOut, fade, pick, smooth } from './math.ts';

const ICE = '#7db8ff';
const ICE_DEEP = '#2f6bff';
const ICE_PALE = '#cfe6ff';
const GOLD = '#ffcf6b';
const FIRE = '#ff8a3c';
const ROSE = '#ff4f8b';
const VIOLET = '#8d5cff';
/** The colors inside a moonstone. */
const OPAL = ['#8fd0ff', '#d3a8ff', '#9dffdc', '#ffe39a', '#ffb0d5'];

const CELLS_PER_SECOND = 1000 / BLAST_MS_PER_CELL;
const HALF_TURN = Math.PI;
const FULL_TURN = Math.PI * 2;

/** The board gets dark for a moment, so the light has something to shine in. */
export function dim(light: LightCanvas, wait: number, life: number, strength: number) {
	light.scene(wait, life, 'solid', (context, age) => {
		context.globalAlpha = strength * smooth(0, 0.12, age) * smooth(life, life - 0.35, age);
		context.fillStyle = '#04060f';
		context.fillRect(0, 0, SIZE, SIZE);
	});
}

/** The held breath before a blast: light is pulled into the piece from all around. */
export function charge(light: LightCanvas, blast: Blast, seconds: number) {
	const { x, y } = centerOf(blast.at);
	const colors = blast.shape === 'burst' ? [FIRE, ROSE, VIOLET] : blast.shape === 'beams' ? OPAL : [ICE, GOLD];
	const reach = blast.shape === 'burst' ? 3 : 2.2;
	for (let index = 0; index < 34; index++) {
		const angle = Math.random() * FULL_TURN;
		const distance = between(0.8, reach);
		const wait = Math.random() * seconds * 0.4;
		const travel = seconds - wait;
		light.mote({ x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance, speedX: (-Math.cos(angle) * distance) / travel, speedY: (-Math.sin(angle) * distance) / travel, size: 0.12, color: pick(colors), life: travel, wait, streak: 0.05 });
	}
	light.scene(0, seconds + 0.06, 'light', (_, age) => light.glow(x, y, 0.3 + 1.1 * (age / seconds) ** 2, colors[0], age / seconds));
}

/** Two comets leave the piece, one each way, and burn a line over the board. */
function comet(light: LightCanvas, cell: number, down: boolean, wait: number) {
	const { x, y } = centerOf(cell);
	/** From "along the line" and "across it" to the board. */
	const place = (along: number, across: number) => (down ? { x: x + across, y: y + along } : { x: x + along, y: y + across });
	const life = 0.95;
	const turn = down ? HALF_TURN / 2 : 0;

	light.scene(wait, life, 'light', (context, age) => {
		const head = age * CELLS_PER_SECOND;
		const burn = smooth(life, 0.25, age);
		context.save();
		context.translate(x, y);
		context.rotate(turn);
		// The burned line stays a moment after the comets are gone.
		const reach = Math.min(head, SIZE + 1);
		for (const [thickness, color, strength] of [[0.7, ICE_DEEP, 0.6], [0.24, ICE, 0.6], [0.07, '#ffffff', 0.9]] as const) {
			const across = context.createLinearGradient(0, -thickness, 0, thickness);
			across.addColorStop(0, `${color}00`);
			across.addColorStop(0.5, color);
			across.addColorStop(1, `${color}00`);
			context.globalAlpha = strength * burn;
			context.fillStyle = across;
			context.beginPath();
			context.ellipse(0, 0, reach, thickness * (0.5 + burn * 0.5), 0, 0, FULL_TURN);
			context.fill();
		}
		context.restore();
		if (head > SIZE + 2.5) return;
		for (const way of [-1, 1]) {
			// The tail: balls of light behind the head, smaller and bluer.
			for (let step = 14; step >= 0; step--) {
				const behind = step * 0.17;
				if (behind > head) continue;
				const sway = Math.sin(age * 42 + step * 0.8) * 0.035 * step ** 0.6;
				const at = place(way * (head - behind), sway);
				light.glow(at.x, at.y, 0.62 * (1 - step / 17), step < 3 ? GOLD : ICE, 0.75 * (1 - step / 15));
			}
			const nose = place(way * head, 0);
			light.cloud(nose.x, nose.y, 1.7, ICE_DEEP, 0.9);
			light.glow(nose.x, nose.y, 0.55, '#ffffff');
		}
	});

	// Sparks thrown off along the way, each when the comet passes.
	for (const way of [-1, 1]) {
		for (let along = 0.1; along < SIZE; along += 0.13) {
			const from = place(way * along, between(-0.15, 0.15));
			const across = between(-2.6, 2.6);
			const back = -way * between(0.5, 3);
			const speed = down ? { x: across, y: back } : { x: back, y: across };
			light.mote({ ...from, speedX: speed.x, speedY: speed.y, size: between(0.06, 0.17), color: pick([ICE, ICE_PALE, GOLD]), life: between(0.3, 0.95), wait: wait + along / CELLS_PER_SECOND, drag: 2.2, gravity: 1.2 });
		}
	}
}

/** A star dies: a flash, a wave that runs over the board, and a cloud of colors that hangs in the air. */
function supernova(light: LightCanvas, cell: number, radius: number, wait: number) {
	const { x, y } = centerOf(cell);
	const size = Math.min(6.5, radius + 1.2);
	const rayTurn = Math.random() * HALF_TURN;

	for (let index = 0; index < 11; index++) {
		const angle = Math.random() * FULL_TURN;
		const distance = between(0.2, size * 0.75);
		const color = pick([VIOLET, ROSE, FIRE, VIOLET]);
		const puff = between(0.7, 1.2) * size * 0.6;
		light.scene(wait + 0.05, between(0.9, 1.5), 'light', (_, age, life) => {
			const out = easeOut(age / 0.7);
			light.cloud(x + Math.cos(angle + age * 0.3) * distance * out, y + Math.sin(angle + age * 0.3) * distance * out, puff * (0.5 + out), color, 0.8 * fade(age, life));
		});
	}

	light.scene(wait, 0.75, 'light', (context, age, life) => {
		context.save();
		context.translate(x, y);
		context.rotate(rayTurn + age * 0.5);
		const long = size * 1.7 * easeOut(age / 0.35);
		for (let ray = 0; ray < 14; ray++) {
			context.rotate(FULL_TURN / 14);
			const reach = long * (ray % 2 ? 0.62 : 1);
			const paint = context.createLinearGradient(0, 0, reach, 0);
			paint.addColorStop(0, '#fff');
			paint.addColorStop(0.3, GOLD);
			paint.addColorStop(1, `${FIRE}00`);
			context.globalAlpha = fade(age, life) ** 2 * 0.85;
			context.fillStyle = paint;
			context.beginPath();
			context.moveTo(0, -0.13);
			context.lineTo(reach, 0);
			context.lineTo(0, 0.13);
			context.fill();
		}
		context.restore();
		light.glow(x, y, size * (0.9 + easeOut(age / 0.2)), GOLD, fade(age, 0.4) ** 1.5);
		light.glow(x, y, size * 0.6, '#ffffff', fade(age, 0.28));
	});

	// Two waves: a thick warm one, and a thin fast one that runs far out.
	for (const { after, reach, width, color } of [{ after: 0.02, reach: size * 1.25, width: 0.55, color: FIRE }, { after: 0, reach: size * 2.1, width: 0.16, color: ICE_PALE }]) {
		light.scene(wait + after, 0.6, 'light', (context, age, life) => {
			const grown = easeOut(age / life) * reach;
			const left = fade(age, life);
			for (const [share, strength] of [[1, 0.4], [0.4, 0.9]]) {
				context.globalAlpha = left * strength;
				context.strokeStyle = share === 1 ? color : '#fff7e0';
				context.lineWidth = width * share * left + 0.01;
				context.beginPath();
				context.arc(x, y, grown, 0, FULL_TURN);
				context.stroke();
			}
		});
	}

	for (let index = 0; index < 80; index++) {
		const angle = Math.random() * FULL_TURN;
		const speed = between(2, 8) * (0.7 + size * 0.2);
		light.mote({ x, y, speedX: Math.cos(angle) * speed, speedY: Math.sin(angle) * speed, size: between(0.06, 0.2), color: pick([GOLD, FIRE, ROSE, ICE_PALE]), life: between(0.45, 1.4), wait: wait + 0.02, drag: 3, gravity: 1.6, streak: index % 3 ? 0 : 0.045 });
	}
}

/** The moonstone sings: a thread of opal light bends to every stone it takes. */
function moonstone(light: LightCanvas, cell: number, targets: number[], wait: number) {
	const { x, y } = centerOf(cell);
	const travel = BEAM_CHARGE_MS / 1000;
	const lasts = travel + (targets.length * BEAM_GAP_MS) / 1000 + 0.45;

	light.scene(wait, lasts, 'light', (context, age, life) => {
		const strength = smooth(0, 0.12, age) * smooth(life, life - 0.3, age);
		OPAL.forEach((color, index) => {
			const angle = age * 3.4 + (index / OPAL.length) * FULL_TURN;
			light.glow(x + Math.cos(angle) * 0.42, y + Math.sin(angle) * 0.42, 0.75, color, strength * 0.7);
		});
		light.glow(x, y, 0.85 + Math.sin(age * 24) * 0.06, '#ffffff', strength);
		context.translate(x, y);
		for (const [radius, turn] of [[0.95, 1.6], [1.25, -1.1]]) {
			context.globalAlpha = strength * 0.7;
			context.strokeStyle = '#e8f3ff';
			context.lineWidth = 0.035;
			context.setLineDash([0.28, 0.2]);
			context.lineDashOffset = age * turn * 3;
			context.beginPath();
			context.arc(0, 0, radius, 0, FULL_TURN);
			context.stroke();
		}
		context.setLineDash([]);
	});

	targets.forEach((target, index) => {
		const end = centerOf(target);
		const color = OPAL[index % OPAL.length];
		const starts = wait + (index * BEAM_GAP_MS) / 1000;
		const length = Math.hypot(end.x - x, end.y - y) || 1;
		const bend = between(0.5, 1.5) * (index % 2 ? 1 : -1) * Math.min(1, length / 3);
		const middle = { x: (x + end.x) / 2 - ((end.y - y) / length) * bend, y: (y + end.y) / 2 + ((end.x - x) / length) * bend };
		const along = (part: number) => {
			const back = 1 - part;
			return { x: back * back * x + 2 * back * part * middle.x + part * part * end.x, y: back * back * y + 2 * back * part * middle.y + part * part * end.y };
		};
		light.scene(starts, travel + 0.4, 'light', (context, age, life) => {
			const head = easeOut(age / travel);
			const tail = smooth(travel, life, age);
			for (const [width, paint, strength] of [[0.24, color, 0.35], [0.1, color, 0.8], [0.035, '#ffffff', 1]] as const) {
				context.globalAlpha = strength * (1 - tail);
				context.strokeStyle = paint;
				context.lineWidth = width;
				context.lineCap = 'round';
				context.beginPath();
				for (let step = 0; step <= 14; step++) {
					const at = along(tail + (head - tail) * (step / 14));
					context[step ? 'lineTo' : 'moveTo'](at.x, at.y);
				}
				context.stroke();
			}
			const tip = along(head);
			light.glow(tip.x, tip.y, age < travel ? 0.5 : 0.5 + (age - travel) * 2.4, color, 1 - tail);
		});
		light.scene(starts + travel, 0.35, 'light', (context, age, life) => {
			context.globalAlpha = fade(age, life);
			context.strokeStyle = color;
			context.lineWidth = 0.08 * fade(age, life);
			context.beginPath();
			context.arc(end.x, end.y, 0.3 + easeOut(age / life) * 0.55, 0, FULL_TURN);
			context.stroke();
		});
	});
}

export function playBlast(light: LightCanvas, blast: Blast) {
	const wait = blast.delay / 1000;
	if (blast.shape === 'burst') supernova(light, blast.at, blast.radius, wait);
	else if (blast.shape === 'beams') moonstone(light, blast.at, blast.targets, wait);
	else comet(light, blast.at, blast.shape === 'column', wait);
}

/** A power is made: the light of the matched stones winds into one place, and a ring opens. */
export function playMade(light: LightCanvas, cell: number, color: string, wait: number) {
	const { x, y } = centerOf(cell);
	const gather = 0.3;
	light.scene(wait, gather, 'light', (_, age, life) => {
		const part = age / life;
		for (let arm = 0; arm < 9; arm++) {
			const angle = (arm / 9) * FULL_TURN + part * 4.2;
			const distance = 1.5 * (1 - part) ** 1.4;
			light.glow(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, 0.26, arm % 2 ? color : GOLD, 0.4 + part * 0.6);
		}
	});
	light.scene(wait + gather, 0.5, 'light', (context, age, life) => {
		const left = fade(age, life);
		light.glow(x, y, 1.3 * (0.5 + age), GOLD, left ** 2);
		context.globalAlpha = left;
		context.strokeStyle = '#fff3cf';
		context.lineWidth = 0.09 * left;
		context.beginPath();
		context.arc(x, y, 0.4 + easeOut(age / life) * 0.8, 0, FULL_TURN);
		context.stroke();
		// A four-pointed star for the first instant.
		context.fillStyle = '#ffffff';
		context.translate(x, y);
		const long = 1.35 * left;
		for (let arm = 0; arm < 4; arm++) {
			context.rotate(HALF_TURN / 2);
			context.beginPath();
			context.moveTo(0, -0.05);
			context.lineTo(long, 0);
			context.lineTo(0, 0.05);
			context.fill();
		}
	});
}
