<script lang="ts">
	// Free building. One bright thing on the screen: the tool in the hand.
	// Wide: the tools at the left and a panel at the right. Narrow: all of it is under the thumb.
	import { heldName, isSameHeld } from '../../engine/build/hand.ts';
	import type { Held } from '../../engine/build/hand.ts';
	import { layerName } from '../../engine/grid.ts';
	import { analysis } from '../../state/analysis.svelte.ts';
	import { actions } from '../../state/build/actions.svelte.ts';
	import { hand } from '../../state/build/hand.svelte.ts';
	import { lines } from '../../state/build/lines.svelte.ts';
	import { hands } from '../../state/build/live.svelte.ts';
	import { watchPillars } from '../../state/build/pillars.svelte.ts';
	import { plan } from '../../state/build/plan.svelte.ts';
	import { walking } from '../../state/build/walk.svelte.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { look } from '../../state/look.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import { planCamera, workspace } from '../../state/workspace.svelte.ts';
	import type { View } from '../../state/workspace.svelte.ts';
	import { zombies } from '../../state/zombies.svelte.ts';
	import { actionOf, TOOLS } from '../build/build-keys.ts';
	import BuildPanel from '../build/BuildPanel.svelte';
	import BuildView from '../build/BuildView.svelte';
	import Checklist from '../build/Checklist.svelte';
	import Choice from '../build/Choice.svelte';
	import HandleLegend from '../build/HandleLegend.svelte';
	import { hintFor } from '../build/hint.ts';
	import LevelSwitch from '../build/LevelSwitch.svelte';
	import Library from '../build/Library.svelte';
	import LiveTools from '../build/LiveTools.svelte';
	import Options from '../build/Options.svelte';
	import { options, SLOPES, STILTS, TORCHES, WIDTHS, WINDOWS } from '../build/options.ts';
	import PartIcon from '../build/PartIcon.svelte';
	import { difference, mapPicture, modelPicture, routeReport } from '../build/pictures.ts';
	import CheckPanel from '../panels/CheckPanel.svelte';
	import CostPanel from '../panels/CostPanel.svelte';
	import ShowMenu from '../panels/ShowMenu.svelte';
	import Icon from '../parts/Icon.svelte';
	import MapView from '../parts/MapView.svelte';
	import Segments from '../parts/Segments.svelte';
	import Sheet from '../parts/Sheet.svelte';
	import { verdictOf } from '../verdict.ts';

	let holdsSpace = $state(false);

	const verdict = $derived(verdictOf(analysis.stability));
	const map = $derived(mapPicture());
	const model = $derived(modelPicture());
	const hint = $derived(hintFor(look.isWide));
	const views = $derived<{ value: View; label: string }[]>([{ value: 'model', label: '3D' }, { value: 'map', label: 'Plan' }, ...(look.isWide ? [{ value: 'both' as const, label: 'Both' }] : [])]);
	const routeText = $derived.by(() => {
		if (!workspace.showsRoute) return '';
		const report = routeReport();
		const main = report?.routes[0];
		if (!main) return zombies.isSearching ? 'Looking…' : 'No route';
		if (!main.arrives) return 'No way in';
		if (main.breaks.length) return `They break ${main.breaks.length}`;
		return report?.shortcut ? `${Math.max(0, Math.floor(report.shortcut.spare))} to spare` : `${main.cells.length - 1} steps`;
	});
	const growthText = $derived.by(() => {
		const changes = difference();
		if (!changes) return '';
		const { added, upgraded, removed } = changes;
		return [added.length && `${added.length} new`, upgraded.length && `${upgraded.length} stronger`, removed.length && `${removed.length} gone`].filter(Boolean).join(', ') || 'No change';
	});
	const isHeld = (held: Held) => hand.tool === 'build' && isSameHeld(held, hand.held);

	$effect(watchPillars);
	// Another tool, or another screen: the next click is not for walk mode any more.
	$effect(() => {
		void [hand.tool, hand.held];
		return walking.cancel;
	});

	function stopAsking() {
		zombies.tool = 'look';
		workspace.showsRoute = false;
	}

	function openLibrary() {
		hands.letGo();
		router.openSheet('library');
	}

	function useKey(event: KeyboardEvent) {
		const target = event.target as HTMLElement;
		if (router.sheet || target.closest('input, select, textarea')) return;
		// Enter and Space press the button that has the focus.
		if (target.closest('button, a, summary') && (event.key === 'Enter' || event.key === ' ')) return;
		if (event.key === ' ') holdsSpace = true;
		const action = actionOf(event);
		if (!action && event.key !== ' ') return;
		event.preventDefault();
		action?.();
	}
</script>

<svelte:window onkeydown={useKey} onkeyup={(event) => event.key === ' ' && (holdsSpace = false)} onblur={() => (holdsSpace = false)} />

{#snippet undoRedo()}
	<button class="tool" disabled={!store.canUndo} onclick={hands.undo} aria-label="Undo" title="Undo (Ctrl or ⌘ Z)"><Icon name="undo" /></button>
	<button class="tool" disabled={!store.canRedo} onclick={hands.redo} aria-label="Redo" title="Redo (Ctrl or ⌘ Shift Z)"><Icon name="redo" /></button>
{/snippet}

{#snippet slope()}
	<Choice label="The next piece" options={SLOPES} value={hand.slope} choose={(next) => (hand.slope = next)} />
{/snippet}

{#snippet otherPart()}
	<button class="slot slot--first" onclick={openLibrary} aria-label="Take another part"><PartIcon held={hand.held} size={42} /></button>
{/snippet}

{#snippet liveChoices()}
	{#if options.canHaveLegs}<Choice isStrip label="Stands on" options={STILTS} value={actions.stilts} choose={actions.setStilts} />{/if}
	{#if options.canHaveWindows}<Choice isStrip label="Windows" options={WINDOWS} value={actions.windows} choose={actions.setWindows} /><Choice isStrip label="Torches" options={TORCHES} value={actions.hasTorches} choose={actions.setTorches} />{/if}
	{#if options.styles}<Choice isStrip label="Style" options={options.styles} value={actions.style} choose={actions.setStyle} />{/if}
	{#if options.isWay}<Choice isStrip label="Width" options={WIDTHS} value={actions.rampWidth} choose={actions.setRampWidth} />{/if}
	{#if !options.isFitting}<Choice isStrip label="Material" options={options.materials} value={actions.material} choose={(material) => actions.useMaterials(material, actions.later)} />{/if}
{/snippet}

{#snippet modelView()}
	<BuildView picture={model} frameKey={store.open.id} isFree={holdsSpace} />
{/snippet}

<div class={['build', look.isWide && 'build--wide', walking.start && 'build--walk']}>
	<div class="build__views">
		{#if workspace.view !== 'model'}
			<div class="build__view"><MapView picture={map} roomOnTop={54} camera={planCamera} label="Plan of level {layerName(workspace.layer)}. Arrow keys move, Enter places, Delete erases." tap={plan.tap} hover={plan.hover} draw={plan.draw} /></div>
		{/if}
		{#if workspace.view !== 'map'}<div class="build__view">{@render modelView()}</div>{/if}

		<div class="over">
			<div class="over__line">
				<ShowMenu />
				<button class="btn" onclick={() => router.openSheet('check')}><Icon name="check" />Checklist</button>
				{#if walking.isPlacing}
					<div class="ask" role="status"><p>{hands.note || `${look.isWide ? 'Click' : 'Tap'} where you want to stand.`}</p>{#if walking.canGoBack}<button class="btn" onclick={walking.goBack}>Same place</button>{/if}<button class="btn" onclick={walking.cancel}>Cancel</button></div>
				{:else if zombies.placesSpot}
					<div class="ask" role="status"><p>{look.isWide ? 'Click' : 'Tap'} the floor where you stand on horde night.</p><button class="btn" onclick={stopAsking}>Cancel</button></div>
				{:else}
					{#if analysis.stability?.blocks}<button class="fact verdict--{verdict.look}" onclick={() => router.openSheet('check')} aria-live="polite">{verdict.short}</button>{/if}
					{#if routeText}<button class="fact" onclick={() => router.go('test')}>{routeText}</button>{/if}
					{#if growthText}<span class="fact">{growthText}</span>{/if}
				{/if}
			</div>
			<Segments label="View" value={workspace.view} options={views} choose={(next) => (workspace.view = next)} />
		</div>
		{#if !walking.start}<LevelSwitch />{/if}
		{#if look.isWide && hands.live && !hands.isDrawing}
			<div class="live-bar">
				{#if options.hasSlope}<div class="live-bar__slope">{@render slope()}</div>{/if}
				<LiveTools isFloating />
			</div>
		{/if}
	</div>

	{#if look.isWide}
		<div class="rail" role="group" aria-label="Tool">
			{#each TOOLS as { tool, name, icon, key } (tool)}
				<button class="tool" aria-pressed={hand.tool === tool} onclick={() => actions.useTool(tool)}><Icon name={icon} size={26} />{name}<kbd>{key}</kbd></button>
			{/each}
			<div class="rail__undo">{@render undoRedo()}</div>
		</div>
		<aside class="panel"><BuildPanel /></aside>
		<footer class="foot">
			<p aria-live="polite">{hint}</p>
			<HandleLegend />
			{#if hands.live}<strong>{actions.size}</strong>{:else}<p class="foot__mouse"><kbd>Space + drag</kbd> move <kbd>Right drag</kbd> turn <kbd>Wheel</kbd> zoom <kbd>W A S D</kbd> fly</p>{/if}
		</footer>
	{:else}
		<div class="tray">
			<p class="tray__hint" aria-live="polite">{hint}</p>
			{#if hands.live}<div class="tray__facts"><HandleLegend /><strong>{actions.size}</strong></div>{/if}
			{#if lines.isAdding && options.hasSlope}{@render slope()}{/if}
			{#if hands.live}
				<LiveTools first={otherPart} after={liveChoices} />
			{:else if hand.tool === 'build'}
				<div class="belt">
					<button class="belt__all" onclick={openLibrary}><PartIcon held={hand.held} size={44} /><span>{heldName(hand.held)}<small>All parts and choices</small></span></button>
					<button class="btn btn--icon" onclick={actions.turn} aria-label="Turn"><Icon name="turn" /></button>
					{#if hand.canTip}<button class="btn btn--icon" onclick={actions.tip} aria-label="Tip it over"><Icon name="tip" /></button>{/if}
				</div>
				<div class="slots" role="group" aria-label="Used last">
					{#each hand.belt as held (JSON.stringify(held))}<button class="slot" aria-pressed={isHeld(held)} aria-label={heldName(held)} onclick={() => actions.take(held)}><PartIcon {held} size={42} /></button>{/each}
				</div>
			{:else if hand.tool === 'select'}
				<div class="tray__pair"><button class="btn" onclick={actions.selectAll}>Select everything</button><button class="btn" onclick={actions.selectLevel}>Select level {layerName(workspace.layer)}</button></div>
			{/if}
			<div class="tray__tools">
				{#each TOOLS.filter(({ onPhone }) => onPhone) as { tool, name, icon } (tool)}
					<button class="tool" aria-pressed={hand.tool === tool} onclick={() => actions.useTool(tool)}><Icon name={icon} />{name}</button>
				{/each}
				{@render undoRedo()}
			</div>
		</div>
	{/if}
</div>

{#if router.sheet === 'library' && !look.isWide}
	<Sheet title="Parts and blocks"><div class="sheet"><Library done={router.closeSheet} /><Options /></div></Sheet>
{:else if router.sheet === 'check'}
	<Sheet title="Is it ready for horde night?">
		<div class="sheet">
			<Checklist />
			<CheckPanel />
			<CostPanel />
		</div>
	</Sheet>
{/if}

<style>
	.build {
		display: grid;
		grid-template: 'views' minmax(0, 1fr) 'tray' auto / minmax(0, 1fr);
		height: 100%;
		background: var(--panel);
	}

	.build--wide {
		grid-template: 'rail views panel' minmax(0, 1fr) 'foot foot foot' auto / 5.25rem minmax(0, 1fr) 20.5rem;
	}

	/* On foot, the view gets the whole screen. */
	.build--walk {
		grid-template: 'views' minmax(0, 1fr) / minmax(0, 1fr);
	}

	.build--walk > :not(.build__views),
	.build--walk .over,
	.build--walk .build__view:has(+ .build__view) {
		display: none;
	}

	.build__views {
		grid-area: views;
		position: relative;
		container-type: inline-size;
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, 1fr);
		grid-template-rows: minmax(0, 1fr);
		overflow: hidden;
	}

	.build__view {
		position: relative;
	}

	.build__view + .build__view {
		border-left: var(--edge);
	}

	kbd {
		padding: 0 0.3rem;
		border: 1px solid var(--mute);
		border-radius: 3px;
		color: var(--mute);
		font: 600 0.8rem/1.4 var(--head);
	}

	small {
		display: block;
		font: 400 0.875rem/1.2 var(--body);
		color: var(--mute);
	}

	.sheet {
		display: grid;
		gap: 1.2rem;
	}

	/* On the view. The room between the buttons belongs to the view behind it. */
	.over {
		position: absolute;
		inset: 0.6rem 0.6rem auto;
		z-index: 2;
		display: flex;
		align-items: start;
		justify-content: space-between;
		gap: 0.5rem;
		pointer-events: none;
	}

	.over__line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
	}

	.over > :global(.segments),
	.over__line > :global(*) {
		flex: none;
		pointer-events: auto;
	}

	.fact {
		min-height: 36px;
		padding: 0.3rem 0.55rem;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--panel);
		color: var(--ink);
		font: 600 1rem/1.1 var(--head);
	}

	button.fact {
		cursor: pointer;
	}

	.verdict--danger {
		background: #e5352b;
		color: #fff;
	}

	.verdict--warn {
		background: #f5b915;
		color: #1c211b;
	}

	.verdict--safe {
		background: #1c6e3f;
		color: #fff;
	}

	.ask {
		display: grid;
		grid-template-columns: minmax(0, 13rem);
		grid-auto-flow: column;
		align-items: center;
		gap: 0.6rem;
		padding: 0.45rem 0.45rem 0.45rem 0.65rem;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--hi);
		color: var(--hi-ink);
		font: 600 1.1rem/1.15 var(--head);
	}

	/* Always in the same place, so it never jumps with the part. */
	.live-bar {
		position: absolute;
		bottom: 4.2rem;
		left: 50%;
		z-index: 1;
		display: grid;
		justify-items: center;
		gap: 0.35rem;
		width: max-content;
		max-width: calc(100% - 11rem);
		transform: translateX(-50%);
	}

	.live-bar__slope {
		width: 17rem;
	}

	@container (width >= 1250px) {
		.live-bar {
			bottom: 0.6rem;
			max-width: calc(100% - 24rem);
		}
	}

	/* Tools */
	.tool {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.2rem;
		min-height: 48px;
		border: 0;
		border-radius: var(--corner);
		background: none;
		font: 600 1.05rem/1 var(--head);
		cursor: pointer;
	}

	.tool:hover:not(:disabled) {
		background: var(--soft);
	}

	.tool:disabled {
		opacity: 0.35;
		cursor: default;
	}

	.tool[aria-pressed='true'] {
		background: var(--hi);
		color: var(--hi-ink);
	}

	.tool[aria-pressed='true'] kbd {
		border-color: currentColor;
		color: inherit;
	}

	.rail {
		grid-area: rail;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		padding: 0.5rem;
		border-right: var(--edge);
		overflow-y: auto;
	}

	.rail > .tool {
		flex: none;
		min-height: 78px;
	}

	.rail__undo {
		display: grid;
		grid-template-columns: 1fr 1fr;
		margin-top: auto;
	}

	.panel {
		grid-area: panel;
		display: grid;
		align-content: start;
		gap: 1.15rem;
		padding: 0.9rem;
		border-left: var(--edge);
		overflow-y: auto;
		scrollbar-gutter: stable;
	}

	.foot {
		grid-area: foot;
		display: flex;
		align-items: center;
		gap: 0.3rem 1.2rem;
		height: 44px;
		padding: 0 0.9rem;
		border-top: var(--edge);
		white-space: nowrap;
		overflow: hidden;
	}

	.foot__mouse {
		margin-left: auto;
		color: var(--mute);
		font-size: 0.9rem;
	}

	.foot__mouse kbd {
		margin-left: 0.6rem;
	}

	/* Phone */
	.tray {
		grid-area: tray;
		display: grid;
		align-content: space-between;
		gap: 0.45rem;
		/* As high as its largest state, so the view does not move between two taps. */
		min-height: 15rem;
		padding: 0.5rem 0.6rem;
		border-top: var(--edge);
	}

	.tray__hint {
		font-size: 0.9375rem;
	}

	.tray__facts {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.9rem;
		font: 600 1rem/1.4 var(--head);
	}

	.tray__pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.4rem;
	}

	.tray__tools {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr)) 46px 46px;
		gap: 0.35rem;
	}

	.tray__tools .tool {
		grid-auto-flow: column;
		justify-content: center;
		align-items: center;
		gap: 0.4rem;
		background: var(--soft);
	}

	.tray__tools .tool[aria-pressed='true'] {
		background: var(--hi);
	}

	.belt {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		gap: 0.4rem;
	}

	.belt__all {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.1rem 0.6rem;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--soft);
		font: 600 1.1rem/1.1 var(--head);
		text-align: left;
		cursor: pointer;
	}

	.slots {
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: 0.35rem;
	}

	.slot {
		display: grid;
		place-items: center;
		min-height: 46px;
		padding: 0;
		border: 2px solid transparent;
		border-radius: var(--corner);
		background: var(--soft);
		cursor: pointer;
	}

	.slot--first {
		flex: none;
		width: 56px;
	}

	.slot[aria-pressed='true'] {
		border-color: var(--ink);
	}
</style>
