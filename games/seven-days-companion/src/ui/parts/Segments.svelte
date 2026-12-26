<script lang="ts" generics="Value extends string | number">
	interface Props {
		label: string;
		value: Value;
		options: { value: Value; label: string }[];
		choose: (value: Value) => void;
	}
	const { label, value, options, choose }: Props = $props();
</script>

<div class="segments" role="group" aria-label={label}>
	{#each options as option (option.value)}
		<button class="segments__button" aria-pressed={option.value === value} onclick={() => choose(option.value)}>{option.label}</button>
	{/each}
</div>

<style>
	.segments {
		display: inline-flex;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--panel);
		box-shadow: var(--lift);
		overflow: hidden;
	}

	.segments__button {
		flex: 1 1 auto;
		min-height: 40px;
		min-width: 44px;
		padding: 0.2rem 0.75rem;
		border: 0;
		background: none;
		font: 600 1.05rem/1.1 var(--head);
		cursor: pointer;
	}

	.segments__button + .segments__button {
		border-left: var(--edge);
	}

	.segments__button[aria-pressed='true'] {
		background: var(--hi);
		color: var(--hi-ink);
	}

	.segments__button:focus-visible {
		outline-offset: -3px;
	}
</style>
