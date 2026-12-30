<script lang="ts" module>
	import type { IconName } from '../../art/icons.ts';
	import type { Animal, Building, Item } from '../../core/types.ts';

	/** One step: a picture of an item, an animal, a building or an icon, a name, and small lines under it. */
	export type Step = { item?: Item; animal?: Animal; building?: Building; icon?: IconName; name: string; lines: (string | undefined)[]; href?: string };
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import AnimalPicture from '../parts/AnimalPicture.svelte';
	import BuildingPicture from '../parts/BuildingPicture.svelte';
	import ItemPicture from '../parts/ItemPicture.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';

	/** The way to a thing in three steps, with an arrow between them. `children` go under the steps. */
	let { title, steps, children }: { title: string; steps: Step[]; children?: Snippet } = $props();
</script>

<section class="panel panel--padded path">
	<h2>{title}</h2>
	<ol class="path__steps">
		{#each steps as { item, animal, building, icon, name, lines, href }, at (at)}
			<li class="path__step">
				<svelte:element this={href ? 'a' : 'div'} class="path__thing" {href}>
					<span data-part={href && 'picture'}>
						{#if item}<ItemPicture {item} />{:else if animal}<AnimalPicture {animal} />{:else if building}<BuildingPicture {building} />{:else if icon}<PixelIcon name={icon} size={32} />{/if}
					</span>
					<strong data-part={href && 'name'}>{name}</strong>
				</svelte:element>
				{#each lines.filter(Boolean) as line (line)}<span class="soft small">{line}</span>{/each}
			</li>
		{/each}
	</ol>
	{@render children?.()}
</section>

<style>
	.path {
		display: grid;
		gap: 0.7rem;
	}

	.path__steps {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 1.1rem;
	}

	.path__step {
		position: relative;
		display: grid;
		align-content: start;
		justify-items: center;
		gap: 0.15rem;
		line-height: 1.3;
		text-align: center;
		overflow-wrap: anywhere;
	}

	.path__thing {
		display: grid;
		justify-items: center;
		gap: 0.15rem;
		color: inherit;
	}

	/* An arrow to the next step. */
	.path__step:not(:last-child)::after {
		content: '';
		position: absolute;
		top: 0.55rem;
		inset-inline-end: -0.95rem;
		width: 0.8rem;
		height: 0.9rem;
		background: var(--ink-soft);
		clip-path: polygon(0 35%, 50% 35%, 50% 0, 100% 50%, 50% 100%, 50% 65%, 0 65%);
	}
</style>
