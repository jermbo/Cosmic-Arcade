<script lang="ts">
	import { perfOverlay, setBatterySaver, setPerfOverlay } from '@arcade/app-life';
	import { FREE_THEMES, themeById } from '@arcade/cozy-kit/themes.js';
	import { ambient } from '../app/ambient.svelte.ts';
	import type { Settings } from '../app/save.ts';
	import Icon from './Icon.svelte';
	import Sheet from './Sheet.svelte';
	import Toggle from './Toggle.svelte';

	let { settings, onChange, onClose, onWipe }: { settings: Settings; onChange: (settings: Settings) => void; onClose: () => void; onWipe: () => void } = $props();
	let asksToWipe = $state(false);
	let showsPerf = $state(perfOverlay());
	const set = <Key extends keyof Settings>(key: Key, value: Settings[Key]) => onChange({ ...settings, [key]: value });
</script>

<Sheet label="Settings" {onClose}>
	<header class="sheet-head">
		<h2>Settings</h2>
		<button type="button" class="icon-btn" onclick={onClose} aria-label="Close"><Icon name="close" /></button>
	</header>
	<label class="setting">
		<span>Sounds</span>
		<input type="range" min={0} max={1} step={0.05} value={settings.sound} oninput={(event) => set('sound', Number(event.currentTarget.value))} />
	</label>
	<label class="setting">
		<span>Music</span>
		<input type="range" min={0} max={1} step={0.05} value={settings.music} oninput={(event) => set('music', Number(event.currentTarget.value))} />
	</label>
	<div class="setting">
		<span>Theme</span>
		<span class="seg" role="group" aria-label="Theme">
			{#each FREE_THEMES as theme (theme)}
				<button type="button" aria-pressed={settings.theme === theme} onclick={() => set('theme', theme)}>{themeById(theme).name}</button>
			{/each}
		</span>
	</div>
	<div class="setting">
		<span>Style<small>Soft clay or bold ink</small></span>
		<span class="seg" role="group" aria-label="Style">
			<button type="button" aria-pressed={settings.style === 'soft'} onclick={() => set('style', 'soft')}>Soft</button>
			<button type="button" aria-pressed={settings.style === 'bold'} onclick={() => set('style', 'bold')}>Bold</button>
		</span>
	</div>
	<Toggle label="Hints" hint="A move wiggles when you wait a while" on={settings.hints} onChange={(on) => set('hints', on)} />
	<Toggle label="Vibration" on={settings.haptics} onChange={(on) => set('haptics', on)} />
	<label class="setting">
		<span>Motion</span>
		<select value={settings.motion} onchange={(event) => set('motion', event.currentTarget.value as Settings['motion'])}>
			<option value="auto">Follow device</option>
			<option value="full">Full</option>
			<option value="reduced">Calm</option>
		</select>
	</label>
	<!-- Saved by app-life, not in this game's save: one setting for every game. -->
	<Toggle label="Battery saver" hint="A still title. For every game in the arcade." on={ambient.saver} onChange={setBatterySaver} />
	<Toggle label="Performance overlay" hint="Fps, timers and CSS loops in the corner. For every game in the arcade." on={showsPerf} onChange={setPerfOverlay} />
	{#if asksToWipe}
		<div class="danger">
			<p>Delete all scores, coins and saved games? This can't be undone.</p>
			<div class="row">
				<button type="button" class="btn" onclick={() => (asksToWipe = false)}>Keep it</button>
				<button type="button" class="btn bad" onclick={onWipe}>Delete</button>
			</div>
		</div>
	{:else}
		<button type="button" class="btn ghost small-text" onclick={() => (asksToWipe = true)}>Reset all progress</button>
	{/if}
</Sheet>
