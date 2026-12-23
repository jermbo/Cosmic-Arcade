// Draws the app icons (a light board that crosses the ring of a planet) from one SVG. Run: npm run icons -w perigee
// Uses sharp, which the repo already has through Astro.
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const out = new URL('../public/icons/', import.meta.url);
mkdirSync(out, { recursive: true });

const NIGHT = '#0b2430';
/** A ring around the planet. In front, only the near half is drawn, over the planet. */
const ringHalf = (isFront: boolean, width: number, reach: number, color: string) => {
	const shape = isFront
		? `<path d="M ${-reach} 0 A ${reach} ${reach * 0.3} 0 0 0 ${reach} 0"`
		: `<ellipse rx="${reach}" ry="${reach * 0.3}"`;
	return `${shape} fill="none" stroke="${color}" stroke-width="${width}"/>`;
};

const rings = (isFront: boolean) => `<g transform="rotate(-24)">
	${ringHalf(isFront, 34, 214, '#8fd4ea')}${ringHalf(isFront, 10, 178, '#3f87a5')}
</g>`;

const art = (scale: number) => `<g transform="translate(256 256) scale(${scale})">
	${rings(false)}
	<clipPath id="ball"><circle r="124"/></clipPath>
	<g clip-path="url(#ball)">
		<circle r="124" fill="#f3b489"/>
		<g transform="rotate(-24)"><path d="M-140 -74H140V-46H-140ZM-140 6H140V44H-140Z" fill="#d9825f"/><path d="M-140 -20H140V-8H-140Z" fill="#ffd9b3"/></g>
		<path d="M-140 -140H140V140H-140ZM42 -46A124 124 0 1 0 42 -45Z" fill="#5a2c34" fill-opacity="0.38" fill-rule="evenodd"/>
	</g>
	${rings(true)}
	<g transform="rotate(-24) translate(74 60)"><path d="M-64 0C-30 -17 34 -17 66 0 34 17 -30 17 -64 0Z" fill="#fff"/><path d="M-196 0C-150 -9 -110 -9 -72 0 -110 9 -150 9 -196 0Z" fill="#ff6a3a"/></g>
</g>`;

function icon(isMaskable: boolean) {
	const back = isMaskable ? `<rect width="512" height="512" fill="${NIGHT}"/>` : `<rect x="8" y="8" width="496" height="496" rx="112" fill="${NIGHT}"/>`;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${back}${art(isMaskable ? 0.82 : 1)}</svg>`;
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
