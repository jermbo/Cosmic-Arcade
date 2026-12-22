/** Draws a dish poster: a page of the sketchbook to share. */
import type { Dish } from '../core/book.ts';
import type { Stroke } from '../core/strokes.ts';
import { PAGE_H, PAGE_W, drawStrokes } from '../core/strokes.ts';
import { clientOf, eventOf, locationOf, reactionOf } from '../core/tables.ts';

const W = 1080;
const H = 1350;
const INK = '#2b2733';
const RED = '#c2410c';
const HEAD = 'Caveat, cursive';
const BODY = '"Patrick Hand", cursive';

/** The first sentence of a card's text, for a short line on the poster. */
const firstSentence = (text: string) => text.match(/^[^.?!]*[.?!]/)?.[0] ?? text;

/** Breaks text into lines that fit. The last line ends in … when text is left over. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number): string[] {
	const lines: string[] = [];
	let line = '';
	for (const word of text.split(/\s+/).filter(Boolean)) {
		const next = line ? `${line} ${word}` : word;
		if (line && ctx.measureText(next).width > width) {
			lines.push(line);
			line = word;
		} else line = next;
	}
	if (line) lines.push(line);
	if (lines.length <= maxLines) return lines;
	let last = lines[maxLines - 1];
	while (last && ctx.measureText(`${last}…`).width > width) last = last.slice(0, -1);
	return [...lines.slice(0, maxLines - 1), `${last.trimEnd()}…`];
}

/** Writes centered lines and returns the y under them. */
function write(ctx: CanvasRenderingContext2D, text: string, y: number, font: string, color: string, size: number, maxLines = 1) {
	ctx.font = font;
	ctx.fillStyle = color;
	for (const line of wrap(ctx, text, W - 140, maxLines)) {
		ctx.fillText(line, W / 2, y, W - 100);
		y += size;
	}
	return y;
}

function tape(ctx: CanvasRenderingContext2D, x: number, y: number, turn: number) {
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(turn);
	ctx.fillStyle = 'rgba(242, 195, 90, 0.7)';
	ctx.fillRect(-80, -22, 160, 44);
	ctx.restore();
}

export async function makePoster(dish: Dish, strokes: Stroke[]): Promise<Blob> {
	await Promise.all([document.fonts.load(`700 80px ${HEAD}`), document.fonts.load(`40px ${BODY}`)]).catch(() => {});
	const canvas = document.createElement('canvas');
	canvas.width = W;
	canvas.height = H;
	const ctx = canvas.getContext('2d')!;

	ctx.fillStyle = '#f4ecd8';
	ctx.fillRect(0, 0, W, H);
	ctx.fillStyle = 'rgba(43, 39, 51, 0.14)';
	for (let y = 30; y < H; y += 44) for (let x = 30; x < W; x += 44) ctx.fillRect(x, y, 3, 3);

	ctx.textAlign = 'center';
	ctx.textBaseline = 'alphabetic';
	write(ctx, dish.restaurant || "Today's Specials", 72, `40px ${BODY}`, INK, 44);
	write(ctx, "today's special", 122, `700 44px ${HEAD}`, RED, 44);
	const under = write(ctx, dish.name, 200, `700 82px ${HEAD}`, INK, 76, 2);

	// The dish: a taped page with the drawing, or a plate for a paper dish.
	// Low enough that the tape stays clear of the name.
	const top = under + 8;
	const bottom = 955;
	const h = bottom - top;
	const w = (h * PAGE_W) / PAGE_H;
	const x = (W - w) / 2;
	ctx.save();
	ctx.shadowColor = 'rgba(43, 39, 51, 0.22)';
	ctx.shadowBlur = 24;
	ctx.shadowOffsetY = 10;
	ctx.fillStyle = '#fffdf7';
	ctx.fillRect(x, top, w, h);
	ctx.restore();

	if (dish.canvas === 'screen' && strokes.length) {
		// The strokes go on their own layer, so the eraser never cuts the paper.
		const layer = document.createElement('canvas');
		layer.width = PAGE_W;
		layer.height = PAGE_H;
		drawStrokes(layer.getContext('2d')!, strokes);
		ctx.drawImage(layer, x, top, w, h);
	} else {
		ctx.strokeStyle = INK;
		ctx.lineWidth = 5;
		for (const r of [0.34, 0.24]) {
			ctx.beginPath();
			ctx.ellipse(W / 2, top + h * 0.46, w * r, w * r * 0.96, 0.06, 0, Math.PI * 2);
			ctx.stroke();
		}
		const note = dish.canvas === 'paper' ? 'drawn on paper' : 'an empty plate';
		write(ctx, note, top + h * 0.88, `700 52px ${HEAD}`, INK, 52);
	}
	tape(ctx, x + 14, top + 8, -0.7);
	tape(ctx, x + w - 14, top + 8, 0.7);

	const { notes, cards } = dish.job;
	let y = 1012;
	y = write(ctx, notes.client ? `For ${notes.client}` : firstSentence(clientOf(cards.client!)), y, `38px ${BODY}`, INK, 44, 1);
	y = write(ctx, notes.event || firstSentence(eventOf(cards.event!)), y, `38px ${BODY}`, INK, 44, 1);
	y = write(ctx, notes.location ? `Cooked at ${notes.location}` : firstSentence(locationOf(cards.location!)), y, `38px ${BODY}`, INK, 44, 1);
	write(ctx, reactionOf(dish.reaction), y + 34, `700 56px ${HEAD}`, RED, 56, 2);
	write(ctx, dish.players.join(' · '), H - 30, `28px ${BODY}`, INK, 30);

	return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))), 'image/png'));
}

export function download(blob: Blob, name: string) {
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = name;
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
