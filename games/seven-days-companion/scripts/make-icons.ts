// Draws the app icons: a base on tall legs under a blood moon. Run: see "Icons" in the README.
// Uses sharp, which the repo already has through Astro.
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const out = new URL('../public/icons/', import.meta.url);
mkdirSync(out, { recursive: true });

// The base is in the middle, because a maskable icon can lose its edges.
const picture = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
	<rect width="100" height="100" fill="#5e1720"/>
	<circle cx="66" cy="34" r="21" fill="#ff7a55"/>
	<path d="M0 80h100v20H0z" fill="#2a0c11"/>
	<g fill="#c8f03c" stroke="#150609" stroke-width="4" stroke-linejoin="round">
		<path d="M29 50h8v31h-8zM54 50h8v31h-8z"/>
		<path d="M24 38h43v14H24z"/>
		<path d="M24 26h9v12h-9zM41 26h9v12h-9zM58 26h9v12h-9z"/>
		<path d="M67 52v-8l19 37H76z"/>
	</g>
</svg>`;

writeFileSync(new URL('../favicon.svg', out), picture);
const sizes: [string, number][] = [['icon-192.png', 192], ['icon-512.png', 512], ['maskable-512.png', 512], ['apple-touch-icon.png', 180]];
for (const [name, size] of sizes) writeFileSync(new URL(name, out), await sharp(Buffer.from(picture), { density: 400 }).resize(size, size).png().toBuffer());
console.log(`Wrote ${sizes.length + 1} icons.`);
