// Draws the app icons (the traveling diner on sketchbook paper) from one SVG. Run: npm run icons -w todays-specials
// Uses sharp, which the repo already has through Astro.
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';

const out = new URL('../public/icons/', import.meta.url);

const PAPER = '#f4ecd8';
const INK = '#2b2733';
const RED = '#e4572e';
const CREAM = '#fffaf0';
const LAMP = '#f2b134';

function art(scale: number) {
	const stripes = Array.from({ length: 6 }, (_, i) => {
		const x = 92 + i * 55;
		return `<path d="M ${x} 196 h 55 v 46 q -27 30 -55 0 Z" fill="${i % 2 ? CREAM : RED}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>`;
	}).join('');
	return `<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
		<path d="M 112 244 L 108 402 Q 256 414 404 400 L 400 244 Z" fill="${CREAM}" stroke="${INK}" stroke-width="11" stroke-linejoin="round"/>
		<path d="M 100 198 Q 118 132 170 124 Q 256 108 342 124 Q 398 134 412 198 Z" fill="${LAMP}" stroke="${INK}" stroke-width="11" stroke-linejoin="round"/>
		${stripes}
		<path d="M 142 290 h 112 v 66 h -112 Z" fill="${LAMP}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
		<path d="M 198 290 v 66" stroke="${INK}" stroke-width="7"/>
		<path d="M 300 400 v -108 q 34 -12 68 0 v 108" fill="${RED}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
		<circle cx="353" cy="348" r="7" fill="${INK}"/>
		<path d="M 220 116 q -22 -24 0 -46 q 18 -18 4 -38 M 284 112 q -22 -24 0 -46 q 18 -18 4 -38" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
		<path d="M 84 436 q 80 -12 168 -2 M 286 440 q 70 -10 140 -6 M 42 330 h 36 M 30 372 h 46" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
	</g>`;
}

function svg(maskable: boolean) {
	const bg = maskable ? `<rect width="512" height="512" fill="${PAPER}"/>` : `<rect x="8" y="8" width="496" height="496" rx="112" fill="${PAPER}"/>`;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${bg}${art(maskable ? 0.74 : 0.96)}</svg>`;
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
