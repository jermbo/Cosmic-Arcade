<!--
	The window: a 4×4 grid of tiles. Plain HTML, so the theme and tile style are
	all CSS. A screen reader reads it as a grid; arrow keys move the picked tile.
-->
<script module lang="ts">
	import { cellName, colOf, rowOf } from '../core/grid.ts';
	import type { Board as BoardData } from '../core/types.ts';
	import { COLOR_NAMES } from '../core/words.ts';

	export interface Marks {
		target: number;
		focus: number[];
		blockers: number[];
		ruled: number[];
		/** Tiles to flash (a reason the player is pointing at). */
		flash: number[];
	}

	/** Why a tile's face last changed, so it plays the right little animation. */
	export type FaceAnim = '' | 'num' | 'color' | 'full' | 'erase' | 'hint';

	export interface Face {
		bump: number;
		anim: FaceAnim;
	}

	function describe(b: BoardData, givens: BoardData, i: number, noteNum: number, noteColor: number): string {
		const n = b.num[i];
		const c = b.color[i];
		const parts = [cellName(i)];
		if (n < 0 && c < 0) parts.push('empty');
		if (n >= 0) parts.push(`${n + 1}${givens.num[i] >= 0 ? ', clue' : ''}`);
		if (c >= 0) parts.push(`${COLOR_NAMES[c]}${givens.color[i] >= 0 ? ', clue' : ''}`);
		if (n < 0 && noteNum) {
			const nums = [0, 1, 2, 3].filter((v) => noteNum & (1 << v)).map((v) => v + 1);
			if (nums.length) parts.push(`number notes ${nums.join(' ')}`);
		}
		if (c < 0 && noteColor) {
			const cols = [0, 1, 2, 3].filter((v) => noteColor & (1 << v)).map((v) => COLOR_NAMES[v]);
			if (cols.length) parts.push(`color notes ${cols.join(', ')}`);
		}
		return parts.join(', ');
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import Shape from './Shape.svelte';

	interface Props {
		board: BoardData;
		givens: BoardData;
		noteNum: number[];
		noteColor: number[];
		sel: number;
		showSel: boolean;
		clashes: Set<number>;
		helpers: boolean;
		marks: Marks | null;
		faces: Face[];
		shake: number[];
		solved: boolean;
		onTap: (cell: number) => void;
		onFocusCell: (cell: number) => void;
		children?: Snippet;
	}

	let p: Props = $props();

	const selN = $derived(p.board.num[p.sel]);
	const selC = $derived(p.board.color[p.sel]);

	function tileClass(i: number) {
		const { board, sel, marks } = p;
		const n = board.num[i];
		const c = board.color[i];
		const lockC = p.givens.color[i] >= 0;
		const isSel = p.showSel && i === sel && !p.solved;
		const peer = p.helpers && p.showSel && !p.solved && i !== sel && (rowOf(i) === rowOf(sel) || colOf(i) === colOf(sel));
		const match = p.helpers && p.showSel && !p.solved && i !== sel && selN >= 0 && n === selN;
		const matchC = p.helpers && p.showSel && !p.solved && i !== sel && selC >= 0 && c === selC;
		return [
			'tile',
			c >= 0 ? `k${c}` : 'blank',
			isSel && 'sel',
			peer && 'peer',
			match && 'match',
			matchC && 'match-c',
			p.clashes.has(i) && 'clash',
			p.shake.includes(i) && 'shake',
			lockC && 'lock-c',
			marks && marks.target === i && 'h-target',
			marks && marks.focus.includes(i) && i !== marks.target && 'h-focus',
			marks && marks.blockers.includes(i) && 'h-block',
			marks && marks.ruled.includes(i) && 'h-ruled',
			marks && marks.flash.includes(i) && 'h-flash',
		]
			.filter(Boolean)
			.join(' ');
	}
</script>

<div class="board{p.solved ? ' solved' : ''}{p.marks ? ' hinting' : ''}">
	<div class="labels cols" aria-hidden="true">{#each 'ABCD'.split('') as l (l)}<span>{l}</span>{/each}</div>
	<div class="labels rows" aria-hidden="true">{#each [1, 2, 3, 4] as l (l)}<span>{l}</span>{/each}</div>
	<div class="tiles" role="grid" aria-label="The window, 4 rows of 4 tiles">
		{#each [0, 1, 2, 3] as r (r)}
			<div role="row" class="trow">
				{#each [0, 1, 2, 3] as col (col)}
					{@const i = r * 4 + col}
					{@const n = p.board.num[i]}
					{@const c = p.board.color[i]}
					{@const lockN = p.givens.num[i] >= 0}
					{@const lockC = p.givens.color[i] >= 0}
					{@const face = p.faces[i]}
					{@const showNumNotes = n < 0 && p.noteNum[i]}
					{@const showColorNotes = c < 0 && p.noteColor[i]}
					<button
						role="gridcell"
						class={tileClass(i)}
						data-cell={i}
						tabindex={i === p.sel ? 0 : -1}
						aria-selected={i === p.sel}
						aria-label={describe(p.board, p.givens, i, p.noteNum[i], p.noteColor[i])}
						style:--d={String(r + col)}
						onpointerdown={(e) => {
							if (e.button !== 0) return;
							e.preventDefault();
							p.onTap(i);
						}}
						onkeydown={(e) => {
							if (e.key === 'Enter') p.onTap(i);
						}}
						onfocus={() => i !== p.sel && p.onFocusCell(i)}
						>{#key face.bump}<span class="face anim-{face.anim}"><span class="glass"></span>{#if n >= 0}<span class="num{lockN ? ' given' : ''}">{n + 1}</span>{/if}{#if lockC}<span class="pin" aria-hidden="true"></span>{/if}{#if c >= 0}<Shape {c} />{/if}{#if showNumNotes || showColorNotes}<span class="notes" aria-hidden="true">{#if showNumNotes}<span class="nums">{#each [0, 1, 2, 3] as v (v)}<i>{p.noteNum[i] & (1 << v) ? v + 1 : ''}</i>{/each}</span>{/if}{#if showColorNotes}<span class="cols">{#each [0, 1, 2, 3] as v (v)}<b class={p.noteColor[i] & (1 << v) ? `nd k${v}` : 'nd off'}><Shape c={v} /></b>{/each}</span>{/if}</span>{/if}</span>{/key}{#if p.marks && p.marks.ruled.includes(i)}<span class="badge ruled" aria-hidden="true">✕</span>{/if}{#if p.marks && p.marks.blockers.includes(i)}<span class="badge block" aria-hidden="true">!</span>{/if}</button
					>
				{/each}
			</div>
		{/each}
		{@render p.children?.()}
	</div>
</div>
