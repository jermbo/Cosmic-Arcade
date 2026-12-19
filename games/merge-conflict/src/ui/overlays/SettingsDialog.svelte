<script lang="ts">
	import { TEXT } from '#config/words/screens.ts';
	import { sounds } from '../../audio/sounds.ts';
	import { pwa } from '../../pwa/pwa.svelte.ts';
	import { session } from '../../state/session.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import Icon from '../art/Icon.svelte';
	import Dialog from './Dialog.svelte';

	let confirming = $state(false);

	const current = $derived(settings.current);
	const inGame = $derived(session.screen === 'game');

	const SLIDERS = [
		{ key: 'volume', label: TEXT.settings.volume },
		{ key: 'effects', label: TEXT.settings.effects },
		{ key: 'music', label: TEXT.settings.music },
	] as const;
</script>

{#snippet check(label: string, key: 'muted' | 'scanlines' | 'calm')}
	<label class="check">
		<input type="checkbox" checked={current[key]} onchange={(event) => settings.change({ [key]: event.currentTarget.checked })} />
		<span>{label}</span>
	</label>
{/snippet}

<Dialog title={TEXT.settings.heading}>
	<h3 class="section-title">{TEXT.settings.sound}</h3>
	{#each SLIDERS as slider (slider.key)}
		<label class="slider">
			<span>{slider.label}</span>
			<input
				type="range"
				min="0"
				max="1"
				step="0.05"
				value={current[slider.key]}
				oninput={(event) => settings.change({ [slider.key]: Number(event.currentTarget.value) })}
				onchange={() => sounds.buy()}
			/>
			<span class="number">{Math.round(current[slider.key] * 100)}</span>
		</label>
	{/each}
	{@render check(TEXT.settings.mute, 'muted')}

	<h3 class="section-title">{TEXT.settings.screen}</h3>
	{@render check(TEXT.settings.scanlines, 'scanlines')}
	{@render check(TEXT.settings.calm, 'calm')}
	<label class="check">
		<input type="checkbox" checked={settings.batterySaver} onchange={(event) => settings.changeBatterySaver(event.currentTarget.checked)} />
		<span>
			{TEXT.settings.batterySaver}
			<small class="check__note">{TEXT.settings.batterySaverNote}</small>
		</span>
	</label>
	<label class="check">
		<input type="checkbox" checked={settings.perfOverlay} onchange={(event) => settings.changePerfOverlay(event.currentTarget.checked)} />
		<span>
			{TEXT.settings.perfOverlay}
			<small class="check__note">{TEXT.settings.perfOverlayNote}</small>
		</span>
	</label>

	<h3 class="section-title">{TEXT.settings.game}</h3>
	<button type="button" class="button" onclick={() => (session.dialog = 'records')}><Icon name="trophy" />{TEXT.title.records}</button>
	{#if inGame}
		<button type="button" class="button" onclick={() => session.replayTutorial()}>{TEXT.settings.tutorial}</button>
		<button type="button" class="button" onclick={() => session.quitToTitle()}>{TEXT.settings.title}</button>
	{/if}
	{#if pwa.canInstall}
		<button type="button" class="button" onclick={() => pwa.install()}><Icon name="download" />{TEXT.title.install}</button>
	{/if}

	<details class="keys">
		<summary>{TEXT.settings.keys}</summary>
		<dl>
			{#each TEXT.settings.keyList as [key, action] (key)}
				<dt><kbd>{key}</kbd></dt>
				<dd>{action}</dd>
			{/each}
		</dl>
	</details>

	{#if confirming}
		<p class="warn" role="alert">{TEXT.settings.resetConfirm}</p>
		<div class="pair">
			<button type="button" class="button" onclick={() => (confirming = false)}>{TEXT.settings.resetNo}</button>
			<button type="button" class="button warn" onclick={() => session.deleteAll()}>{TEXT.settings.resetYes}</button>
		</div>
	{:else}
		<button type="button" class="button button--quiet warn" onclick={() => (confirming = true)}>{TEXT.settings.reset}</button>
	{/if}

	<button type="button" class="button button--primary" onclick={() => session.back()}>{TEXT.settings.close}</button>
</Dialog>

<style>
	.slider {
		display: grid;
		grid-template-columns: 7.5em 1fr 2.4em;
		align-items: center;
		gap: var(--space-3);
		min-height: var(--tap-size);
		font-size: var(--text-body);
	}

	.slider input {
		width: 100%;
		height: var(--tap-size);
		accent-color: var(--money);
	}

	.slider .number {
		text-align: end;
	}

	.check {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		min-height: var(--tap-size);
		font-size: var(--text-body);
		cursor: pointer;
	}

	.check input {
		width: 24px;
		height: 24px;
		margin: 0;
		accent-color: var(--money);
	}

	.check__note {
		display: block;
		color: var(--muted);
		font-size: var(--text-small);
	}

	.keys summary {
		display: list-item;
		min-height: var(--tap-size);
		align-content: center;
		cursor: pointer;
	}

	.keys dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: var(--space-1) var(--space-3);
		margin: 0;
		font-size: var(--text-body);
	}

	kbd {
		padding: 1px var(--space-2);
		border: var(--line-w) solid var(--line);
		border-radius: var(--radius-small);
		font-family: 'DM Mono', monospace;
		font-size: var(--text-small);
	}

	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-3);
	}

	.warn {
		color: var(--warn);
		font-weight: 700;
	}
</style>
