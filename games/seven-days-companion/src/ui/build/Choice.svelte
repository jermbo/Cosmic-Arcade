<script lang="ts" generics="Value extends string | number | boolean">
	// A few choices next to each other. In a strip, they are chips in one row that scrolls.
	import Icon from '../parts/Icon.svelte';
	import type { IconName } from '../parts/icons.ts';

	interface Props {
		label: string;
		options: { value: Value; label: string; color?: string; icon?: IconName }[];
		value: Value;
		choose: (value: Value) => void;
		isStrip?: boolean;
	}
	const { label, options, value, choose, isStrip = false }: Props = $props();
</script>

<div class={['choice', isStrip && 'choice--strip', !isStrip && options.length > 3 && 'choice--square']} role="group" aria-label={label}>
	{#each options as option (option.value)}
		<button aria-pressed={option.value === value} onclick={() => choose(option.value)}>
			{#if option.color}<i style:background={option.color}></i>{/if}{#if option.icon}<Icon name={option.icon} size={18} />{/if}{option.label}
		</button>
	{/each}
</div>

<style>
	.choice {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: 1fr;
		gap: 0.35rem;
	}

	.choice--square {
		grid-auto-flow: row;
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}

	.choice--strip {
		display: flex;
		flex: none;
	}

	button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		min-height: 44px;
		padding: 0 0.45rem;
		border: 2px solid transparent;
		border-radius: var(--corner);
		background: var(--soft);
		font: 600 1.05rem/1 var(--head);
		cursor: pointer;
	}

	.choice--strip button {
		flex: none;
		padding: 0 0.75rem;
		white-space: nowrap;
	}

	button:hover {
		border-color: var(--mute);
	}

	button[aria-pressed='true'] {
		border-color: var(--ink);
	}

	i {
		flex: none;
		width: 16px;
		height: 16px;
		border: 1.5px solid var(--stroke);
		border-radius: 3px;
	}
</style>
