<!--
	A harbor: a 10×10 tray of water with boats, lanterns (hits), ripple rings (misses)
	and charm notes. Used for placement, for the rival's harbor and for your own.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { Paint } from '../app/shop.ts';
	import type { Placed, ShipId } from '../core/rules.ts';
	import { CELLS, HIT, MISS, N, around, cellName, colOf, rowCells, rowName, rowOf } from '../core/rules.ts';
	import Boat from './Boat.svelte';
	import Icon from './Icon.svelte';
	import type { Box, Fresh, HarborBoat } from './harbor.ts';
	import { atStyle, boatBox, boxStyle } from './harbor.ts';

	interface HarborProps {
		size: 'big' | 'small' | 'place';
		label: string;
		boats: HarborBoat[];
		/** UNKNOWN, MISS or HIT per cell. Missing for placement. */
		shots?: number[];
		ripples?: number[];
		/** Cells shaded as proven empty (a ripple of 0). */
		clear?: Set<number>;
		peeks?: { i: number; ship: boolean }[];
		rows?: { row: number; total: number }[];
		/** Cells to light up: a Flare area, a Gull row or a placement preview. */
		aim?: { cells: number[]; tone: 'aim' | 'ok' | 'bad' };
		fresh?: Fresh | null;
		/** Bubbles over a boat that just sank. */
		sinking?: { id: number; cells: number[] } | null;
		paint: Paint;
		/** Taps on cells. Leave out for a harbor you can't tap. */
		onCell?: (i: number) => void;
		onHover?: (i: number | null) => void;
		onBoatDown?: (e: PointerEvent & { currentTarget: HTMLElement }, p: Placed) => void;
		locked?: boolean;
		shake?: { at: number; id: number } | null;
		/** The grid box (the harbor's inner square), for a parent that measures it. */
		gridEl?: HTMLDivElement | null;
		calm: boolean;
		hidden?: ShipId | null;
		/** Placement: a round turn button on each boat (a tap on the boat turns it). */
		turnBadges?: boolean;
		/** The rival's aim circle, gliding to its target before a shot. */
		reticle?: { box: Box; id: number } | null;
		/** A Spyglass lens: a plus of light over the cells it sees. */
		spy?: { i: number; id: number } | null;
		/** A Gull's shadow gliding across a row. */
		gull?: { row: number; id: number } | null;
		/** Placement: a ring spreads under a boat that was just put down. */
		landed?: { ship: ShipId; id: number } | null;
	}

	let { gridEl = $bindable(null), ...p }: HarborProps = $props();

	let focus = $state(44);
	const tappable = $derived(!!p.onCell);
	const aimSet = $derived(new Set(p.aim?.cells ?? []));
	const peekAt = $derived(new Map((p.peeks ?? []).map((x) => [x.i, x.ship])));
	let lastBox: Box | null = null;
	// The effects below re-run only when these change to a new value, not on every parent update.
	const fresh = $derived(p.fresh);
	const reticleNow = $derived(p.reticle);
	const calmNow = $derived(p.calm);

	/** The cell elements, in order. */
	const cellEls = () => [...(gridEl?.querySelectorAll<HTMLElement>(':scope > .cells .cell') ?? [])];

	// A shot: each lantern flies in an arc from the shooter's side, then lands. A hit's
	// lantern drops in and glows. A miss sends a soft pulse through the 8 cells its
	// ripple counts.
	$effect(() => {
		const f = fresh;
		const calm = calmNow;
		untrack(() => {
			if (!f || calm || !gridEl) return;
			// The cast lanterns are in the order of f.cells; the hit lanterns in cell order.
			const castList = [...gridEl.querySelectorAll<HTMLElement>(':scope > .casts > .cast')];
			const casts = new Map<number, HTMLElement>();
			[...f.cells.keys()].forEach((i, k) => castList[k] && casts.set(i, castList[k]));
			const lanternList = [...gridEl.querySelectorAll<HTMLElement>(':scope > .lanterns > .lantern-slot > .lantern')];
			const lanterns = new Map<number, HTMLElement>();
			let n = 0;
			(p.shots ?? []).forEach((s, i) => {
				if (s === HIT && lanternList[n]) lanterns.set(i, lanternList[n++]);
			});
			const cells = cellEls();
			for (const [i, land] of f.cells) {
				const r = rowOf(i);
				const c = colOf(i);
				const fly = casts.get(i);
				if (fly && f.cast) {
					const dx = (4.5 - c) * 100;
					const dy = ((f.from === 'below' ? 10.6 : -1.6) - r) * 100;
					const lift = 140 + Math.abs(dy) * 0.18;
					fly.animate(
						[
							{ transform: `translate(${dx}%, ${dy}%) scale(0.5)`, opacity: 0 },
							{ opacity: 1, offset: 0.12 },
							{ transform: `translate(${dx * 0.45}%, ${dy * 0.45 - lift}%) scale(1.2)`, offset: 0.55 },
							{ transform: 'translate(0, 0) scale(0.95)', opacity: 1, offset: 0.93 },
							{ transform: 'translate(0, 0) scale(0.6)', opacity: 0 },
						],
						{ duration: f.cast, delay: land - f.cast, easing: 'cubic-bezier(.35,.1,.45,1)', fill: 'both' },
					);
				}
				lanterns.get(i)?.animate(
					[
						{ transform: 'translateY(-40%) scale(1.4)', opacity: 0 },
						{ transform: 'translateY(6%) scale(0.95)', opacity: 1, offset: 0.7 },
						{ transform: 'translateY(0) scale(1)', opacity: 1 },
					],
					{ duration: 380, delay: land, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' },
				);
				if (p.shots?.[i] === MISS)
					for (const j of around(i))
						cells[j]?.querySelector('.well')?.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.5)', offset: 0.3 }, { filter: 'brightness(1)' }], {
							duration: 900,
							delay: land + 90,
							easing: 'ease-out',
						});
			}
		});
	});

	// The rival's aim circle glides from where it last was to its new target.
	$effect(() => {
		const box = reticleNow?.box;
		const calm = calmNow;
		untrack(() => {
			const el = gridEl?.querySelector<HTMLElement>(':scope > .reticle');
			if (!el || !box) return;
			const from = lastBox ?? { r: 4.5, c: 4.5, w: 1, h: 1 };
			lastBox = box;
			if (calm) return;
			const s = (b: Box) => ({ left: `${b.c * 10}%`, top: `${b.r * 10}%`, width: `${b.w * 10}%`, height: `${b.h * 10}%` });
			el.animate([{ ...s(from), opacity: 0.4 }, { ...s(box), opacity: 1 }], { duration: 650, easing: 'cubic-bezier(.45,0,.25,1)' });
			el.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.86)' }, { transform: 'scale(1)' }], { duration: 300, delay: 650, easing: 'ease-out' });
		});
	});

	// Gull rows: how many boat cells are still unfound in each counted row.
	const gullRows = $derived((p.rows ?? []).map((r) => ({ ...r, left: Math.max(0, r.total - rowCells(r.row).filter((i) => p.shots?.[i] === HIT).length) })));

	// When a boat surfaces after it sinks, it waits for the last lantern to land.
	const sinkDelay = $derived(p.fresh && !p.calm ? Math.max(...p.fresh.cells.values()) + 250 : 0);

	const onKey = (e: KeyboardEvent, i: number) => {
		const go: Record<string, number> = { ArrowUp: -N, ArrowDown: N, ArrowLeft: -1, ArrowRight: 1 };
		const d = go[e.key];
		if (d === undefined) return;
		e.preventDefault();
		e.stopPropagation();
		let j = i + d;
		if (j < 0 || j >= CELLS || (Math.abs(d) === 1 && rowOf(j) !== rowOf(i))) j = i;
		focus = j;
		cellEls()[j]?.focus();
	};

	const describe = (i: number) => {
		const shot = p.shots?.[i] ?? 0;
		const parts = [cellName(i)];
		if (shot === HIT) parts.push('hit');
		else if (shot === MISS) parts.push(`miss, ripple ${p.ripples?.[i] ?? 0}`);
		else if (peekAt.has(i)) parts.push(peekAt.get(i) ? 'Spyglass saw a boat' : 'Spyglass saw water');
		else if (p.clear?.has(i)) parts.push('clear water');
		else parts.push('water');
		return parts.join(', ');
	};

	const cellClass = (i: number) => {
		const shot = p.shots?.[i] ?? 0;
		return [
			'cell',
			shot === MISS ? 'miss' : '',
			shot === HIT ? 'hit' : '',
			!shot && p.clear?.has(i) ? 'clear' : '',
			aimSet.has(i) ? `aim-${p.aim!.tone}` : '',
			p.shake?.at === i ? 'shake' : '',
		]
			.filter(Boolean)
			.join(' ');
	};

	const spyRow = (i: number): Box => ({ r: rowOf(i), c: Math.max(0, colOf(i) - 1), w: Math.min(N - 1, colOf(i) + 1) - Math.max(0, colOf(i) - 1) + 1, h: 1 });
	const spyCol = (i: number): Box => ({ r: Math.max(0, rowOf(i) - 1), c: colOf(i), w: 1, h: Math.min(N - 1, rowOf(i) + 1) - Math.max(0, rowOf(i) - 1) + 1 });

	const range = Array.from({ length: N }, (_, k) => k);
</script>

{#snippet inner(i: number)}
	{@const shot = p.shots?.[i] ?? 0}
	{@const peek = peekAt.get(i)}
	{@const ripple = shot === MISS ? (p.ripples?.[i] ?? 0) : -1}
	{@const delay = p.fresh?.cells.get(i)}
	<span class="well"></span>{#if ripple >= 0}{#key delay !== undefined ? `f${p.fresh!.id}` : 'r'}<span class={`ripple-mark r${Math.min(ripple, 4)}`} style="--d: {delay ?? 0}ms"><span class="ring"></span>{#if delay !== undefined && !p.calm}<span class="ring wave"></span>{/if}<b>{ripple}</b></span>{/key}{/if}{#if !shot && peek !== undefined}<span class={`peek ${peek ? 'ship' : 'water'}`}></span>{/if}
{/snippet}

<div class={`harbor ${p.size}${p.locked ? ' locked' : ''}${tappable ? ' tappable' : ''}`}>
	<div class="harbor-in" bind:this={gridEl}>
		<div class="cells" role="grid" aria-label={p.label}>
			{#each range as r (r)}
				<div class="cell-row" role="row">
					{#each range as c (c)}
						{@const i = r * N + c}
						{#if tappable}
							<button
								type="button"
								role="gridcell"
								class={cellClass(i)}
								tabindex={i === focus ? 0 : -1}
								aria-label={describe(i)}
								onfocus={() => (focus = i)}
								onkeydown={(e) => onKey(e, i)}
								onclick={() => p.onCell!(i)}
								onpointerenter={(e) => e.pointerType === 'mouse' && p.onHover?.(i)}
								onpointerleave={(e) => e.pointerType === 'mouse' && p.onHover?.(null)}
							>{@render inner(i)}</button>
						{:else}
							<span role="gridcell" class={cellClass(i)} aria-label={describe(i)}>{@render inner(i)}</span>
						{/if}
					{/each}
				</div>
			{/each}
		</div>

		{#if p.fresh?.area && !p.calm}
			{#key p.fresh.id}
				<span class="flare-glow" style={boxStyle(p.fresh.area)}></span>
			{/key}
		{/if}

		{#each gullRows as r (r.row)}
			<span class={`gull-row${r.left ? '' : ' done'}`} style="top: {r.row * 10}%" aria-hidden="true"></span>
		{/each}

		<div class="boats" style="--sd: {sinkDelay}ms">
			{#each p.boats as boat (boat.p.id)}
				{@const b = boat.p}
				{@const state = boat.state}
				{#if b.id !== p.hidden}
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<div
						class={`boat-slot ${state}${p.onBoatDown ? ' grabbable' : ''}`}
						data-boat={b.id}
						style={boatBox(b)}
						onpointerdown={p.onBoatDown ? (e) => p.onBoatDown!(e, b) : undefined}
					>
						<Boat id={b.id} dir={b.dir} paint={p.paint} {state} />
						{#if p.landed?.ship === b.id && !p.calm}
							{#key p.landed.id}
								<span class="land-ring"></span>
							{/key}
						{/if}
						{#if p.turnBadges}
							<span class="turn-badge" aria-hidden="true">
								<Icon name="turn" size={14} />
							</span>
						{/if}
					</div>
				{/if}
			{/each}
		</div>

		<div class="lanterns" aria-hidden="true">
			{#each p.shots ?? [] as s, i (i)}
				{#if s === HIT}
					<span class="lantern-slot" style={atStyle(i)}>
						<span class="lantern">
							<span class="glow"></span>
							<span class="flame"></span>
						</span>
					</span>
				{/if}
			{/each}
			{#if p.sinking && !p.calm}
				{#each p.sinking.cells as i, k (`${p.sinking.id}-${i}`)}
					<span class="bubbles" style="{atStyle(i)} --d: {k * 90}ms">
						<i></i>
						<i></i>
						<i></i>
					</span>
				{/each}
			{/if}
		</div>

		{#if p.fresh && p.fresh.cast > 0 && !p.calm}
			<div class="casts" aria-hidden="true">
				{#each [...p.fresh.cells.keys()] as i (`${p.fresh.id}-${i}`)}
					<span class="cast" style={atStyle(i)}>
						<span class="lantern">
							<span class="glow"></span>
							<span class="flame"></span>
						</span>
					</span>
				{/each}
			</div>
		{/if}

		{#if p.spy && !p.calm}
			{#key p.spy.id}
				<span class="spy-plus" aria-hidden="true">
					<span style={boxStyle(spyRow(p.spy.i))}></span>
					<span style={boxStyle(spyCol(p.spy.i))}></span>
				</span>
			{/key}
		{/if}

		{#if p.reticle}
			<span class="reticle" style={boxStyle(p.reticle.box)} aria-hidden="true"></span>
		{/if}

		{#if p.gull && !p.calm}
			{#key p.gull.id}
				<span class="gull-fly" style="top: {p.gull.row * 10}%" aria-hidden="true">
					<svg viewBox="0 0 60 24">
						<path d="M 2 14 C 12 4 22 4 30 14 C 38 4 48 4 58 14 C 48 10 40 12 30 19 C 20 12 12 10 2 14 Z" />
					</svg>
				</span>
			{/key}
		{/if}

		{#each gullRows as r (r.row)}
			<span
				class={`gull-perch${r.left ? '' : ' done'}`}
				style="top: {r.row * 10}%"
				role="note"
				aria-label={r.left ? `Row ${rowName(r.row)}: ${r.left} of ${r.total} boat cells still to find` : `Row ${rowName(r.row)}: every boat cell found`}
			>
				<svg class="perched" viewBox="0 0 40 24" aria-hidden="true">
					<path d="M 6 14 C 10 8 16 7 21 10 L 30 6 L 27 11 C 31 12 34 15 35 19 C 28 18 22 19 14 19 C 10 19 7 17 6 14 Z" class="gull-body" />
					<path d="M 15 12 C 19 9 25 9 29 13 C 24 13 19 14 15 12 Z" class="gull-wing" />
					<circle cx="12" cy="12.5" r="1.3" class="gull-eye" />
					<path d="M 6 14 L 2 15 L 6 15.6 Z" class="gull-beak" />
				</svg>
				{#key r.left}
					<span class="gull-chip">{#if r.left}{r.left}{:else}<Icon name="check" size={12} />{/if}</span>
				{/key}
			</span>
		{/each}
	</div>
</div>
