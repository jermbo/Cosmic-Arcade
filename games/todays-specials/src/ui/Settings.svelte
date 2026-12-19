<script lang="ts">
	// Settings and the backup file.
	import { perfOverlay, setPerfOverlay } from '@arcade/app-life';
	import { getDrawing, replaceDrawings } from '../app/drawings.ts';
	import { download } from '../app/poster.ts';
	import type { Backup, Settings as SettingsData } from '../core/book.ts';
	import { drawingIds, freshStore, makeBackup, readBackup } from '../core/book.ts';
	import type { Stroke } from '../core/strokes.ts';
	import { app } from './app.svelte.ts';
	import Confirm from './Confirm.svelte';
	import Page from './Page.svelte';
	import Toggle from './Toggle.svelte';

	let message = $state('');
	let loading = $state.raw<Backup | null>(null);
	// The backup on offer, kept apart: the sheet clears `loading` as it closes, before Yes runs.
	let offered: Backup | null = null;
	let wiping = $state(false);
	let perf = $state(perfOverlay());
	let file: HTMLInputElement;
	const set = (patch: Partial<SettingsData>) => app.update((d) => ({ ...d, settings: { ...d.settings, ...patch } }));

	const saveBackup = async () => {
		const drawings: Record<string, Stroke[]> = {};
		for (const id of drawingIds(app.saved.places)) drawings[id] = await getDrawing(id);
		const blob = new Blob([JSON.stringify(makeBackup(app.saved, drawings))], { type: 'application/json' });
		download(blob, `todays-specials-backup-${new Date().toISOString().slice(0, 10)}.json`);
		message = 'Backup saved. Keep the file somewhere safe.';
	};

	const pickBackup = async (picked: File | undefined) => {
		if (!picked) return;
		try {
			offered = readBackup(await picked.text());
			loading = offered;
			message = '';
		} catch (err) {
			message = (err as Error).message;
		}
	};

	const load = () => {
		const backup = offered;
		if (!backup) return;
		void replaceDrawings(backup.drawings).then(() => {
			app.setStore(() => backup.save);
			message = 'Backup loaded.';
		});
	};

	const wipe = () => {
		void replaceDrawings({});
		app.setStore(() => freshStore());
		message = 'Everything is erased.';
	};
</script>

<Page title="Settings">
	<Toggle label="My own deck" hint="Flip real cards, then tap the one you got." on={app.data.settings.ownDeck} onChange={(ownDeck) => set({ ownDeck })} />
	<Toggle label="Calm motion" hint="Stops the floating and flipping." on={app.data.settings.calm} onChange={(calm) => set({ calm })} />
	<Toggle
		label="Performance overlay"
		hint="Fps, timers and CSS loops in the corner. Tap the meter or the version line to hide. For every game in the arcade."
		on={perf}
		onChange={(on) => {
			perf = on;
			setPerfOverlay(on);
		}}
	/>

	<h2>Backup</h2>
	<p>Your restaurants, with their crews, Menus and chalkboards, live on this device only. A backup file keeps them safe.</p>
	<div class="row">
		<button type="button" class="btn" onclick={() => void saveBackup()}>Save a backup file</button>
		<button type="button" class="btn" onclick={() => file?.click()}>Load a backup file</button>
	</div>
	<input
		bind:this={file}
		type="file"
		accept="application/json,.json"
		hidden
		onchange={(e) => {
			void pickBackup(e.currentTarget.files?.[0]);
			e.currentTarget.value = '';
		}}
	/>
	<p role="status">{message}</p>

	<h2>Start over</h2>
	<button type="button" class="btn danger" onclick={() => (wiping = true)}>Erase everything</button>

	{#if loading}
		{@const backup = loading}
		<Confirm
			title="Load this backup?"
			text={`It replaces everything on this device with the file's ${backup.save.places.length === 1 ? 'restaurant' : 'restaurants'}: ${backup.save.places.map((p) => p.restaurant.name || 'one with no name').join(', ')}.`}
			yes="Replace everything"
			onClose={() => (loading = null)}
			onYes={load}
		/>
	{/if}
	{#if wiping}
		<Confirm title="Erase everything?" text="Every restaurant, with its crew, Menu, drawings and chalkboard, will be gone for good." yes="Erase everything" onClose={() => (wiping = false)} onYes={wipe} />
	{/if}
</Page>
