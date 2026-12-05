<!-- The board: a clay tray of soft dips, with a pebble in each played square. -->
<script module lang="ts">
	/** The last move, for the drop, the ripple and the rolling flips. */
	export interface MoveAnim {
		id: number;
		placed: number;
		/** Each flipped square and when it turns, in ms. */
		flips: Map<number, number>;
	}

	export interface Floater {
		id: number;
		at: number;
		text: string;
	}

	const sideName = (s: number) => (s === 1 ? 'dark pebble' : 'light pebble');

	/** The delay for each flip: they roll out from the new pebble, one ring at a time. */
	export function flipDelays(n: number, placed: number, flips: number[]): Map<number, number> {
		const r0 = Math.floor(placed / n);
		const c0 = placed % n;
		return new Map(flips.map((j) => [j, 80 + (Math.max(Math.abs(Math.floor(j / n) - r0), Math.abs((j % n) - c0)) - 1) * 75]));
	}
</script>

<script lang="ts">
	import type { Side } from '../core/rules.ts';
	import { squareName } from '../core/rules.ts';
	import Stone from './Stone.svelte';

	interface BoardProps {
		n: number;
		cells: number[];
		last: number;
		/** The squares the side to move can play. */
		legal: Set<number>;
		/** Show a dot on each legal square (the Move dots setting). */
		dots: boolean;
		hint: number;
		anim: MoveAnim | null;
		floaters: Floater[];
		shake: { at: number; id: number } | null;
		calm: boolean;
		/** Taps do nothing (the bot's turn, or the game is over). */
		locked: boolean;
		stoneLook: string;
		onTap: (i: number) => void;
		label: string;
	}

	let p: BoardProps = $props();
	const buttons: (HTMLButtonElement | null)[] = [];
	const middle = () => Math.floor(p.n / 2 - 1) * p.n + p.n / 2 - 1;
	let focus = $state(middle());

	/** The pebble in a square, if there is one. */
	const wrap = (i: number) => buttons[i]?.querySelector<HTMLSpanElement>(':scope > .stone-wrap');

	// A small hop as each pebble turns over.
	$effect(() => {
		const anim = p.anim;
		if (!anim || p.calm) return;
		// The new pebble drops in.
		wrap(anim.placed)?.animate(
			[
				{ transform: 'translateY(-30%) scale(1.25)', opacity: 0 },
				{ transform: 'translateY(4%) scale(0.96)', opacity: 1, offset: 0.7 },
				{ transform: 'translateY(0) scale(1)', opacity: 1 },
			],
			{ duration: 320, easing: 'cubic-bezier(.3,.7,.4,1)' },
		);
		for (const [j, delay] of anim.flips) {
			wrap(j)?.animate(
				[
					{ transform: 'translateY(0) scale(1)' },
					{ transform: 'translateY(-14%) scale(1.12)', offset: 0.45 },
					{ transform: 'translateY(0) scale(1)' },
				],
				{ duration: 460, delay, easing: 'cubic-bezier(.3,.7,.4,1)' },
			);
		}
	});

	const onKey = (e: KeyboardEvent, i: number) => {
		const n = p.n;
		const r = Math.floor(i / n);
		const c = i % n;
		const go: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
		const d = go[e.key];
		if (!d) return;
		e.preventDefault();
		e.stopPropagation();
		const nr = Math.min(n - 1, Math.max(0, r + d[0]));
		const nc = Math.min(n - 1, Math.max(0, c + d[1]));
		const j = nr * n + nc;
		focus = j;
		buttons[j]?.focus();
	};
</script>

<div class={`board stones-${p.stoneLook}${p.locked ? ' locked' : ''}`} style:--n={p.n} role="grid" aria-label={p.label}>
	{#each { length: p.n }, r (r)}
		<div class="board-row" role="row">
			{#each { length: p.n }, c (c)}
				{@const i = r * p.n + c}
				{@const v = p.cells[i]}
				{@const legal = p.legal.has(i)}
				{@const flipDelay = p.anim?.flips.get(i)}
				{@const isNew = p.anim?.placed === i}
				{@const shaking = p.shake?.at === i}
				{@const label = `${squareName(p.n, i)}, ${v ? sideName(v) : legal ? 'empty, you can play here' : 'empty'}${i === p.last ? ', last move' : ''}${i === p.hint ? ', hint' : ''}`}
				<button
					bind:this={buttons[i]}
					type="button"
					role="gridcell"
					class={`cell${legal && p.dots && !p.locked ? ' can' : ''}${shaking ? ' shake' : ''}`}
					data-shake={shaking ? p.shake!.id : undefined}
					tabindex={i === focus ? 0 : -1}
					aria-label={label}
					onfocus={() => (focus = i)}
					onkeydown={(e) => onKey(e, i)}
					onclick={() => p.onTap(i)}
					><span class="dip"></span>{#if v !== 0}<span class="stone-wrap"><Stone side={v as Side} delay={flipDelay ?? 0} />{#if i === p.last}<span class="last-mark"></span>{/if}</span
						>{/if}{#if isNew && !p.calm}{#key p.anim!.id}<span class="ripple"></span>{/key}{/if}{#if i === p.hint}<span class="hint-ring"></span>{/if}</button
				>
			{/each}
		</div>
	{/each}
	<div class="floaters" aria-hidden="true">
		{#each p.floaters as f (f.id)}
			<span class="floater" style:left={`${(((f.at % p.n) + 0.5) / p.n) * 100}%`} style:top={`${((Math.floor(f.at / p.n) + 0.5) / p.n) * 100}%`}>{f.text}</span>
		{/each}
	</div>
</div>
