<script lang="ts">
	import { batterySaver, perfOverlay, setBatterySaver, setPerfOverlay } from '@arcade/app-life';
	import type { Settings } from '../app/save.ts';
	import Sheet from './Sheet.svelte';
	import Toggle from './Toggle.svelte';

	let { settings, onChange, onClose, onWipe }: { settings: Settings; onChange: (settings: Settings) => void; onClose: () => void; onWipe: () => void } = $props();
	let asksToWipe = $state(false);
	let savesBattery = $state(batterySaver());
	const set = <Key extends keyof Settings>(key: Key, value: Settings[Key]) => onChange({ ...settings, [key]: value });

	function changeBattery(on: boolean) {
		savesBattery = on;
		setBatterySaver(on);
	}
</script>

<Sheet title="Settings" {onClose}>
	<div class="settings">
		<label class="setting">
			<span>Music</span>
			<input type="range" min={0} max={1} step={0.05} value={settings.music} oninput={(event) => set('music', Number(event.currentTarget.value))} />
		</label>
		<label class="setting">
			<span>Sounds</span>
			<input type="range" min={0} max={1} step={0.05} value={settings.sound} oninput={(event) => set('sound', Number(event.currentTarget.value))} />
		</label>
		<Toggle label="Vibration" on={settings.vibration} onChange={(on) => set('vibration', on)} />
		<label class="setting">
			<span>Picture<small>Auto gets softer when the game runs slow</small></span>
			<select value={settings.quality} onchange={(event) => set('quality', event.currentTarget.value as Settings['quality'])}>
				<option value="auto">Auto</option>
				<option value="high">Sharp</option>
				<option value="light">Light</option>
			</select>
		</label>
		<label class="setting">
			<span>Motion<small>Calm has no camera shake and a still menu</small></span>
			<select value={settings.motion} onchange={(event) => set('motion', event.currentTarget.value as Settings['motion'])}>
				<option value="auto">Follow device</option>
				<option value="full">Full</option>
				<option value="calm">Calm</option>
			</select>
		</label>
		<!-- Saved by app-life, not in this game's save: one setting for every game. -->
		<Toggle label="Battery saver" hint="A still menu. For every game in the arcade." on={savesBattery} onChange={changeBattery} />
		<Toggle label="Performance overlay" hint="Frames a second in the corner. For every game in the arcade." on={perfOverlay()} onChange={setPerfOverlay} />
	</div>
	{#if asksToWipe}
		<p>Delete all scores, shards and gear? This can't be undone.</p>
		<div class="button-row">
			<button type="button" class="button" onclick={() => (asksToWipe = false)}>Keep it</button>
			<button type="button" class="button button--danger" onclick={onWipe}>Delete</button>
		</div>
	{:else}
		<button type="button" class="button button--quiet" onclick={() => (asksToWipe = true)}>Reset all progress</button>
	{/if}
</Sheet>
