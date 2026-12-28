<script lang="ts">
	import { bindVersionDoor, perfOverlay, setPerfOverlay } from '@arcade/app-life';
	import { version } from '../../../package.json';
	import { FITTINGS, NOT_CONFIRMED } from '../../config/blocks.ts';
	import type { NumberKey } from '../../config/blocks.ts';
	import { LEAST } from '../../engine/save.ts';
	import type { Theme } from '../../engine/save.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import Icon from '../parts/Icon.svelte';
	import Segments from '../parts/Segments.svelte';

	const NUMBERS: { key: NumberKey; name: string; help: string }[] = [
		{ key: 'mass', name: 'Mass', help: 'What a block weighs' },
		{ key: 'sideSupport', name: 'Side support', help: 'How much mass it holds at its side' },
		{ key: 'addCost', name: 'Added cost', help: 'What you add to the material before it' },
		{ key: 'hitPoints', name: 'Hit points', help: 'For the horde damage' },
		{ key: 'breakCost', name: 'Cost to break', help: 'For the zombie routes. One step costs 1' },
	];
	const RULES = [
		{ key: 'fittingBreakCost', name: 'Cost to break a door or other fitting', least: 1, most: 1000 },
		{ key: 'jumpGap', name: 'Gap that a zombie can jump', least: 0, most: 4 },
		{ key: 'rageFall', name: 'Fall that makes a zombie hit what is near it', least: 1, most: 40 },
		{ key: 'meleeReach', name: 'Reach of a club or spear, in blocks', least: 1, most: 10 },
		{ key: 'hordeEvery', name: 'Days from one horde to the next', least: 1, most: 100 },
	] as const;
	const THEMES: { value: Theme; label: string }[] = [
		{ value: 'system', label: 'Same as my device' },
		{ value: 'light', label: 'Light' },
		{ value: 'dark', label: 'Dark' },
	];

	let hasPerf = $state(perfOverlay());
	let versionLine = $state<HTMLElement | null>(null);
	$effect(() => (versionLine ? bindVersionDoor(versionLine, version) : undefined));

	/** Uses a number only when it makes sense. Else the field goes back to the old one. */
	function read(event: Event & { currentTarget: HTMLInputElement }, least: number, most: number, old: number, set: (value: number) => void) {
		const value = Number(event.currentTarget.value);
		if (event.currentTarget.value !== '' && value >= least && value <= most) set(value);
		else event.currentTarget.value = String(old);
	}
</script>

<div class="settings">
	<section class="stack">
		<h3>Look</h3>
		<Segments label="Look" value={settings.theme} options={THEMES} choose={settings.setTheme} />
		<p class="mute">A test is always horde night, and Construction is always a blueprint.</p>
	</section>

	<section class="stack">
		<h3>Block numbers</h3>
		<p>Change these when your version of the game has other values. A <strong class="is-warn">?</strong> means nobody has confirmed the number.</p>
		{#each NUMBERS as { key, name, help } (key)}
			<fieldset>
				<legend>{name} <span class="mute">{help}</span></legend>
				<div class="settings__grid">
					{#each settings.data.materials as material, position (material.name)}
						<label>
							<span>{material.name}{#if NOT_CONFIRMED[key].includes(position)} <strong class="is-warn" title="Not confirmed">?</strong>{/if}</span>
							<input class="field field--number" type="number" inputmode="numeric" value={material[key]} onchange={(event) => read(event, LEAST[key], 1_000_000, material[key], (value) => settings.setNumber(position, key, value))} />
						</label>
					{/each}
				</div>
			</fieldset>
		{/each}
		<fieldset>
			<legend>Zombies and hordes <strong class="is-warn" title="Not confirmed">?</strong></legend>
			{#each RULES as { key, name, least, most } (key)}
				<label class="settings__line"><span>{name}</span><input class="field field--number" type="number" inputmode="numeric" value={settings.data[key]} onchange={(event) => read(event, least, most, settings.data[key], (value) => settings.setRule(key, key === 'jumpGap' || key === 'hordeEvery' ? Math.round(value) : value))} /></label>
			{/each}
		</fieldset>
		<fieldset>
			<legend>Range of traps <span class="mute">In blocks. With a number, Build can show a circle</span></legend>
			{#each FITTINGS.filter((fitting) => fitting.hasRange) as fitting (fitting.id)}
				<label class="settings__line"><span>{fitting.name}</span><input class="field field--number" type="number" inputmode="numeric" placeholder="?" value={settings.data.ranges[fitting.id] || ''} onchange={(event) => settings.setRange(fitting.id, Math.max(0, Math.min(60, Number(event.currentTarget.value) || 0)))} /></label>
			{/each}
		</fieldset>
		<div><button class="btn" onclick={settings.resetData}>Reset all numbers</button></div>
	</section>

	<section class="stack">
		<h3>How the check works</h3>
		<p>A block with solid blocks under it, all the way to the ground, always holds. Every other block passes its mass sideways to one of those. Where two blocks touch, the weaker one sets the limit.</p>
		<p>The planner shares the load in the best way it can, and the game can be stricter. Every shape counts as a full block, and earth next to a block holds it. Uneven ground is not checked.</p>
		<h3>How the routes work</h3>
		<p>When the open way gets longer than the way through a wall, they break the wall. “Steps to spare” is how far you are from that.</p>
		<p>A zombie takes the cheapest way. A step costs 1, and a block in the way costs more when it is stronger. They go up 1 block, climb ladders, jump small gaps and fall down. Spiders, cops and other special zombies are not in it.</p>
	</section>

	<section class="stack">
		<button class="btn" aria-pressed={hasPerf} onclick={() => { hasPerf = !hasPerf; setPerfOverlay(hasPerf); }}>Performance overlay</button>
		<a class="btn" href="../"><Icon name="arcade" />Back to the arcade</a>
		<p class="mute">Fan-made. 7 Days to Die is made by The Fun Pimps, who have nothing to do with this app. Your bases are saved in this browser only.</p>
		<p class="mute" bind:this={versionLine} role="status"></p>
	</section>
</div>

<style>
	.settings {
		display: grid;
		gap: 1.8rem;
	}

	fieldset {
		display: grid;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		padding: 0 0 0.35rem;
		font: 600 1.1rem/1.2 var(--head);
	}

	legend .mute {
		font: 400 0.9375rem/1.2 var(--body);
	}

	.settings__grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(6.8rem, 1fr));
		gap: 0.5rem;
	}

	.settings__grid label {
		display: grid;
		gap: 0.2rem;
		font-size: 0.9375rem;
	}

	.settings__line {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 6rem;
		gap: 0.8rem;
		align-items: center;
	}
</style>
