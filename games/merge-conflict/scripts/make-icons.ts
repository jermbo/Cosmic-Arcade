// Draws the app icons (two arrows that collide, with a bug between them). Run: npm run icons -w merge-conflict
// Uses sharp, which the repo already has through Astro.
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';

const out = new URL('../public/icons/', import.meta.url);

const NIGHT = '#1b1730';
const INK = '#0c0a16';
const MINE = '#35d6c0';
const THEIRS = '#ff5fa2';
const GOLD = '#ffe45c';
const WHITE = '#ffffff';

function art(scale: number): string {
	const arrow = (path: string, fill: string) =>
		`<path d="${path}" transform="translate(12 12)" fill="${INK}"/><path d="${path}" fill="${fill}" stroke="${INK}" stroke-width="13" stroke-linejoin="round"/>`;
	return `<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
		${arrow('M 40 104 H 138 L 240 256 L 138 408 H 40 L 142 256 Z', MINE)}
		${arrow('M 472 104 H 374 L 272 256 L 374 408 H 472 L 370 256 Z', THEIRS)}
		<g stroke="${WHITE}" stroke-width="30" stroke-linecap="round" fill="none">
			<path d="M214 236 170 214M210 270 164 276M222 304 186 340M298 236 342 214M302 270 348 276M290 304 326 340M236 190 214 150M276 190 298 150"/>
		</g>
		<g stroke="${INK}" stroke-width="12" stroke-linecap="round" fill="none">
			<path d="M214 236 170 214M210 270 164 276M222 304 186 340M298 236 342 214M302 270 348 276M290 304 326 340M236 190 214 150M276 190 298 150"/>
		</g>
		<ellipse cx="256" cy="276" rx="62" ry="78" fill="${GOLD}" stroke="${INK}" stroke-width="13"/>
		<path d="M256 258V352" stroke="${INK}" stroke-width="10"/>
		<g stroke="${INK}" stroke-width="10" fill="${WHITE}"><circle cx="230" cy="212" r="29"/><circle cx="282" cy="212" r="29"/></g>
		<g fill="${INK}"><circle cx="234" cy="208" r="12"/><circle cx="278" cy="208" r="12"/><circle cx="230" cy="292" r="11"/><circle cx="283" cy="316" r="13"/></g>
	</g>`;
}

function svg(maskable: boolean): string {
	const ground = maskable ? `<rect width="512" height="512" fill="${NIGHT}"/>` : `<rect x="8" y="8" width="496" height="496" rx="104" fill="${NIGHT}"/>`;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${ground}${art(maskable ? 0.76 : 0.94)}</svg>`;
}

const plain = svg(false);
const mask = svg(true);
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
console.log(`Wrote ${jobs.length + 1} icons.`);
