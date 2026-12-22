<!-- A board in the lab: dots, and lines when an answer shows. Taps go to onTap (the maker). -->
<script lang="ts">
	import type { SaveData } from '../app/save.ts';
	import type { Pair, Puzzle } from '../core/types.ts';
	import Board from './Board.svelte';

	interface LabBoardProps {
		data: SaveData;
		size: number;
		pairs: Pair[];
		/** The lines to show, or null for dots only. */
		lines?: number[][] | null;
		flags?: number[];
		lones?: number[];
		onTap?: (cell: number) => void;
		label: string;
		className?: string;
	}

	let { data, size, pairs, lines = null, flags = [], lones = [], onTap, label, className }: LabBoardProps = $props();

	const p: Puzzle = $derived({ id: 'lab', seed: 0, level: 'easy', w: size, h: size, pairs, solution: [] });
	const paths = $derived(lines ?? pairs.map(() => []));
	const linked = $derived(pairs.map(() => !!lines));
</script>

<Board
	puzzle={p}
	{paths}
	lineLook={data.looks.line}
	dotLook={data.looks.dot}
	marks={data.settings.dotMarks}
	tint={data.settings.fillTint}
	drawing={-1}
	{linked}
	{flags}
	{lones}
	onDown={onTap}
	className={`lab-board ${className ?? ''}`}
	{label}
/>
