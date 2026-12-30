<script lang="ts">
	import { batterySaver, bindVersionDoor, onBatterySaver, perfOverlay, setBatterySaver, setPerfOverlay } from '@arcade/app-life';
	import { version } from '../../../package.json';
	import { DATA_READ_ON } from '../../core/data.ts';
	import { readSave } from '../../core/save.ts';
	import type { Save, Sound, Theme } from '../../core/save.ts';
	import { keepStorage, store } from '../../state/save.svelte.ts';
	import { setInstrument } from '../../sound/player.ts';
	import { cue } from '../../sound/cues.ts';
	import Choice from '../parts/Choice.svelte';
	import PageHead from '../parts/PageHead.svelte';
	import { downloadJson, exportName } from '../save-file.ts';

	let waiting = $state<Save | null>(null);
	let message = $state('');
	let isSaving = $state(batterySaver());
	let hasPerf = $state(perfOverlay());
	let versionLine = $state<HTMLElement | null>(null);
	const isKept = navigator.storage?.persisted?.() ?? Promise.resolve(false);

	$effect(() => onBatterySaver((isOn) => (isSaving = isOn)));
	$effect(() => (versionLine ? bindVersionDoor(versionLine, version) : undefined));

	/** The new instrument plays a few notes, so you hear what you pick. */
	function pickSound(sound: Sound) {
		store.setSound(sound);
		setInstrument(sound === 'off' ? null : sound);
		cue.sample();
	}

	async function choose(event: Event & { currentTarget: HTMLInputElement }) {
		const input = event.currentTarget;
		const file = input.files?.[0];
		if (!file) return;
		const read = readSave(await file.text());
		waiting = read.ok ? read.save : null;
		message = read.ok ? '' : read.problem;
		// So the same file can be picked again.
		input.value = '';
	}

	function finish(how: 'add' | 'replace') {
		if (!waiting) return;
		const count = waiting.farms.length;
		if (how === 'add') store.addFrom(waiting);
		else store.replaceWith(waiting);
		waiting = null;
		message = `Done. ${count} ${count === 1 ? 'farm' : 'farms'} imported.`;
	}

	async function askToKeep() {
		message = (await keepStorage()) ? 'The browser keeps your save now.' : 'The browser said no. Add the app to your home screen, or export a backup now and then.';
	}

	function flipPerf() {
		hasPerf = !hasPerf;
		setPerfOverlay(hasPerf);
	}
</script>

<div class="stack settings">
	<PageHead title="Settings" />

	<Choice
		legend="Look"
		bind:value={() => store.theme, (theme: Theme) => store.setTheme(theme)}
		options={[
			{ value: 'system', label: 'Same as my phone' },
			{ value: 'light', label: 'Light' },
			{ value: 'dark', label: 'Dark' },
		]}
	/>

	<div data-sound="none">
		<Choice
			legend="Sound"
			bind:value={() => store.sound, pickSound}
			options={[
				{ value: 'keys', label: 'Soft keys', note: 'A calm electric piano' },
				{ value: 'kalimba', label: 'Kalimba', note: 'A small thumb piano' },
				{ value: 'wood', label: 'Wood', note: 'A short marimba' },
				{ value: 'off', label: 'Off' },
			]}
		/>
	</div>

	<section class="panel panel--padded settings__part">
		<h2>Backup</h2>
		<p>Your farms are only on this device. Export a file to keep them safe, or to move them to another phone.</p>
		<div class="wrap">
			<button class="button button--main" type="button" onclick={() => downloadJson(exportName(), store.exportText())}>Export</button>
			<label class="button button--plain settings__import">Import<input class="visually-hidden" type="file" accept="application/json,.json" onchange={choose} /></label>
		</div>
		{#if waiting}
			<div class="settings__waiting">
				<p><strong>This file has {waiting.farms.length} {waiting.farms.length === 1 ? 'farm' : 'farms'}:</strong> {waiting.farms.map((farm) => farm.name).join(', ')}</p>
				<p class="soft small">Add keeps your farms. If a farm is in both, you get the one from the file. Replace removes your farms first.</p>
				<div class="wrap">
					<button class="button button--main" type="button" onclick={() => finish('add')}>Add</button>
					<button class="button button--plain" type="button" onclick={() => finish('replace')}>Replace</button>
					<button class="button button--plain" type="button" onclick={() => (waiting = null)}>Cancel</button>
				</div>
			</div>
		{/if}
		<p role="status">{message}</p>
		{#await isKept then kept}
			{#if kept}
				<p class="soft small">The browser keeps your save, also when space is low.</p>
			{:else}
				<p class="soft small">The browser may clear your save when space is low.</p>
				<button class="button button--plain settings__keep" type="button" onclick={askToKeep}>Ask it not to</button>
			{/if}
		{/await}
	</section>

	<section class="panel panel--padded settings__part">
		<h2>About</h2>
		<p>A fan-made helper. Stardew Valley is made by ConcernedApe, who has nothing to do with this app.</p>
		<p>The game data comes from the <a href="https://stardewvalleywiki.com" target="_blank" rel="noreferrer">Stardew Valley Wiki</a>, read on {DATA_READ_ON}. Its text is shared under <a href="https://creativecommons.org/licenses/by-nc-sa/3.0/" target="_blank" rel="noreferrer">CC BY-NC-SA 3.0</a>, and so is the data here.</p>
		<div class="wrap">
			<button class="chip" type="button" aria-pressed={isSaving} onclick={() => setBatterySaver(!isSaving)}>Battery saver</button>
			<button class="chip" type="button" aria-pressed={hasPerf} onclick={flipPerf}>Performance overlay</button>
		</div>
		<p class="soft small">Battery saver leaves out the petals, leaves and snow. Both buttons work for every game in the arcade.</p>
		<p class="soft small" bind:this={versionLine} role="status"></p>
	</section>
</div>

<style>
	.settings {
		max-width: 44rem;
		margin-inline: auto;
	}

	.settings__part {
		display: grid;
		gap: 0.7rem;
	}

	.settings__import {
		position: relative;
		cursor: pointer;
	}

	.settings__import:has(:focus-visible) {
		outline: var(--pixel) solid var(--focus);
		outline-offset: var(--pixel);
	}

	.settings__waiting {
		display: grid;
		gap: 0.6rem;
		padding-top: 0.7rem;
		border-top: 2px solid var(--line);
	}

	.settings__keep {
		justify-self: start;
	}
</style>
