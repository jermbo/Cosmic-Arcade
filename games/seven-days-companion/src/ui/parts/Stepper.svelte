<script lang="ts">
	import Icon from './Icon.svelte';

	interface Props {
		label: string;
		value: string | number;
		less: () => void;
		more: () => void;
		canLess?: boolean;
		canMore?: boolean;
		/** Up and down, for the layers: more is on top. */
		isTall?: boolean;
	}
	const { label, value, less, more, canLess = true, canMore = true, isTall = false }: Props = $props();
</script>

<div class={['stepper', isTall && 'stepper--tall']} role="group" aria-label={label}>
	<button class="stepper__button" onclick={less} disabled={!canLess} aria-label="{label}: less"><Icon name={isTall ? 'down' : 'minus'} /></button>
	<span class="stepper__text"><small>{label}</small><output>{value}</output></span>
	<button class="stepper__button" onclick={more} disabled={!canMore} aria-label="{label}: more"><Icon name={isTall ? 'up' : 'plus'} /></button>
</div>

<style>
	.stepper {
		display: inline-flex;
		align-items: center;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--panel);
		box-shadow: var(--lift);
	}

	.stepper--tall {
		flex-direction: column-reverse;
	}

	.stepper__button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 40px;
		border: 0;
		background: none;
		cursor: pointer;
	}

	.stepper--tall .stepper__button {
		height: 44px;
		width: 46px;
	}

	.stepper__button:disabled {
		opacity: 0.35;
	}

	.stepper__text {
		display: grid;
		justify-items: center;
		min-width: 2.6rem;
		font: 700 1.25rem/1 var(--head);
	}

	.stepper__text small {
		font: 600 0.8125rem/1.1 var(--head);
		color: var(--mute);
	}
</style>
