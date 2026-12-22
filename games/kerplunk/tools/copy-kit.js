// Copies the cozy kit (games/cozy-kit) into src/kit/: the shared themes and the fonts.
// Also copies the code and style files of games/app-life (sleep and wake, idle, the frame loop, quiet audio) to kit/app-life/.
// Kerplunk is plain files with no bundler, so it keeps its own copy. Run: npm run kit
// (build.js runs it first, so a build always has the kit's latest themes).
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';

const kit = new URL('../../cozy-kit/', import.meta.url);
const out = new URL('../src/kit/', import.meta.url);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const file of ['themes.js', 'fonts.css']) cpSync(new URL(file, kit), new URL(file, out));
cpSync(new URL('fonts/', kit), new URL('fonts/', out), { recursive: true });
const appLife = new URL('../../app-life/', import.meta.url);
mkdirSync(new URL('app-life/', out), { recursive: true });
for (const file of readdirSync(appLife).filter((name) => name.endsWith('.js') || name.endsWith('.css'))) cpSync(new URL(file, appLife), new URL(`app-life/${file}`, out));
console.log('Copied the cozy kit and app-life to src/kit/.');
