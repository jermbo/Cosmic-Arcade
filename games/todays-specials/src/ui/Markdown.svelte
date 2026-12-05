<script lang="ts">
	// Shows rulebook blocks.
	import type { Block } from '../core/rulebook.ts';
	import Line from './Line.svelte';

	let { blocks }: { blocks: Block[] } = $props();
</script>

{#each blocks as block, i (i)}
	{#if block.kind === 'heading'}
		<svelte:element this={`h${Math.min(6, Math.max(2, block.level))}`}><Line text={block.text} /></svelte:element>
	{:else if block.kind === 'para'}
		<!-- A line that starts in bold is a new line, such as the suit lists. -->
		<p>{#each block.lines as line, j (j)}<span>{#if j > 0}{#if line.startsWith('**')}<br />{:else}{' '}{/if}{/if}<Line text={line} /></span>{/each}</p>
	{:else if block.kind === 'quote'}
		<blockquote><Line text={block.text} /></blockquote>
	{:else if block.kind === 'list'}
		<svelte:element this={block.ordered ? 'ol' : 'ul'}>
			{#each block.items as item, j (j)}
				<li><Line text={item} /></li>
			{/each}
		</svelte:element>
	{:else if block.kind === 'table'}
		<table>
			<thead>
				<tr>
					{#each block.head as h, j (j)}
						<th scope="col"><Line text={h} /></th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each block.rows as row, j (j)}
					<tr>
						{#each row as cell, k (k)}
							<!-- The column's name travels with the cell, for the stacked look on a narrow screen. -->
							<td data-label={k ? block.head[k] : ''}><Line text={cell} /></td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	{:else if block.kind === 'code'}
		<pre>{block.text}</pre>
	{:else if block.kind === 'rule'}
		<hr />
	{/if}
{/each}
