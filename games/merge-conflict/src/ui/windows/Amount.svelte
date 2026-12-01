<script lang="ts" module>
	export type BuyAmount = 1 | 10 | 'max';
</script>

<script lang="ts">
	import { TEXT } from '#config/words/screens.ts';

	let { value = $bindable(), label }: { value: BuyAmount; label: string } = $props();

	const options: BuyAmount[] = [1, 10, 'max'];
</script>

<div class="segmented" role="group" aria-label={label}>
	{#each options as option (option)}
		<button type="button" class="segmented__option" aria-pressed={value === option} onclick={() => (value = option)}>
			{option === 'max' ? TEXT.team.max : `×${option}`}
		</button>
	{/each}
</div>
