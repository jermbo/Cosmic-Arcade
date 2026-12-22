<script lang="ts">
	// A card table as a ruled list, with the rank on a tiny card.
	import type { TableId } from '../core/tables.ts';
	import { TABLES } from '../core/tables.ts';
	import Line from '../ui/Line.svelte';

	let { id, title, labels, className }: { id: TableId; title?: string; labels?: string[]; className?: string } = $props();
	const table = $derived(TABLES[id]);
	const italic = $derived(table.italic ?? []);
	const names = $derived(labels ?? table.head);
</script>

<table class="tbl{className ? ` ${className}` : ''}">
	{#if title}
		<caption>{title}</caption>
	{/if}
	<thead>
		<tr>
			{#each names as h, i (i)}
				<th scope="col"><Line text={h} /></th>
			{/each}
		</tr>
	</thead>
	<tbody>
		{#each table.rows as row, r (r)}
			<tr>
				<th scope="row"><span class="rank">{row[0]}</span></th>
				{#each row.slice(1) as cell, i (i)}
					<td class={italic.includes(i + 1) ? 'aside' : undefined}>{cell}</td>
				{/each}
			</tr>
		{/each}
	</tbody>
</table>
