<script lang="ts">
	// Names: one column for each suit.
	import { SUITS } from '../core/deck.ts';
	import type { TableId } from '../core/tables.ts';
	import { TABLES } from '../core/tables.ts';
	import SuitMark from '../ui/SuitMark.svelte';

	let { id, title }: { id: TableId; title: string } = $props();
</script>

<table class="tbl names">
	<caption>{title}</caption>
	<thead>
		<tr>
			<th scope="col">Rank</th>
			{#each SUITS as s (s)}
				<th scope="col"><SuitMark suit={s} /></th>
			{/each}
		</tr>
	</thead>
	<tbody>
		{#each TABLES[id].rows as row, r (r)}
			<tr>
				<th scope="row"><span class="rank">{row[0]}</span></th>
				{#each row.slice(1) as c, i (i)}
					<td>{c}</td>
				{/each}
			</tr>
		{/each}
	</tbody>
</table>
