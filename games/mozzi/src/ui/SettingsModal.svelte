<script lang="ts">
	import { batterySaver, perfOverlay, setBatterySaver, setPerfOverlay } from '@arcade/app-life';
	import type { Settings } from '../app/save.ts';
	import { autofocus } from './focus.ts';
	import Icon from './Icon.svelte';

	interface Props {
		settings: Settings;
		onChange: (s: Settings) => void;
		onClose: () => void;
		onTutorial: () => void;
		onShop: () => void;
		onWipe: () => void;
	}

	let { settings, onChange, onClose, onTutorial, onShop, onWipe }: Props = $props();

	let wipe = $state(false);
	// Battery saver is saved by app-life, not in Mozzi's save: one setting for every game.
	let saver = $state(batterySaver());
	const setSaver = (on: boolean) => {
		saver = on;
		setBatterySaver(on);
	};
	let perf = $state(perfOverlay());
	const setPerf = (on: boolean) => {
		perf = on;
		setPerfOverlay(on);
	};
	const set = <K extends keyof Settings>(k: K, v: Settings[K]) => onChange({ ...settings, [k]: v });
	type ToggleKey = 'showTimer' | 'showClashes' | 'helpers' | 'haptics' | 'colorShapes' | 'bigText';
</script>

{#snippet toggle(k: ToggleKey, label: string, note: string)}<label class="toggle"><input type="checkbox" checked={settings[k]} onchange={(e) => set(k, e.currentTarget.checked)} /><span class="switch" aria-hidden="true"></span><span>{label}<small>{note}</small></span></label>{/snippet}

<div class="overlay" data-layer>
	<div class="card modal settings" role="dialog" aria-label="Settings">
		<header><h2>Settings</h2><button class="puff tool" onclick={onClose} aria-label="Close settings" use:autofocus><Icon name="close" /></button></header>
		<h3>Sound</h3>
		<label class="slider"><span>Effects</span><input type="range" min="0" max="1" step="0.05" value={settings.sound} oninput={(e) => set('sound', Number(e.currentTarget.value))} /></label>
		<label class="slider"><span>Music</span><input type="range" min="0" max="1" step="0.05" value={settings.music} oninput={(e) => set('music', Number(e.currentTarget.value))} /></label>
		<h3>Play</h3>
		{@render toggle('showTimer', 'Show the clock', 'It still counts for records.')}
		{@render toggle('showClashes', 'Show rule clashes', 'Tiles that break a rule get a red ring.')}
		{@render toggle('helpers', 'Helpers', 'Light up the row, column and matches of the picked tile.')}
		{@render toggle('haptics', 'Vibration', 'Small taps on phones that support it.')}
		<h3>Seeing and motion</h3>
		<div class="seg" role="radiogroup" aria-label="Style"><span>Style</span>{#each ['soft', 'bold'] as const as st (st)}<button role="radio" aria-checked={settings.style === st} class={settings.style === st ? 'on' : ''} onclick={() => set('style', st)}>{st === 'soft' ? 'Soft' : 'Bold'}</button>{/each}</div>
		<div class="seg" role="radiogroup" aria-label="Motion"><span>Motion</span>{#each ['auto', 'reduced', 'full'] as const as m (m)}<button role="radio" aria-checked={settings.motion === m} class={settings.motion === m ? 'on' : ''} onclick={() => set('motion', m)}>{m === 'auto' ? 'Device' : m === 'reduced' ? 'Less' : 'Full'}</button>{/each}</div>
		{@render toggle('colorShapes', 'Color shapes', 'A symbol on each color: ● ruby, ▲ cobalt, ■ amber, ◆ jade.')}
		{@render toggle('bigText', 'Big numbers', 'Larger numbers and notes on the tiles.')}
		<label class="toggle"><input type="checkbox" checked={saver} onchange={(e) => setSaver(e.currentTarget.checked)} /><span class="switch" aria-hidden="true"></span><span>Battery saver<small>Mozzi holds still and the glows rest. For every game in the arcade.</small></span></label>
		<label class="toggle"><input type="checkbox" checked={perf} onchange={(e) => setPerf(e.currentTarget.checked)} /><span class="switch" aria-hidden="true"></span><span>Performance overlay<small>Fps, timers and CSS loops in the corner. Tap the meter or the version line to hide. For every game in the arcade.</small></span></label>
		<button class="btn" onclick={onShop}><Icon name="shop" /> Themes, tiles and sounds</button>
		<div class="row"><button class="btn" onclick={onTutorial}>Replay tutorial</button>{#if wipe}<button class="btn btn-danger" onclick={onWipe}>Really erase all</button>{:else}<button class="btn" onclick={() => (wipe = true)}>Erase progress</button>{/if}</div>
		<p class="muted small">Progress and coins live only in this browser.</p>
	</div>
</div>
