<script lang="ts">
	import { COMPUTERS } from '#catalog';
	import { TEXT } from '#config/words/screens.ts';
	import { pauseAudio, setMix, wakeAudio } from '../audio/engine.ts';
	import { startMusic, stopMusic } from '../audio/music.ts';
	import { onLife } from '@arcade/app-life';
	import { pwa } from '../pwa/pwa.svelte.ts';
	import { session } from '../state/session.svelte.ts';
	import { settings } from '../state/settings.svelte.ts';
	import type { AppId } from '../game/tutorial.ts';
	import Desktop from './Desktop.svelte';
	import { startFeedback } from './feedback.ts';
	import { mountFx, setCalm } from './fx.ts';
	import IpoScreen from './IpoScreen.svelte';
	import AwayReport from './overlays/AwayReport.svelte';
	import GoPublicDialog from './overlays/GoPublicDialog.svelte';
	import NewCompanyDialog from './overlays/NewCompanyDialog.svelte';
	import RecordsDialog from './overlays/RecordsDialog.svelte';
	import RoundReveal from './overlays/RoundReveal.svelte';
	import SettingsDialog from './overlays/SettingsDialog.svelte';
	import TitleScreen from './TitleScreen.svelte';

	/** The first two computers are old tubes, with lines on the glass. */
	const OLD_TUBES = 2;
	const APP_KEYS: Record<string, AppId> = { '1': 'code', '2': 'team', '3': 'products', '4': 'funding', '5': 'mail' };

	// The results screen of an IPO has the last computer, after those of the rounds.
	const computerIndex = $derived(session.screen === 'ipo' ? COMPUTERS.length - 1 : (session.game?.round ?? 0));
	const computer = $derived(COMPUTERS[computerIndex]);
	/** How many steps of "back" the game can take. Above 0, the back button stays in the game. */
	const depth = $derived(Number(session.screen !== 'title') + Number(session.dialog !== null));

	let hasEntry = false;

	$effect(() => setMix($state.snapshot(settings.current)));
	$effect(() => setCalm(settings.current.calm));
	$effect(() => {
		if (!settings.current.muted && settings.current.music > 0) startMusic();
		else stopMusic();
	});
	$effect(() => startFeedback());
	$effect(() => {
		if (depth > 0) holdBack();
	});

	function holdBack(): void {
		if (hasEntry) return;
		history.pushState({ mergeConflict: true }, '');
		hasEntry = true;
	}

	function popped(): void {
		hasEntry = false;
		session.back();
		queueMicrotask(() => {
			if (session.screen !== 'title' || session.dialog) holdBack();
		});
	}

	// In the background (screen locked, app switched): stop the sound and the clock.
	onLife((asleep) => {
		if (asleep) {
			session.sleep();
			pauseAudio();
		} else {
			session.wake();
			wakeAudio();
		}
	});

	function key(event: KeyboardEvent): void {
		wakeAudio();
		const target = event.target instanceof Element ? event.target : document.body;
		if (event.ctrlKey || event.metaKey || event.altKey || target.matches('input, textarea')) return;
		if (event.key.toLowerCase() === 'm' && !event.repeat) return settings.change({ muted: !settings.current.muted });
		// A dialog handles its own keys, Escape included.
		if (session.dialog || session.away) return;
		if (event.key === 'Escape') return escape();
		if (session.screen !== 'game' || session.reveal) return;

		const letter = event.key.toLowerCase();
		if (event.code === 'Space' && !target.closest('button, a, summary')) {
			event.preventDefault();
			if (!event.repeat) session.tapKey();
		} else if (letter === 'b') session.hitOldestBug();
		else if (letter === 'k') session.settle('mine');
		else if (letter === 't') session.settle('theirs');
		else if (event.key in APP_KEYS) session.showApp(APP_KEYS[event.key]);
	}

	// With nothing open, Escape shows the menu. It does not leave the game by surprise.
	function escape(): void {
		if (session.screen === 'game' && !session.reveal && !session.openMail) session.dialog = 'settings';
		else session.back();
	}
</script>

<svelte:window onkeydown={key} onpointerdown={() => wakeAudio()} onpopstate={popped} onpagehide={() => session.save()} />

<div class={['app', settings.current.calm && 'calm']} data-era={computer.id}>
	<div class="computer">
		<div class="computer__screen">
			{#if session.screen === 'game' && session.game}
				<Desktop />
			{:else if session.screen === 'ipo' && session.ipoResult}
				<IpoScreen />
			{:else}
				<TitleScreen />
			{/if}

			{#if session.reveal}<RoundReveal />{/if}

			{#if pwa.updateReady}
				<button type="button" class="button button--primary computer__update" onclick={() => pwa.applyUpdate()}>{TEXT.toast.update}</button>
			{/if}

			<div class="fx" aria-hidden="true" {@attach mountFx}></div>
			{#if settings.current.scanlines && computerIndex < OLD_TUBES}
				<div class="computer__lines" aria-hidden="true"></div>
			{/if}
		</div>
		<div class="computer__chin" aria-hidden="true">
			<span class="computer__badge">{computer.model}</span>
			{#if (session.game?.ipos ?? 0) > 0}<span class="computer__public">{TEXT.hud.publicBadge}</span>{/if}
			<span class="computer__light"></span>
		</div>
	</div>

	{#if session.away}<AwayReport />{/if}
	{#if session.dialog === 'settings'}<SettingsDialog />{/if}
	{#if session.dialog === 'records'}<RecordsDialog />{/if}
	{#if session.dialog === 'newCompany'}<NewCompanyDialog />{/if}
	{#if session.dialog === 'goPublic' && session.game}<GoPublicDialog />{/if}
</div>

<style>
	.app {
		height: 100%;
		color: var(--text);
		font-family: var(--font-body);
		container-type: size;
	}

	/* The case of the computer, with its screen inside. */
	.computer {
		display: flex;
		flex-direction: column;
		height: 100%;
		padding: var(--case-w) var(--case-w) 0;
		padding-top: max(var(--case-w), env(safe-area-inset-top));
		padding-left: max(var(--case-w), env(safe-area-inset-left));
		padding-right: max(var(--case-w), env(safe-area-inset-right));
		border-radius: var(--case-radius);
		background: var(--case);
		box-shadow:
			inset 0 0 0 2px var(--case-edge),
			inset 0 2px 0 3px rgb(255 255 255 / 0.25);
		transition: padding 0.4s;
	}

	.computer__screen {
		position: relative;
		flex: 1;
		min-height: 0;
		overflow: hidden;
		border: 2px solid var(--case-edge);
		border-radius: var(--glass-radius);
		background: var(--desk);
		container-type: size;
		isolation: isolate;
	}

	.computer__chin {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-3);
		min-height: max(16px, calc(var(--case-w) * 1.6));
		padding-bottom: env(safe-area-inset-bottom);
		color: var(--case-text);
		font-family: 'Space Grotesk', sans-serif;
		font-size: 0.625rem;
		font-weight: 700;
		letter-spacing: 0.18em;
		text-transform: uppercase;
	}

	.computer__public {
		padding: 0 var(--space-2);
		border-radius: 3px;
		background: #e9c457;
		color: #1d1606;
	}

	.computer__light {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: #46e07a;
		box-shadow: 0 0 6px #46e07a;
		animation: power 3s ease-in-out infinite;
	}

	/* Battery saver: the power light stays lit. */
	:global([data-battery-saver]) .computer__light {
		animation: none;
	}

	/* The lines of an old tube. */
	.computer__lines {
		position: absolute;
		inset: 0;
		z-index: 70;
		background:
			radial-gradient(120% 100% at 50% 50%, transparent 62%, rgb(0 0 0 / 0.34)),
			repeating-linear-gradient(rgb(0 0 0 / 0.16) 0 1px, transparent 1px 3px);
		pointer-events: none;
	}

	[data-era='seed'] .computer__lines {
		opacity: 0.45;
	}

	.computer__update {
		position: absolute;
		z-index: 50;
		top: var(--space-2);
		left: 50%;
		width: max-content;
		max-width: calc(100% - 24px);
		translate: -50% 0;
	}

	@keyframes power {
		50% {
			opacity: 0.55;
		}
	}
</style>
