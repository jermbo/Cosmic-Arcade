<script lang="ts">
	// The places to fight from, side by side: what each one sees, how safe it is, and a look through your own eyes.
	import { MAX_NAME, MAX_SPOTS } from '../../engine/save.ts';
	import type { SpotReport } from '../../engine/spots.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { look } from '../../state/look.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import { zombies } from '../../state/zombies.svelte.ts';
	import Icon from '../parts/Icon.svelte';
	import { count, numberText } from '../words.ts';

	const spots = $derived(store.open.spots);
	const mostSeen = $derived(Math.max(0, ...zombies.spotReports.map((report) => report?.seen.length ?? 0)));

	function reachText(report: SpotReport): string {
		if (!report.arrives) return 'They cannot get to you here';
		return report.breaks ? `They break ${count(report.breaks, 'block')} to get to you` : 'They can walk up to you';
	}

	function floorText({ support }: SpotReport): string {
		if (!support) return 'Nothing near the ground takes your floor away';
		return `Your floor falls after ${count(support.breaks.length, 'block')} (${numberText(support.hitPoints)} hit points)`;
	}

	function lookFrom(at: number) {
		zombies.standAt(at);
		if (!look.isWide) workspace.view = 'model';
		zombies.isLooking = true;
		if (router.sheet) router.closeSheet();
	}

	function choose(tool: 'new-spot' | 'move-spot') {
		zombies.tool = tool;
		if (router.sheet) router.closeSheet();
	}

	function rename(at: number, event: Event & { currentTarget: HTMLInputElement }) {
		const name = event.currentTarget.value.trim().slice(0, MAX_NAME);
		if (name) zombies.renameSpot(at, name);
		else event.currentTarget.value = spots[at].name;
	}
</script>

<section class="stack">
	{#if !spots.length}
		<p class="spots__lead">Where do you fight?</p>
		<p>Add a spot, then tap a floor. Add more than one to compare them.</p>
	{/if}
	<ul class="spots">
		{#each spots as spot, at (at)}
			{const report = $derived(zombies.spotReports[at])}
			{const isOn = $derived(at === store.open.spotAt)}
			<li class={['spot', isOn && 'spot--on']}>
				<div class="spot__head">
					<input class="field spot__name" value={spot.name} maxlength={MAX_NAME} onchange={(event) => rename(at, event)} aria-label="Name of spot {at + 1}" />
					<button class="btn btn--icon" onclick={() => zombies.removeSpot(at)} aria-label="Delete {spot.name}"><Icon name="trash" /></button>
				</div>
				{#if report}
					<p class="spot__sees">Sees {report.seen.length} of {count(report.route.length, 'step')}{#if spots.length > 1 && report.seen.length === mostSeen}{' '}<span class="spot__best">most</span>{/if}</p>
					<div class="spot__bar" aria-hidden="true"><i style:transform="scaleX({report.route.length ? report.seen.length / report.route.length : 0})"></i></div>
					<ul class="spot__facts">
						{#if report.seen.length}<li>From {Math.round(report.nearest)} to {Math.round(report.furthest)} blocks away, {report.inReach.length} in reach of a club</li>{/if}
						<li class={{ 'is-warn': !report.arrives || report.breaks > 0 }}>{reachText(report)}</li>
						<li class={{ 'is-danger': report.support?.breaks.length === 1 }}>{floorText(report)}</li>
					</ul>
				{:else if zombies.spotReports.length}
					<p class="is-danger">Nobody can stand here now. Move the spot to a floor.</p>
				{:else}
					<p class="mute">Looking…</p>
				{/if}
				<div class="row">
					{#if isOn}<button class="btn" onclick={() => choose('move-spot')}><Icon name="move" />Move</button>{:else}<button class="btn" onclick={() => zombies.standAt(at)}><Icon name="person" />Stand here</button>{/if}
					{#if report}<button class="btn btn--go" onclick={() => lookFrom(at)}><Icon name="eye" />Look from here</button>{/if}
				</div>
			</li>
		{/each}
	</ul>
	{#if spots.length < MAX_SPOTS}<button class="btn" onclick={() => choose('new-spot')}><Icon name="plus" />Add a spot</button>{/if}
	<ul class="key">
		<li><i class="key__seen"></i>You see this part</li>
		<li><i class="key__blind"></i>You do not see it</li>
	</ul>
	<p class="mute">The zombies walk to the spot where you stand, so each spot has its own route. A club reaches {settings.data.meleeReach} blocks here. You can change that in Settings.</p>
</section>

<style>
	.spots__lead {
		font: 700 1.7rem/1.05 var(--head);
	}

	.spots {
		display: grid;
		gap: 0.8rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.spot {
		display: grid;
		gap: 0.5rem;
		padding: 0.7rem;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--soft);
	}

	.spot--on {
		outline: 4px solid var(--hi);
		outline-offset: -2px;
	}

	.spot__head {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 0.5rem;
	}

	.spot__name {
		background: var(--panel);
		font: 700 1.2rem/1.1 var(--head);
	}

	.spot__sees {
		font: 700 1.3rem/1.1 var(--head);
	}

	.spot__best {
		padding: 0.05rem 0.4rem;
		border-radius: 3px;
		background: var(--hi);
		color: var(--hi-ink);
		font-size: 1rem;
	}

	.spot__bar {
		height: 10px;
		border: var(--edge);
		border-radius: 3px;
		background: var(--panel);
		overflow: hidden;
	}

	.spot__bar i {
		display: block;
		height: 100%;
		background: #d9ff45;
		transform-origin: left;
	}

	.spot__facts,
	.key {
		display: grid;
		gap: 0.2rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.key {
		grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
		font-size: 0.9375rem;
	}

	.key i {
		display: inline-block;
		width: 1.5rem;
		margin-right: 0.45rem;
		border-top: 5px solid;
		vertical-align: 0.2rem;
	}

	.key__seen {
		color: #d9ff45;
	}

	.key__blind {
		color: #8d7b6a;
	}
</style>
