<script lang="ts">
	import { BUGS } from '#config/progression/pace.ts';
	import { SNIPPETS } from '#config/words/editor.ts';
	import { TEXT } from '#config/words/screens.ts';
	import { teamSize } from '../../game/company.ts';
	import { formatNumber, formatRate } from '../../game/format.ts';
	import { launchReserve } from '../../game/team.ts';
	import { generalUpgrades } from '../../game/upgrades.ts';
	import { session } from '../../state/session.svelte.ts';
	import { pointAtTap } from '../feedback.ts';
	import Upgrade from './Upgrade.svelte';
	import Window from './Window.svelte';

	/** `crowded` puts the editor away, so the key stays clear of a card. */
	let { onminimize, crowded = false }: { onminimize?: () => void; crowded?: boolean } = $props();

	const WORDS = SNIPPETS.map((snippet) => snippet.split(' '));
	const TOTAL_WORDS = WORDS.reduce((sum, words) => sum + words.length, 0);
	const LINES_SHOWN = 4;
	const UPGRADES_SHOWN = 4;

	const game = $derived(session.game!);
	const now = $derived(session.rates!);
	const upgrades = $derived(generalUpgrades(game).slice(0, UPGRADES_SHOWN));
	const reserve = $derived(game.managers.shipper ? launchReserve(game) : null);
	const lines = $derived(typed(game.stats.taps));

	let pressed = $state(false);

	/** The last few lines of code, with one more word for each tap. */
	function typed(taps: number): { number: number; text: string }[] {
		const rounds = Math.floor(taps / TOTAL_WORDS);
		let left = taps % TOTAL_WORDS;
		const shown: { number: number; text: string }[] = [];
		let number = rounds * WORDS.length;
		for (const words of WORDS) {
			number += 1;
			shown.push({ number, text: words.slice(0, left).join(' ') });
			if (left < words.length) break;
			left -= words.length;
		}
		return shown.slice(-LINES_SHOWN);
	}

	function press(event: PointerEvent): void {
		pressed = true;
		pointAtTap(event.clientX, event.clientY);
		session.tapKey();
	}

	// A keyboard makes a click with no pointer. A finger already counted on the way down.
	function click(event: MouseEvent): void {
		if (event.detail === 0) session.tapKey();
	}

	// A key that is held down must not type by itself.
	function blockRepeat(event: KeyboardEvent): void {
		if (event.repeat) event.preventDefault();
	}
</script>

<Window title={TEXT.code.heading} icon="code" name="code" {onminimize}>
	<div class={['code', crowded && 'code--crowded']}>
		<ol class="code__editor" aria-hidden="true">
			{#if game.stats.taps === 0}
				<li class="code__line" data-line="1">{TEXT.code.empty}<span class="code__caret"></span></li>
			{/if}
			{#each game.stats.taps === 0 ? [] : lines as line (line.number)}
				<li class="code__line" data-line={line.number}>{line.text}<span class="code__caret"></span></li>
			{/each}
		</ol>

		<button
			type="button"
			class={['key', pressed && 'key--down']}
			data-tutorial="key"
			onpointerdown={press}
			onpointerup={() => (pressed = false)}
			onpointerleave={() => (pressed = false)}
			onpointercancel={() => (pressed = false)}
			onclick={click}
			onkeydown={blockRepeat}
		>
			<span class="key__cap">
				<span class="key__label">{TEXT.code.key}</span>
				<span class="key__amount">{TEXT.code.perTap(formatNumber(Math.max(1, now.tap)))}</span>
			</span>
		</button>

		<div class="meter-row">
			<div class="meter" role="meter" aria-label={TEXT.code.flow} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(game.flow * 100)}>
				<div class="meter__fill meter__fill--code" style:transform={`scaleX(${game.flow})`}></div>
			</div>
			<span>{TEXT.code.flow} ×{(1 + game.flow).toFixed(1)}</span>
		</div>

		<p class="code__note">{teamSize(game) === 0 ? TEXT.code.noTeam : TEXT.code.team(formatRate(now.code))}</p>
		{#if teamSize(game) >= BUGS.startTeam}
			<p class="code__note">{TEXT.code.bugsNote}</p>
		{/if}
		{#if reserve}
			<p class="code__note">{TEXT.code.saving(reserve.product.name, formatNumber(reserve.code))}</p>
		{/if}

		<h3 class="section-title">{TEXT.code.upgrades}</h3>
		{#each upgrades as upgrade (upgrade.id)}
			<Upgrade {upgrade} money={game.money} onbuy={session.buyUpgrade} />
		{:else}
			<p class="code__note">{TEXT.code.noUpgrades}</p>
		{/each}
	</div>
</Window>

<style>
	.code {
		display: grid;
		gap: var(--space-2);
		align-content: start;
	}

	.code__editor {
		display: grid;
		align-content: end;
		height: 5.8em;
		padding: var(--space-1) var(--space-2);
		overflow: hidden;
		border: var(--line-w) solid var(--line-soft);
		border-radius: var(--radius-small);
		background: #120f1f;
		color: #9ff2da;
		font-family: 'DM Mono', monospace;
		font-size: var(--text-small);
		line-height: 1.35em;
	}

	.code--crowded .code__editor {
		display: none;
	}

	.code--crowded .key__cap {
		min-height: 80px;
	}

	.code__line {
		overflow: hidden;
		white-space: nowrap;
	}

	.code__line::before {
		content: attr(data-line);
		display: inline-block;
		width: 2.4em;
		color: #6f6890;
	}

	.code__caret {
		display: none;
		width: 0.55em;
		height: 1em;
		margin-inline-start: 2px;
		background: currentColor;
		vertical-align: -0.15em;
		animation: caret 1s steps(2) infinite;
	}

	.code__line:last-child .code__caret {
		display: inline-block;
	}

	.key {
		display: block;
		width: 100%;
		padding: 0 0 10px;
		border-radius: calc(var(--radius) + 6px);
		background: var(--line);
		touch-action: none;
	}

	.key__cap {
		display: grid;
		place-content: center;
		justify-items: center;
		min-height: clamp(80px, 22cqi, 120px);
		border: var(--line-w) solid var(--line);
		border-radius: calc(var(--radius) + 6px);
		background: var(--gloss), var(--accent);
		color: var(--on-accent);
		translate: 0 -2px;
		transition: translate 60ms;
	}

	.key--down .key__cap,
	.key:active .key__cap {
		translate: 0 8px;
		filter: brightness(0.94);
	}

	.key__label {
		font-family: var(--font-display);
		font-size: clamp(1.5rem, 9cqi, 2.25rem);
		font-weight: var(--display-weight);
		line-height: 1.1;
	}

	.key__amount {
		font-family: var(--font-number);
		font-size: var(--text-large);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	.code__note {
		color: var(--muted);
		font-size: var(--text-small);
	}

	@keyframes caret {
		50% {
			opacity: 0;
		}
	}
</style>
