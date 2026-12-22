// Draws the app icons (the moon with two stones) from one SVG. Run: npm run icons -w moonstone
// Uses sharp, which the repo already has through Astro.
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import type { Stone } from '../src/core/types.ts';
import { CUTS } from '../src/ui/cuts.ts';
import { circlePath, starPath } from '../src/ui/shapes.ts';

const out = new URL('../public/icons/', import.meta.url);
mkdirSync(out, { recursive: true });

const NIGHT = '#2c2438';
const GOLD = '#ffe3a1';
const STAR = starPath(5, 19, 8, 0.05);
const MOON_SIGN = 'M 55 32 A 18.5 18.5 0 1 0 67 59 A 16 16 0 0 1 55 32 Z';

function stoneArt(stone: Stone, color: string, under: string, sign: string, x: number, y: number, size: number, turn: number) {
	const { outline, table, facets, middle } = CUTS[stone];
	const facetArt = facets.map(({ path, light }) => `<path d="${path}" fill="${light > 0 ? '#fff' : '#0b0414'}" fill-opacity="${Math.abs(light) * 0.44}"/>`).join('');
	return `<g transform="translate(${x} ${y}) scale(${size}) rotate(${turn}) translate(-50 -50)">
	<path d="${outline}" transform="translate(0 5)" fill="${under}"/><path d="${outline}" fill="${color}"/>${facetArt}
	<path d="${table}" fill="#fff" fill-opacity="0.16"/>
	<g transform="translate(${middle[0] - 50} ${middle[1] - 50})"><path d="${sign}" fill="${under}" transform="translate(-0.8 -1.8)"/><path d="${sign}" fill="${GOLD}"/></g>
</g>`;
}

const SHINE = `<defs><radialGradient id="milk" cx="0.4" cy="0.34" r="0.78"><stop offset="0" stop-color="#fff"/><stop offset="0.45" stop-color="#e9ecf5"/><stop offset="0.8" stop-color="#b3bfdc"/><stop offset="1" stop-color="#8593bd"/></radialGradient></defs>`;

const art = (scale: number) => `${SHINE}<g transform="translate(256 256) scale(${scale})">
	<path d="${circlePath(0, 10, 176)}" fill="#15101d"/>
	<path d="${circlePath(0, 0, 176)}" fill="#5a4b6e"/>
	<path d="${circlePath(0, 0, 150)}" fill="url(#milk)"/>
	<g fill="#7f86a8" fill-opacity="0.36"><ellipse cx="-46" cy="-54" rx="50" ry="36"/><ellipse cx="62" cy="-46" rx="30" ry="26"/><ellipse cx="-62" cy="38" rx="34" ry="32"/><circle cx="34" cy="86" r="20"/><circle cx="44" cy="22" r="15"/></g>
	${stoneArt('amber', '#e0a02e', '#5c3a0c', STAR, -138, 134, 1.6, -10)}${stoneArt('sapphire', '#2f66c4', '#122448', MOON_SIGN, 142, 138, 1.35, 8)}
</g>`;

function icon(maskable: boolean) {
	const back = maskable ? `<rect width="512" height="512" fill="${NIGHT}"/>` : `<rect x="8" y="8" width="496" height="496" rx="112" fill="${NIGHT}"/>`;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${back}${art(maskable ? 0.86 : 1.04)}</svg>`;
}

const plain = icon(false);
const maskable = icon(true);
writeFileSync(new URL('icon.svg', out), plain);
writeFileSync(new URL('../favicon.svg', out), plain);

const files: [name: string, source: string, size: number][] = [
	['icon-192.png', plain, 192],
	['icon-512.png', plain, 512],
	['maskable-192.png', maskable, 192],
	['maskable-512.png', maskable, 512],
	['apple-touch-icon.png', maskable, 180],
];
for (const [name, source, size] of files) {
	writeFileSync(new URL(name, out), await sharp(Buffer.from(source)).resize(size, size).png().toBuffer());
}
console.log(`Wrote ${files.length + 2} icons.`);
