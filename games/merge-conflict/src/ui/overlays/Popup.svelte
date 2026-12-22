<script lang="ts">
	import { TEXT } from '#config/words/screens.ts';
	import { notices } from '../../state/notices.svelte.ts';
	import Avatar from '../art/Avatar.svelte';
	import Icon from '../art/Icon.svelte';

	const LIFE_MS = 12000;

	/** A small window that never blocks play. It leaves by itself. */
	const popup = $derived(notices.popups[0]);
	const id = $derived(popup?.id);

	// The clock runs only while the pop-up is on the screen.
	$effect(() => {
		if (id === undefined) return;
		const timer = setTimeout(() => notices.closePopup(), LIFE_MS);
		return () => clearTimeout(timer);
	});
</script>

{#if popup}
	{#key popup.id}
		<div class="popup" style:--life={`${LIFE_MS}ms`} role="alertdialog" aria-labelledby={`popup-${popup.id}`} aria-describedby={`popup-body-${popup.id}`}>
			<div class="popup__head">
				<h2 class="popup__title" id={`popup-${popup.id}`}>{popup.title}</h2>
				<button type="button" class="popup__close" aria-label={TEXT.spoken.close} onclick={() => notices.closePopup()}><Icon name="close" size={16} /></button>
			</div>
			<div class="popup__body">
				<Avatar id={popup.from} size={48} />
				<p id={`popup-body-${popup.id}`}>{popup.body}</p>
				<button type="button" class="button button--primary popup__button" onclick={() => notices.closePopup()}>{popup.button}</button>
			</div>
			<div class="popup__clock" aria-hidden="true"></div>
		</div>
	{/key}
{/if}

<style>
	.popup {
		width: min(100% - 24px, 22rem);
		overflow: hidden;
		border: var(--line-w) solid var(--line);
		border-radius: var(--radius);
		background: var(--win);
		box-shadow: var(--shadow);
		color: var(--text);
		pointer-events: auto;
		animation: pop-in 0.45s var(--spring);
	}

	.popup__head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-inline-start: var(--space-3);
		background: var(--gloss), var(--tab);
		color: var(--tab-text);
	}

	.popup__title {
		font-family: var(--font-display);
		font-size: var(--text-body);
	}

	.popup__close {
		display: grid;
		place-items: center;
		width: var(--tap-size);
		height: 32px;
	}

	.popup__body {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: var(--space-2) var(--space-3);
		padding: var(--space-2) var(--space-3);
		font-size: var(--text-body);
		line-height: 1.35;
	}

	.popup__button {
		grid-column: 2;
		justify-self: end;
	}

	.popup__clock {
		height: 4px;
		background: var(--line);
		transform-origin: left;
		animation: drain var(--life) linear forwards;
	}

	@keyframes pop-in {
		from {
			scale: 0.6;
			rotate: 3deg;
			opacity: 0;
		}
	}

	@keyframes drain {
		to {
			transform: scaleX(0);
		}
	}
</style>
