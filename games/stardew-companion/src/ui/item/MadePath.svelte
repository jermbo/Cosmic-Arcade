<script lang="ts">
	import type { Snippet } from 'svelte';
	import { itemById } from '../../core/data.ts';
	import { onlySourceOf } from '../../core/goods.ts';
	import type { Item } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import PathPanel from './PathPanel.svelte';
	import type { Step } from './PathPanel.svelte';

	/** The way from the one thing that a good is made from, through the machine, to the good. */
	let { good, source, children }: { good: Item; source: NonNullable<ReturnType<typeof onlySourceOf>>; children?: Snippet } = $props();

	const machine = $derived(itemById.get(good.machine!));
	const steps: Step[] = $derived([
		{ item: source.from, name: `${source.count > 1 ? `${source.count} ` : ''}${source.from.name}`, lines: [source.fuel && `and 1 ${source.fuel.name}`], href: link('item', source.from.id) },
		{ item: machine, icon: 'hourglass', name: machine?.name ?? 'Machine', lines: [good.machineTime], href: machine && link('item', machine.id) },
		{ item: good, name: `${good.yields ? `${good.yields} ` : ''}${good.name}`, lines: [] },
	]);
</script>

<PathPanel title="How to make it" {steps} {children} />
