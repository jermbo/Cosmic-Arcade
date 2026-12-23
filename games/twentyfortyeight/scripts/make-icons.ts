// Draws the app icons (four clay tiles: 2, 0, 4, 8) from one SVG. Run: npm run icons -w twentyfortyeight
// Uses sharp, which the repo already has through Astro. The digits are paths, so no font is needed.
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const out = new URL('../public/icons/', import.meta.url);
mkdirSync(out, { recursive: true });

const PAGE = '#f6efe3';
const INK = '#2b2430';

/** Each digit as thick rounded strokes in a 100×100 box. */
const DIGITS: Record<string, string> = {
	'2': 'M 32 38 C 32 18 68 18 68 38 C 68 52 34 62 32 78 L 70 78',
	'0': 'M 50 22 C 26 22 26 78 50 78 C 74 78 74 22 50 22 Z',
	'4': 'M 60 78 L 60 22 L 28 62 L 74 62',
	'8': 'M 50 49 C 30 49 30 22 50 22 C 70 22 70 49 50 49 C 26 49 26 78 50 78 C 74 78 74 49 50 49 Z',
};

const TILES = [
	{ digit: '2', x: 76, y: 76, color: '#fbbc37' },
	{ digit: '0', x: 264, y: 76, color: '#f6914a' },
	{ digit: '4', x: 76, y: 264, color: '#fd4f48' },
	{ digit: '8', x: 264, y: 264, color: 'url(#gold)' },
];

function art(scale: number) {
	const tiles = TILES.map(
		({ digit, x, y, color }) => `<g transform="translate(${x} ${y})">
			<rect y="12" width="172" height="172" rx="42" fill="#5a3c1e" fill-opacity="0.28"/>
			<rect width="172" height="172" rx="42" fill="${color}"/>
			<path d="M 42 7 H 130" stroke="#fff" stroke-opacity="0.5" stroke-width="8" stroke-linecap="round"/>
			<path transform="translate(14 16) scale(1.44)" d="${DIGITS[digit]}" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
		</g>`,
	).join('');
	return `<g transform="translate(256 256) scale(${scale}) translate(-256 -262)">${tiles}</g>`;
}

function svg(maskable: boolean) {
	const page = maskable ? `<rect width="512" height="512" fill="${PAGE}"/>` : `<rect x="8" y="8" width="496" height="496" rx="112" fill="${PAGE}"/>`;
	const gold = '<defs><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0ae"/><stop offset="0.5" stop-color="#ffc93c"/><stop offset="1" stop-color="#f09a1c"/></linearGradient></defs>';
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${gold}${page}${art(maskable ? 0.8 : 1.02)}</svg>`;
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
for (const [name, source, size] of jobs) {
	writeFileSync(new URL(name, out), await sharp(Buffer.from(source)).resize(size, size).png().toBuffer());
}
console.log(`Wrote ${jobs.length + 2} icons.`);
