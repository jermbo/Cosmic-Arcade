<script lang="ts">
	// What the zombies do: the route, what they break, where they fall, and "what if".
	import { spotOf } from '../../engine/grid.ts';
	import { SIDE_NAMES } from '../../engine/routes.ts';
	import type { Route, Side } from '../../engine/routes.ts';
	import { isBlock, materialOf } from '../../engine/cell.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import { zombies } from '../../state/zombies.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import { spareText, trapsText } from '../route-lines.ts';
	import { count, numberText } from '../words.ts';

	const report = $derived(zombies.report);
	const main = $derived(report?.routes[0] ?? null);
	const longest = $derived(report?.falls[0] ?? null);

	const shortcut = $derived(report?.shortcut ?? null);
	const traps = $derived(main ? trapsText(store.open.grid, main.cells, settings.data) : '');

	function showWall() {
		zombies.showsShortcut = !zombies.showsShortcut;
		if (shortcut) workspace.layer = spotOf(store.open.grid.size, shortcut.breaks[0]).z;
		if (router.sheet) router.closeSheet();
	}

	const breaksText = (route: Route): string => {
		if (!route.breaks.length) return 'breaks nothing';
		const names = route.breaks.map((index) => {
			const cell = store.open.grid.cells[index];
			return isBlock(cell) ? settings.data.materials[materialOf(cell, workspace.stage)].name.toLowerCase() : 'a door or other fitting';
		});
		return `breaks ${count(route.breaks.length, 'block')} (${[...new Set(names)].join(', ')})`;
	};

	const warnings = $derived.by(() => {
		if (!report || !main) return [];
		const found: string[] = [];
		if (!main.arrives) found.push('Zombies cannot get to you. They hit what is near them instead, and that can be what holds you up.');
		else if (main.breaks.length) found.push('There is no open way to you, so zombies break into the base.');
		const [other] = report.others;
		if (other && other.cost < main.cost * 1.2) found.push('A second route costs almost the same. A small change can send them there.');
		if (longest && longest.drop >= settings.data.rageFall && longest.nearBlock >= 0) found.push(`They fall ${longest.drop} blocks and land next to a part of the base. After a fall that long, they can hit what is near them.`);
		if (longest && report.wayBack && !report.wayBack.arrives) found.push('From where they fall, there is no way back to you.');
		return found;
	});

	const change = $derived.by(() => {
		const before = main;
		const after = zombies.changedReport?.routes[0];
		if (!zombies.changes.size || !before || !after) return null;
		const difference = after.cells.length - before.cells.length;
		if (!after.arrives) return 'With your change, zombies cannot get to you.';
		if (!before.arrives) return 'With your change, zombies can get to you.';
		return `With your change, the route has ${count(after.cells.length - 1, 'step')}${difference ? `, ${numberText(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'}` : ', the same as before'}. It ${breaksText(after)}.`;
	});
</script>

<section class="stack">
	{#if store.stand === null}
		<p class="routes__lead">Where do you stand on horde night?</p>
		<p>Choose a spot first. The zombies walk to it.</p>
	{:else if main}
		<div aria-live="polite">
			<p class="routes__lead">{main.arrives ? `They come from the ${SIDE_NAMES[main.side].toLowerCase()}` : 'They cannot get to you'}</p>
			<p>{main.arrives ? `${numberText(main.cells.length - 1)} steps. The route ${breaksText(main)}.` : 'The route ends at the closest place they reach.'}</p>
		</div>
		{#if shortcut}
			<div class="routes__change">
				<p class="routes__spare">{spareText(shortcut.spare)}</p>
				<p>You can make the way about that much longer. After that, it is cheaper to {breaksText({ ...main, breaks: shortcut.breaks }).replace('breaks', 'break')}. A stronger wall gives you more steps.</p>
				<button class="btn" aria-pressed={zombies.showsShortcut} onclick={showWall}>{zombies.showsShortcut ? 'Hide this wall' : 'Show this wall'}</button>
			</div>
		{/if}
		{#if traps}<p><strong>Traps on the way:</strong> {traps}.</p>{/if}
		{#if change}
			<div class="routes__change">
				<p>{change}</p>
				<div class="row">
					<button class="btn btn--go" onclick={() => zombies.keepChanges()}>Keep this change</button>
					<button class="btn" onclick={() => zombies.forgetChanges()}>Put it back</button>
				</div>
			</div>
		{/if}
		{#each warnings as warning (warning)}<p class="routes__warning">{warning}</p>{/each}
		<dl class="facts">
			{#if longest}
				<div><dt>Longest fall</dt><dd>{count(longest.drop, 'block')}</dd></div>
				<div><dt>Places to fall</dt><dd>{report?.falls.length}</dd></div>
				{#if report?.wayBack?.arrives}<div><dt>Way back up</dt><dd>{count(report.wayBack.cells.length - 1, 'step')}</dd></div>{/if}
			{/if}
			{#each report?.routes ?? [] as route (route.side)}
				<div><dt>From the {SIDE_NAMES[route.side].toLowerCase()}</dt><dd>{route.arrives ? count(route.cells.length - 1, 'step') : 'no way'}</dd></div>
			{/each}
			{#each report?.others ?? [] as other, position (position)}
				<div><dt>Other route {position + 1}</dt><dd>{count(other.cells.length - 1, 'step')}</dd></div>
			{/each}
		</dl>
	{:else}
		<p>{zombies.isSearching ? 'Looking for the route…' : 'There is no place to stand here. Tap the top of a floor.'}</p>
	{/if}

	<div class="stack routes__sides">
		<h3>They come from</h3>
		<div class="row">
			{#each SIDE_NAMES as name, side (name)}
				<button class="btn" aria-pressed={store.open.sides.includes(side as Side)} onclick={() => zombies.flipSide(side as Side)}>{name}</button>
			{/each}
		</div>
	</div>
	<ul class="key">
		<li><i class="key__main"></i>Main route</li>
		<li><i class="key__other"></i>Other routes</li>
		<li><i class="key__fall"></i>Falls and the way back</li>
		<li><i class="key__new"></i>With your change</li>
		<li><i class="key__wall"></i>The way through the wall</li>
	</ul>
	<p class="mute">This is a rough estimate. Most of its numbers are not confirmed. You can change them in Settings.</p>
</section>

<style>
	.routes__lead {
		font: 700 1.7rem/1.05 var(--head);
	}

	.routes__warning {
		padding-left: 0.7rem;
		border-left: 4px solid var(--warn);
	}

	.routes__change {
		display: grid;
		gap: 0.6rem;
		padding: 0.7rem;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--soft);
	}

	.routes__sides {
		gap: 0.4rem;
	}

	.facts {
		display: grid;
		margin: 0;
	}

	.facts div {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.4rem 0;
		border-bottom: 1px solid color-mix(in srgb, var(--mute) 40%, transparent);
	}

	.facts dd {
		margin: 0;
		font: 700 1.1rem/1.2 var(--head);
	}

	.key {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
		gap: 0.3rem 0.8rem;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: 0.9375rem;
	}

	.key i {
		display: inline-block;
		width: 1.5rem;
		margin-right: 0.45rem;
		border-top: 5px solid;
		vertical-align: 0.2rem;
	}

	.key__main {
		color: #d9ff45;
	}

	.key__other {
		color: #ff9d5c;
		border-top-style: dashed !important;
	}

	.key__fall {
		color: #ff6a4d;
		border-top-style: dotted !important;
	}

	.routes__spare {
		font: 700 1.4rem/1.05 var(--head);
	}

	.key__wall {
		color: #f5b915;
		border-top-style: dashed !important;
	}

	.key__new {
		color: #66d4ff;
	}
</style>
