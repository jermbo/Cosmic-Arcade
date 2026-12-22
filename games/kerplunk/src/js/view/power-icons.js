// The small pictures of the power-ups, drawn on a canvas. Each is centered at (0, 0) with radius r.

import { PALETTE } from './sprites/block-sprites.js';
import { DANGER_RED } from './canvas-shapes.js';

/** The names of every power-up: Endless and Timed, then Lines, then Rise. */
export const POWER_NAMES = { prism: 'Prism', blast: 'Blast', remix: 'Remix', turn: 'Turn', single: 'Single', bomb: 'Bomb', slow: 'Slow', clear: 'Clear' };

const DRAW_ICON = {
	prism: drawPrismIcon,
	blast: drawBlastIcon,
	remix: drawRemixIcon,
	turn: drawTurnIcon,
	single: drawSingleIcon,
	bomb: drawBombIcon,
	slow: drawSlowIcon,
	clear: drawClearIcon,
};

/** Draws the icon of a power-up, centered at (x, y) and about `size` wide. */
export function drawPowerIcon(ctx, kind, x, y, size, ink) {
	const radius = size / 2;
	ctx.save();
	ctx.translate(x, y);
	DRAW_ICON[kind](ctx, radius, ink);
	ctx.restore();
}

/** A gem cut into four colored facets. */
function drawPrismIcon(ctx, r, ink) {
	const corners = [
		[0, -r],
		[r, 0],
		[0, r],
		[-r, 0],
	];
	corners.forEach((corner, i) => {
		const next = corners[(i + 1) % corners.length];
		ctx.fillStyle = PALETTE[i].base;
		ctx.beginPath();
		ctx.moveTo(0, 0);
		ctx.lineTo(...corner);
		ctx.lineTo(...next);
		ctx.closePath();
		ctx.fill();
	});
	ctx.strokeStyle = ink;
	ctx.lineWidth = 2;
	ctx.lineJoin = 'round';
	ctx.beginPath();
	ctx.moveTo(...corners[0]);
	for (const corner of corners.slice(1)) ctx.lineTo(...corner);
	ctx.closePath();
	ctx.stroke();
}

/** A burst: a red core with eight rays. */
function drawBlastIcon(ctx, r, ink) {
	const RAYS = 8;
	ctx.strokeStyle = ink;
	ctx.lineWidth = Math.max(2, r * 0.26);
	ctx.beginPath();
	for (let i = 0; i < RAYS; i++) {
		const angle = (i / RAYS) * Math.PI * 2;
		ctx.moveTo(Math.cos(angle) * r * 0.55, Math.sin(angle) * r * 0.55);
		ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
	}
	ctx.stroke();
	ctx.fillStyle = DANGER_RED;
	ctx.beginPath();
	ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
	ctx.fill();
	ctx.lineWidth = 2;
	ctx.stroke();
}

/** Two arrows chasing each other in a circle. */
function drawRemixIcon(ctx, r, ink) {
	ctx.strokeStyle = ink;
	ctx.fillStyle = ink;
	ctx.lineWidth = Math.max(2, r * 0.24);
	const arcRadius = r * 0.72;
	const arrowAngle = -Math.PI * 0.1;
	for (let i = 0; i < 2; i++) {
		ctx.save();
		ctx.rotate(i * Math.PI);
		ctx.beginPath();
		ctx.arc(0, 0, arcRadius, -Math.PI * 0.85, arrowAngle);
		ctx.stroke();
		// The arrow head at the end of the arc.
		const tipX = Math.cos(arrowAngle) * arcRadius;
		const tipY = Math.sin(arrowAngle) * arcRadius;
		ctx.beginPath();
		ctx.moveTo(tipX + r * 0.38, tipY - r * 0.05);
		ctx.lineTo(tipX - r * 0.12, tipY - r * 0.3);
		ctx.lineTo(tipX - r * 0.12, tipY + r * 0.3);
		ctx.closePath();
		ctx.fill();
		ctx.restore();
	}
}

/** Sets the pen for a line icon. */
function startLines(ctx, r, ink) {
	ctx.strokeStyle = ink;
	ctx.fillStyle = ink;
	ctx.lineWidth = Math.max(2, r * 0.24);
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
}

/** Turn: one arrow that goes most of the way around. */
function drawTurnIcon(ctx, r, ink) {
	startLines(ctx, r, ink);
	ctx.beginPath();
	ctx.arc(0, 0, r * 0.72, -Math.PI * 0.35, Math.PI * 1.2);
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(-r * 0.95, -r * 0.05);
	ctx.lineTo(-r * 0.6, -r * 0.8);
	ctx.lineTo(-r * 0.15, -r * 0.2);
	ctx.closePath();
	ctx.fill();
}

/** Single: one block. */
function drawSingleIcon(ctx, r, ink) {
	startLines(ctx, r, ink);
	ctx.fillStyle = PALETTE[2].base;
	ctx.beginPath();
	ctx.rect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2);
	ctx.fill();
	ctx.stroke();
}

/** Bomb: a red ball with a fuse. It is also the block that the player steers. */
function drawBombIcon(ctx, r, ink) {
	startLines(ctx, r, ink);
	ctx.beginPath();
	ctx.moveTo(r * 0.3, -r * 0.4);
	ctx.quadraticCurveTo(r * 0.5, -r * 0.95, r * 0.9, -r * 0.8);
	ctx.stroke();
	ctx.fillStyle = DANGER_RED;
	ctx.beginPath();
	ctx.arc(-r * 0.1, r * 0.2, r * 0.7, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = '#ffffff';
	ctx.beginPath();
	ctx.arc(-r * 0.35, -r * 0.05, r * 0.16, 0, Math.PI * 2);
	ctx.fill();
}

/** Slow: a clock. */
function drawSlowIcon(ctx, r, ink) {
	startLines(ctx, r, ink);
	ctx.beginPath();
	ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
	ctx.moveTo(0, -r * 0.45);
	ctx.lineTo(0, 0);
	ctx.lineTo(r * 0.35, r * 0.2);
	ctx.stroke();
}

/** Clear: two red rows. */
function drawClearIcon(ctx, r, ink) {
	startLines(ctx, r, ink);
	ctx.fillStyle = DANGER_RED;
	for (const top of [-0.75, 0.15]) {
		ctx.beginPath();
		ctx.rect(-r * 0.9, r * top, r * 1.8, r * 0.6);
		ctx.fill();
		ctx.stroke();
	}
}
