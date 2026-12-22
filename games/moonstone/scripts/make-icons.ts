// Draws the app icons (the sleepy moon with two charms) from one SVG. Run: npm run icons -w moonstone
// Uses sharp, which the repo already has through Astro.
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { circlePath, STAR } from '../src/ui/shapes.ts';

const out = new URL('../public/icons/', import.meta.url);
mkdirSync(out, { recursive: true });

const SKY = '#4a3b7c';
const INK = '#41335c';

const star = (x: number, y: number, size: number, turn: number) => `<g transform="translate(${x} ${y}) scale(${size}) rotate(${turn}) translate(-50 -50)">
	<path d="${STAR}" transform="translate(0 6)" fill="#c98a1c"/><path d="${STAR}" fill="#fbbc37"/>
</g>`;

const art = (scale: number) => `<g transform="translate(256 256) scale(${scale})">
	<path d="${circlePath(0, 12, 170)}" fill="#c9a765"/>
	<path d="${circlePath(0, 0, 170)}" fill="#fff0bd"/>
	<g fill="#7a5ea8" fill-opacity="0.16"><circle cx="92" cy="-86" r="24"/><circle cx="-104" cy="-70" r="17"/><circle cx="36" cy="118" r="19"/></g>
	<g fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round"><path d="M -84 0 Q -56 28 -28 0 M 28 0 Q 56 28 84 0 M -20 54 Q 0 70 20 54"/></g>
	<g fill="#ff8fb8" fill-opacity="0.7"><circle cx="-94" cy="46" r="20"/><circle cx="94" cy="46" r="20"/></g>
	${star(-150, -150, 1.05, -14)}${star(160, 146, 0.8, 12)}
</g>`;

function icon(maskable: boolean) {
	const back = maskable ? `<rect width="512" height="512" fill="${SKY}"/>` : `<rect x="8" y="8" width="496" height="496" rx="112" fill="${SKY}"/>`;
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
