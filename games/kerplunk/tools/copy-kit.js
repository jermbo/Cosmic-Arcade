// Copies the cozy kit (games/cozy-kit) into src/kit/: the shared themes and the fonts.
// Also copies games/app-life (background pause for sound and timers) as kit/app-life.js.
// Kerplunk is plain files with no bundler, so it keeps its own copy. Run: npm run kit
// (build.js runs it first, so a build always has the kit's latest themes).
import { cpSync, mkdirSync, rmSync } from 'node:fs';

const kit = new URL('../../cozy-kit/', import.meta.url);
const out = new URL('../src/kit/', import.meta.url);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const file of ['themes.js', 'fonts.css']) cpSync(new URL(file, kit), new URL(file, out));
cpSync(new URL('fonts/', kit), new URL('fonts/', out), { recursive: true });
cpSync(new URL('../../app-life/index.js', import.meta.url), new URL('app-life.js', out));
console.log('Copied the cozy kit and app-life to src/kit/.');
