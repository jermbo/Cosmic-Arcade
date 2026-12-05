<!-- The hint card: where, then why, then what. -->
<script module lang="ts">
	import type { HintView } from '../app/game.ts';
	import type { Tier } from '../core/logic.ts';
	import type { Marks } from './Board.svelte';

	export const RULES: Record<Tier, string> = {
		1: 'Each row and each column has every number once and every color once.',
		2: 'Each number + color pair is used once in the whole window. A finished pane uses up its pair.',
		3: 'Every pair has to go somewhere. If only one tile can still hold it, it goes there.',
		4: 'Any two rows trade in pairs: if row 1 has a 2 where row 3 has a 4, then row 1 has a 4 where row 3 has a 2. The same goes for columns, and for colors.',
	};

	export function marksFor(view: HintView | null, flash: number[]): Marks | null {
		if (!view) return null;
		const h = view.hint;
		if (h.kind === 'wrong') return { target: h.cell, focus: [], blockers: view.level >= 2 ? h.clashWith : [], ruled: [], flash };
		if (h.kind !== 'step') return null;
		const ex = h.ex;
		if (view.level === 1) return { target: ex.target, focus: ex.focus, blockers: [], ruled: [], flash };
		return {
			target: ex.target,
			focus: ex.focus,
			blockers: [...new Set(ex.reasons.flatMap((r) => r.cells))].filter((c) => c !== ex.target),
			ruled: ex.reasons.flatMap((r) => (r.about !== undefined ? [r.about] : [])),
			flash,
		};
	}
</script>

<script lang="ts">
	import { TIER_NAMES } from '../core/logic.ts';
	import Icon from './Icon.svelte';
	import Mozzi from './Mozzi.svelte';
	import Words from './Words.svelte';

	interface Props {
		view: HintView;
		onWhy: () => void;
		onShow: () => void;
		onClose: () => void;
		onFlash: (cells: number[]) => void;
		keys: boolean;
	}

	let { view, onWhy, onShow, onClose, onFlash, keys }: Props = $props();
	const h = $derived(view.hint);
	let ruleOpen = $state(false);
</script>

{#snippet steps()}<ol class="hint-steps" aria-label="Hint level">{#each ['Where', 'Why', 'What'] as name, i (name)}<li class={view.level > i ? 'on' : ''}>{name}</li>{/each}</ol>{/snippet}
{#snippet close()}<button class="icon-btn" onclick={onClose} aria-label="Close hint"><Icon name="close" size={18} /></button>{/snippet}

{#if h.kind === 'done' || h.kind === 'stuck'}
	<section class="hint card" aria-live="polite">
		<header><Mozzi mood="happy" size={40} /><b>Hint</b>{@render close()}</header>
		<p>{h.kind === 'done' ? 'Every pane is in. Nice work!' : 'No step found. This should never happen; try Undo.'}</p>
	</section>
{:else if h.kind === 'wrong'}
	{@const w = h}
	<section class="hint card hint-wrong" aria-live="polite">
		<header>{#key view.level}<Mozzi mood="talk" size={40} />{/key}{@render steps()}{@render close()}</header>
		<p class="hint-lead"><Words s={w.where} /></p>
		{#if view.level >= 2}
			<ul class="reasons">
				{#each w.why as s}
					<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
					<li onpointerenter={() => onFlash(w.clashWith)} onpointerleave={() => onFlash([])}><span><Words {s} /></span></li>
				{/each}
			</ul>
		{/if}
		<div class="hint-actions">{#if view.level < 2}<button class="btn" onclick={onWhy}>Why? {#if keys}<kbd>H</kbd>{/if}</button>{/if}<button class="btn btn-main" onclick={onShow}>Take it off</button></div>
	</section>
{:else if h.kind === 'step'}
	{@const ex = h.ex}
	<section class="hint card" aria-live="polite">
		<header>{#key view.level}<Mozzi mood="talk" size={40} />{/key}{@render steps()}{@render close()}</header>
		<p class="hint-lead"><Words s={ex.where} /></p>
		{#if view.level >= 2}
			<button class="rule-tag" onclick={() => (ruleOpen = !ruleOpen)} aria-expanded={ruleOpen}>Rule: <b>{TIER_NAMES[ex.tier]}</b> <span aria-hidden="true">{ruleOpen ? '−' : '+'}</span></button>
			{#if ruleOpen}<p class="rule-text">{RULES[ex.tier]}</p>{/if}
			<p class="hint-q"><Words s={ex.question} /></p>
			<ul class="reasons">
				{#each ex.reasons as r}
					<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
					<li
						onpointerenter={() => onFlash([...r.cells, ...(r.about !== undefined ? [r.about] : [])])}
						onpointerleave={() => onFlash([])}
						onclick={() => onFlash([...r.cells, ...(r.about !== undefined ? [r.about] : [])])}
					><span class="x" aria-hidden="true">✕</span><span><Words s={r.says} /></span></li>
				{/each}
			</ul>
			<p class="hint-answer"><Words s={ex.answer} /></p>
		{/if}
		<div class="hint-actions">{#if view.level < 2}<button class="btn" onclick={onWhy}>Why? {#if keys}<kbd>H</kbd>{/if}</button>{/if}<button class="btn btn-main" onclick={onShow}>{view.level < 2 ? 'Just show me' : 'Glue it in'} {#if keys && view.level >= 2}<kbd>H</kbd>{/if}</button></div>
	</section>
{/if}
