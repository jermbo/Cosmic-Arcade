<script lang="ts">
	import { batterySaver, onBatterySaver, perfOverlay, setBatterySaver, setPerfOverlay } from '@arcade/app-life';
	import { onMount } from 'svelte';
	import type { Settings } from '../app/save.ts';
	import Icon from './Icon.svelte';
	import Toggle from './Toggle.svelte';

	interface SettingsProps {
		settings: Settings;
		onChange: (s: Settings) => void;
		onClose: () => void;
		onShop: () => void;
		onTutorial: () => void;
		onWipe: () => void;
	}

	let { settings: s, onChange, onClose, onShop, onTutorial, onWipe }: SettingsProps = $props();

	let wipeAsk = $state(false);
	// Battery saver is one setting for the whole arcade, kept by app-life (not in Hueway's save).
	let saver = $state(batterySaver());
	let perf = $state(perfOverlay());
	onMount(() => onBatterySaver((on) => (saver = on)));
	const set = <K extends keyof Settings>(k: K, v: Settings[K]) => onChange({ ...s, [k]: v });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="sheet-back" data-layer="true" onclick={onClose}>
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions, a11y_interactive_supports_focus -->
	<div class="sheet settings" role="dialog" aria-modal="true" aria-label="Settings" onclick={(e) => e.stopPropagation()}>
		<header class="sheet-head">
			<h2>Settings</h2>
			<button type="button" class="icon-btn" onclick={onClose} aria-label="Close">
				<Icon name="close" />
			</button>
		</header>
		<label class="setting">
			<span>Sounds</span>
			<input type="range" min={0} max={1} step={0.05} value={s.sound} oninput={(e) => set('sound', Number(e.currentTarget.value))} />
		</label>
		<label class="setting">
			<span>Music</span>
			<input type="range" min={0} max={1} step={0.05} value={s.music} oninput={(e) => set('music', Number(e.currentTarget.value))} />
		</label>
		<div class="setting">
			<span>Style<small>Soft clay or bold ink</small></span>
			<span class="seg" role="group" aria-label="Style">
				{#each ['soft', 'bold'] as const as st (st)}
					<button type="button" aria-pressed={s.style === st} onclick={() => set('style', st)}>
						{st === 'soft' ? 'Soft' : 'Bold'}
					</button>
				{/each}
			</span>
		</div>
		<Toggle label="Timer" on={s.showTimer} onChange={(v) => set('showTimer', v)} />
		<Toggle label="Dot marks" hint="A symbol on each dot" on={s.dotMarks} onChange={(v) => set('dotMarks', v)} />
		<Toggle label="Tint squares" hint="Color the squares a line fills" on={s.fillTint} onChange={(v) => set('fillTint', v)} />
		<Toggle label="Vibration" on={s.haptics} onChange={(v) => set('haptics', v)} />
		<label class="setting">
			<span>Motion</span>
			<select value={s.motion} onchange={(e) => set('motion', e.currentTarget.value as Settings['motion'])}>
				<option value="auto">Follow device</option>
				<option value="full">Full</option>
				<option value="reduced">Calm</option>
			</select>
		</label>
		<Toggle label="Battery saver" hint="No blinks or bobs on a still board. For every game in the arcade." on={saver} onChange={setBatterySaver} />
		<Toggle label="Performance overlay" hint="Fps, timers and CSS loops in the corner. Tap the meter or the version line to hide. For every game in the arcade." on={perf} onChange={setPerfOverlay} />
		<div class="row wrap">
			<button type="button" class="btn" onclick={onShop}>
				<Icon name="shop" size={18} /> Shop
			</button>
			<button type="button" class="btn" onclick={onTutorial}>Show tips again</button>
		</div>
		{#if wipeAsk}
			<div class="danger">
				<p>Delete all progress, coins and shop items? This can't be undone.</p>
				<div class="row">
					<button type="button" class="btn" onclick={() => (wipeAsk = false)}>Keep it</button>
					<button type="button" class="btn bad" onclick={onWipe}>Delete</button>
				</div>
			</div>
		{:else}
			<button type="button" class="btn ghost small-text" onclick={() => (wipeAsk = true)}>Reset all progress</button>
		{/if}
	</div>
</div>
