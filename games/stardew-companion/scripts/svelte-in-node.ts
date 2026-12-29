// Lets Node load the state files (*.svelte.ts), so a test can use the real ones. Run with: node --conditions=browser --import ./scripts/svelte-in-node.ts
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { fileURLToPath } from 'node:url';
import { compileModule } from 'svelte/compiler';

registerHooks({
	load(url, context, nextLoad) {
		if (!url.endsWith('.svelte.ts')) return nextLoad(url, context);
		const filename = fileURLToPath(url);
		const script = stripTypeScriptTypes(readFileSync(filename, 'utf8'));
		return { format: 'module', source: compileModule(script, { generate: 'client', filename }).js.code, shortCircuit: true };
	},
});
