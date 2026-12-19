<script lang="ts">
	import { CAST, COMPUTERS, ROUNDS, TITLE_TEAM } from '#catalog';
	import { TEXT } from '#config/words/screens.ts';
	import { sounds } from '../audio/sounds.ts';
	import { pwa } from '../pwa/pwa.svelte.ts';
	import { session } from '../state/session.svelte.ts';
	import BugArt from './art/BugArt.svelte';
	import Icon from './art/Icon.svelte';
	import Logo from './art/Logo.svelte';
	import Person from './art/Person.svelte';
	import { bindVersionDoor } from '@arcade/app-life';
	import { APP_VERSION } from '../version.ts';
	import { burst, splat } from './fx.ts';

	const BUG_RETURN_MS = 3500;

	const game = $derived(session.game);
	const computer = $derived(COMPUTERS[game?.round ?? 0]);

	let bugAlive = $state(true);
	let versionEl = $state<HTMLElement | null>(null);
	$effect(() => {
		if (!versionEl) return;
		return bindVersionDoor(versionEl, APP_VERSION);
	});

	function squash(event: MouseEvent): void {
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const at = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
		splat(at);
		burst(at, ['★', '✦'], 10, 'bug');
		sounds.squash(1);
		bugAlive = false;
		setTimeout(() => (bugAlive = true), BUG_RETURN_MS);
	}
</script>

<main class="title">
	<div class="title__page">
		<p class="title__boot" aria-hidden="true">
			<span>{computer.system}</span>
			<span>{TEXT.title.memory}</span>
			<span>{TEXT.title.pressStart} {TEXT.gameName.toLowerCase().replace(' ', '_')}.exe</span>
		</p>

		<div class="title__logo">
			<Logo />
			{#if bugAlive}
				<button type="button" class="title__bug" aria-label={TEXT.spoken.squashLogo} onclick={squash}>
					<BugArt kind="bug" />
				</button>
			{/if}
		</div>
		<p class="title__tagline">{TEXT.tagline}</p>

		{#if session.oldSave}
			<p class="title__note" role="status">{TEXT.title.oldSave}</p>
		{/if}

		<nav class="title__menu" aria-label={TEXT.spoken.mainMenu}>
			{#if game}
				<button type="button" class="button button--primary title__continue" onclick={() => session.resume()}>
					<span>{TEXT.title.continue}</span>
					<span class="title__save">{game.company} · {ROUNDS[game.round].name}</span>
				</button>
			{/if}
			<button type="button" class={['button', !game && 'button--primary', 'title__new']} onclick={() => (session.dialog = 'newCompany')}>{TEXT.title.newGame}</button>
			<button type="button" class="button" onclick={() => (session.dialog = 'records')}><Icon name="trophy" size={18} />{TEXT.title.records}</button>
			<button type="button" class="button" onclick={() => (session.dialog = 'settings')}><Icon name="menu" size={18} />{TEXT.title.settings}</button>
			{#if pwa.canInstall}
				<button type="button" class="button title__wide" onclick={() => pwa.install()}><Icon name="download" size={18} />{TEXT.title.install}</button>
			{/if}
		</nav>
		{#if pwa.showIosHint}
			<p class="title__note">{TEXT.title.installHint}</p>
		{/if}
		<footer class="title-foot">
			<a class="title__back" href="../">{TEXT.title.back}</a>
			<p class="arcade-version" bind:this={versionEl} role="status"></p>
		</footer>
	</div>

	<svg class="title__team" viewBox="0 0 400 76" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
		<rect x="-600" y="60" width="1600" height="30" fill="var(--art-floor)" />
		<path d="M-600 60H1000" stroke="var(--art-line)" stroke-width="2" />
		{#each TITLE_TEAM as id, i (id)}
			<g transform={`translate(${44 + i * 78} 68)`}><Person person={CAST[id]} delay={i * 0.31} /></g>
		{/each}
	</svg>
</main>

<style>
	.title {
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		height: 100%;
		background: var(--art-wall);
		color: var(--art-light);
		font-family: var(--font-body);
		container-type: size;
	}

	.title__page {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-items: center;
		gap: clamp(var(--space-2), 2cqh, var(--space-4));
		min-height: 100%;
		overflow: hidden auto;
		padding: var(--space-3) var(--space-4);
		/* The words sit on a window colour, so they read on each computer. */
		color: var(--text);
		background: var(--win);
	}

	.title__boot {
		display: grid;
		justify-self: start;
		color: var(--muted);
		font-family: 'DM Mono', monospace;
		font-size: var(--text-small);
		line-height: 1.5;
	}

	.title__boot span {
		overflow: hidden;
		white-space: nowrap;
		animation: print 0.4s steps(20) both;
	}

	.title__boot span:nth-child(2) {
		animation-delay: 0.3s;
	}

	.title__boot span:nth-child(3) {
		animation-delay: 0.6s;
	}

	.title__logo {
		position: relative;
		padding: var(--space-2) var(--space-5);
	}

	.title__bug {
		position: absolute;
		right: -6px;
		top: -6px;
		width: 56px;
		height: 56px;
		animation: prowl 5s ease-in-out infinite;
	}

	/* Battery saver: the bug waits on the logo. It can still be squashed. */
	:global([data-battery-saver]) .title__bug {
		animation: none;
	}

	.title__tagline {
		max-width: 30ch;
		font-size: var(--text-large);
		font-weight: 500;
		text-align: center;
	}

	.title__note {
		max-width: 36ch;
		color: var(--muted);
		font-size: var(--text-small);
		text-align: center;
	}

	.title__menu {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-3);
		width: min(100%, 22rem);
	}

	.title__continue,
	.title__new,
	.title__wide {
		grid-column: 1 / -1;
	}

	.title__continue {
		flex-direction: column;
		gap: 0;
		min-height: 60px;
		font-size: var(--text-title);
	}

	.title__save {
		font-family: var(--font-body);
		font-size: var(--text-small);
		font-weight: 500;
	}

	.title__back {
		display: inline-flex;
		align-items: center;
		min-height: var(--tap-size);
		font-size: var(--text-body);
	}

	.title-foot {
		width: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.25rem;
	}

	/* A short screen keeps the menu, and drops the boot lines. */
	@container (max-height: 660px) {
		.title__boot {
			display: none;
		}
	}

	.title__team {
		width: 100%;
		height: clamp(48px, 12cqh, 130px);
		overflow: hidden;
		background: var(--art-wall);
	}

	@keyframes print {
		from {
			width: 0;
		}
	}

	@keyframes prowl {
		0%,
		100% {
			translate: 0 0;
			rotate: -30deg;
		}
		30% {
			translate: -22px 14px;
			rotate: -100deg;
		}
		60% {
			translate: 4px 30px;
			rotate: 40deg;
		}
	}
</style>
