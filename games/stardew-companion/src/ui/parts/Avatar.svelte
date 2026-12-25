<script lang="ts">
	import type { Villager } from '../../core/types.ts';

	let { villager, size = '2.5rem' }: { villager: Villager; size?: string } = $props();
</script>

<!-- The first letter, on the color of the season they were born in. -->
<span class="avatar" aria-hidden="true" style:--size={size} style:--tone="var(--{villager.birthday?.season ?? 'spring'})">{villager.name[0]}</span>

<style>
	.avatar {
		flex: none;
		display: grid;
		place-items: center;
		width: var(--size);
		height: var(--size);
		background: var(--tone);
		color: #3a2312;
		font: 600 calc(var(--size) * 0.6) / 1 var(--font-title);
		box-shadow:
			inset 0 0 0 2px #2b1a12,
			inset 0 4px #ffffff80;
	}
</style>
