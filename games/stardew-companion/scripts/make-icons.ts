// Draws the app icons from the pixel barn. Run: see "Icons" in the README.
// Uses sharp, which the repo already has through Astro.
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { iconShapes } from '../src/art/icons.ts';

const out = new URL('../public/icons/', import.meta.url);
mkdirSync(out, { recursive: true });

const SKY = '#8fd0ee';
const GRASS = '#5f9e48';
const EDGE = '#3f7a38';

/** The barn on a field, on a grid of 20 pixels. A maskable icon can lose its edges, so the barn is in the middle for all. */
function svg(): string {
	const barn = iconShapes('barn').map(({ color, path }) => `<path d="${path}" fill="${color}"/>`).join('');
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" shape-rendering="crispEdges">
		<rect width="20" height="20" fill="${SKY}"/>
		<path d="M2 4h4v1h2v1h-7v-1h1zM14 2h3v1h1v1h-5v-1h1z" fill="#ffffff"/>
		<path d="M0 14h20v6h-20z" fill="${GRASS}"/><path d="M0 14h20v1h-20z" fill="${EDGE}"/>
		<g transform="translate(4 4)">${barn}</g>
	</svg>`;
}

const picture = svg();
writeFileSync(new URL('../favicon.svg', out), picture);
const sizes: [string, number][] = [['icon-192.png', 192], ['icon-512.png', 512], ['maskable-512.png', 512], ['apple-touch-icon.png', 180]];
for (const [name, size] of sizes) {
	const big = await sharp(Buffer.from(picture), { density: 72 * 26 }).resize(size, size, { kernel: 'nearest' }).png().toBuffer();
	writeFileSync(new URL(name, out), big);
}
console.log(`Wrote ${sizes.length + 1} icons.`);
