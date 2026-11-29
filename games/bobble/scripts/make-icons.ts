// Draws the app icons (a toy tug on calm water, with a lit lantern) from one SVG. Run: npm run icons -w bobble
// Uses sharp, which the repo already has through Astro.
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const out = new URL('../public/icons/', import.meta.url);
mkdirSync(out, { recursive: true });

// The Oat theme's page, a mid harbor blue, and the Harbor paint for the Tug.
const BG = '#f6efe3';
const WATER = '#8fa3cf';
const WELL = '#7f93bf';
const HULL = '#4ed089';
const DECK = '#f4e7cf';
const CABIN = '#fffaf0';

function art(scale: number) {
	return `<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
		<rect x="40" y="96" width="432" height="320" rx="84" fill="${WATER}"/>
		<path d="M 72 330 q 24 -14 48 0 t 48 0 t 48 0 t 48 0 t 48 0 t 48 0 t 48 0" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="8" stroke-linecap="round"/>
		<circle cx="120" cy="170" r="30" fill="${WELL}"/>
		<circle cx="120" cy="170" r="22" fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="7"/>
		<g transform="translate(96 196)">
			<path d="M 34 6 H 250 C 290 6 316 30 320 60 C 316 90 290 114 250 114 H 34 Q 8 114 8 88 V 32 Q 8 6 34 6 Z" fill="#000" fill-opacity="0.16" transform="translate(0 12)"/>
			<path d="M 34 6 H 250 C 290 6 316 30 320 60 C 316 90 290 114 250 114 H 34 Q 8 114 8 88 V 32 Q 8 6 34 6 Z" fill="${HULL}"/>
			<path d="M 44 20 H 246 C 280 20 300 40 302 60 C 300 80 280 100 246 100 H 44 Q 24 100 24 82 V 38 Q 24 20 44 20 Z" fill="${DECK}"/>
			<rect x="60" y="34" width="120" height="52" rx="14" fill="${CABIN}" stroke="#2f8f5a" stroke-width="5"/>
			<rect x="74" y="45" width="92" height="30" rx="9" fill="${HULL}"/>
			<circle cx="226" cy="60" r="20" fill="${HULL}" stroke="#2f8f5a" stroke-width="5"/>
			<circle cx="226" cy="60" r="9" fill="#3b3541"/>
		</g>
		<circle cx="392" cy="176" r="56" fill="#ffb547" fill-opacity="0.35"/>
		<circle cx="392" cy="176" r="28" fill="#ffb547" stroke="#8a4a16" stroke-opacity="0.5" stroke-width="5"/>
		<ellipse cx="388" cy="168" rx="9" ry="12" fill="#fff" fill-opacity="0.85"/>
	</g>`;
}

function svg(maskable: boolean) {
	const bg = maskable ? `<rect width="512" height="512" fill="${BG}"/>` : `<rect x="8" y="8" width="496" height="496" rx="112" fill="${BG}"/>`;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${bg}${art(maskable ? 0.74 : 0.94)}</svg>`;
}

const plain = svg(false);
const mask = svg(true);
writeFileSync(new URL('icon.svg', out), plain);
writeFileSync(new URL('../favicon.svg', out), plain);
const jobs: [string, string, number][] = [
	['icon-192.png', plain, 192],
	['icon-512.png', plain, 512],
	['maskable-192.png', mask, 192],
	['maskable-512.png', mask, 512],
	['apple-touch-icon.png', mask, 180],
];
for (const [name, src, size] of jobs) {
	writeFileSync(new URL(name, out), await sharp(Buffer.from(src)).resize(size, size).png().toBuffer());
}
console.log(`Wrote ${jobs.length + 2} icons.`);
