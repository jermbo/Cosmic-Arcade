<script lang="ts">
	import { TEXT } from '#config/words/screens.ts';
	import type { AppId } from '../game/tutorial.ts';
	import { notices } from '../state/notices.svelte.ts';
	import { session } from '../state/session.svelte.ts';
	import Icon, { type IconName } from './art/Icon.svelte';
	import { holdLoops } from './hold-loops.ts';
	import Hud from './Hud.svelte';
	import Messages from './Messages.svelte';
	import Bugs from './office/Bugs.svelte';
	import Office from './office/Office.svelte';
	import Coach from './overlays/Coach.svelte';
	import ConflictCard from './overlays/ConflictCard.svelte';
	import Popup from './overlays/Popup.svelte';
	import Taskbar from './Taskbar.svelte';
	import CodeWindow from './windows/CodeWindow.svelte';
	import FundingWindow from './windows/FundingWindow.svelte';
	import MailWindow from './windows/MailWindow.svelte';
	import ProductsWindow from './windows/ProductsWindow.svelte';
	import TeamWindow from './windows/TeamWindow.svelte';

	const WINDOWS = { code: CodeWindow, team: TeamWindow, products: ProductsWindow, funding: FundingWindow, mail: MailWindow };

	let width = $state(390);
	let height = $state(700);
	let host = $state<HTMLElement>();
	let lastSideApp = $state<AppId>('team');

	// The shape of the screen picks the layout. A wide one shows the code window all the time.
	const layout = $derived(width >= 1060 && height >= 540 ? 'wide' : width >= 700 && height >= 540 ? 'split' : width > height * 1.25 ? 'short' : 'phone');
	const docked = $derived(layout === 'wide' || layout === 'split');
	const game = $derived(session.game!);
	const shownApp = $derived<AppId>(docked && session.app === 'code' ? lastSideApp : session.app);
	const App = $derived(WINDOWS[shownApp]);
	// A conflict card on a phone covers the lower part of the code window, so the window packs tighter.
	const crowded = $derived(layout === 'phone' && session.game?.conflict != null && !session.conflictHidden);
	// A low screen has no room for the editor above the key.
	const tight = $derived(crowded || layout === 'short');
	// A dialog, the away report or a new round covers the office, so its loops wait.
	const covered = $derived(session.dialog !== null || session.away !== null || session.reveal !== null);

	$effect(() => {
		if (session.app !== 'code') lastSideApp = session.app;
	});

	const putAway = () => (session.minimized = true);

	const ICONS: { icon: IconName; label: string; open: () => void }[] = [
		{ icon: 'trophy', label: TEXT.title.records, open: () => (session.dialog = 'records') },
		{ icon: 'heap', label: TEXT.desktop.bin, open: () => note(TEXT.desktop.bin, TEXT.desktop.binBody) },
		{ icon: 'note', label: TEXT.desktop.notes, open: () => note(TEXT.desktop.notes, TEXT.desktop.notesBody) },
	];

	function note(title: string, body: string): void {
		if (notices.popups.some((popup) => popup.title === title)) return;
		notices.popup({ from: 'kettle', title, body, button: TEXT.desktop.ok });
	}
</script>

<div
	class={['desktop', `desktop--${layout}`, session.minimized && 'desktop--clear']}
	bind:this={host}
	bind:clientWidth={width}
	bind:clientHeight={height}
>
	<div class="desktop__hud"><Hud /></div>

	<main class="desktop__office" {@attach covered && holdLoops}>
		<Office {game} show={session.sideShow?.kind} />
		<Bugs bugs={game.bugs} hats={session.sideShow?.kind === 'hats'} onhit={session.hitBug} />
		<Messages end={docked} />
		{#if layout === 'wide'}
			<ul class="desktop__icons">
				{#each ICONS as item (item.label)}
					<li>
						<button type="button" class="desktop-icon" onclick={item.open}>
							<span class="desktop-icon__art"><Icon name={item.icon} size={26} /></span>
							<span class="desktop-icon__label">{item.label}</span>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</main>

	{#if docked}
		<div class="desktop__code"><CodeWindow /></div>
	{/if}

	{#if !session.minimized}
		<div class="desktop__app">
			{#key shownApp}
				<App onminimize={putAway} crowded={tight} />
			{/key}
		</div>
	{/if}

	<div class="desktop__bar"><Taskbar active={session.minimized ? null : shownApp} {docked} /></div>

	<!-- Cards wait over the lower part of the app window, so the office and its bugs stay in view. -->
	<div class="desktop__floating">
		<!-- The pop-up waits while a report is open, and while a small screen shows a conflict. -->
		{#if !crowded && !session.away}<Popup />{/if}
		<ConflictCard />
	</div>

	{#if !session.dialog && !session.away && !session.reveal && notices.popups.length === 0 && !session.game?.conflict}
		<Coach {host} />
	{/if}
</div>

<style>
	.desktop {
		position: relative;
		display: grid;
		grid-template: 'hud' auto 'office' minmax(140px, 38fr) 'app' minmax(0, 62fr) 'bar' auto / minmax(0, 1fr);
		height: 100%;
		overflow: hidden;
		background: var(--desk);
		color: var(--text);
		font-family: var(--font-body);
	}

	.desktop--phone.desktop--clear {
		grid-template: 'hud' auto 'office' minmax(0, 1fr) 'bar' auto / minmax(0, 1fr);
	}

	.desktop--short {
		grid-template: 'hud hud' auto 'office app' minmax(0, 1fr) 'bar bar' auto / minmax(0, 1fr) minmax(280px, 1fr);
	}

	.desktop--split {
		grid-template:
			'hud hud' auto
			'office app' minmax(0, 1fr)
			'code app' minmax(0, 270px)
			'bar bar' auto / minmax(0, 1.15fr) minmax(330px, 1fr);
	}

	.desktop--wide {
		grid-template:
			'hud hud hud' auto
			'code office app' minmax(0, 1fr)
			'bar bar bar' auto / minmax(290px, 340px) minmax(0, 1fr) minmax(370px, 460px);
	}

	.desktop--short.desktop--clear {
		grid-template: 'hud' auto 'office' minmax(0, 1fr) 'bar' auto / minmax(0, 1fr);
	}

	.desktop--split.desktop--clear {
		grid-template: 'hud' auto 'office' minmax(0, 1fr) 'code' minmax(0, 270px) 'bar' auto / minmax(0, 1fr);
	}

	.desktop--wide.desktop--clear {
		grid-template: 'hud hud' auto 'code office' minmax(0, 1fr) 'bar bar' auto / minmax(290px, 340px) minmax(0, 1fr);
	}

	.desktop__hud {
		grid-area: hud;
		z-index: 5;
	}

	.desktop__office {
		position: relative;
		grid-area: office;
		min-height: 0;
		overflow: hidden;
	}

	.desktop--phone .desktop__office {
		border-bottom: var(--line-w) solid var(--line);
	}

	.desktop__code,
	.desktop__app {
		min-width: 0;
		min-height: 0;
		padding: var(--space-2) var(--space-2) var(--space-3);
	}

	.desktop__code {
		grid-area: code;
	}

	.desktop__app {
		grid-area: app;
	}

	.desktop--short .desktop__app,
	.desktop--split .desktop__app,
	.desktop--wide .desktop__app {
		padding-inline-start: var(--space-1);
	}

	.desktop--wide .desktop__code,
	.desktop--wide .desktop__app {
		padding: var(--space-3);
	}

	.desktop__bar {
		grid-area: bar;
		z-index: 5;
	}

	/* Cards float over the grid and let touches through. */
	.desktop__floating {
		z-index: 20;
		display: flex;
		flex-direction: column;
		grid-area: app;
		align-self: end;
		align-items: center;
		gap: var(--space-2);
		min-width: 0;
		min-height: 0;
		margin-bottom: var(--space-2);
		pointer-events: none;
	}

	.desktop--clear .desktop__floating {
		grid-area: office;
	}

	.desktop__icons {
		position: absolute;
		left: var(--space-2);
		top: var(--space-2);
		z-index: 2;
		display: grid;
		gap: var(--space-2);
	}

	.desktop-icon {
		display: grid;
		justify-items: center;
		gap: 2px;
		width: 76px;
		color: var(--art-light);
	}

	.desktop-icon__art {
		display: grid;
		place-items: center;
		width: 46px;
		height: 46px;
		border: var(--line-w) solid var(--art-line);
		border-radius: var(--radius);
		background: var(--win);
		box-shadow: 0 4px 0 var(--art-shadow);
		color: var(--text);
		transition: rotate var(--move) var(--spring);
	}

	.desktop-icon__label {
		padding: 0 var(--space-1);
		border-radius: 3px;
		background: var(--art-line);
		font-size: 0.6875rem;
		line-height: 1.4;
		text-align: center;
	}

	@media (hover: hover) {
		.desktop-icon:hover .desktop-icon__art {
			rotate: -8deg;
		}
	}
</style>
