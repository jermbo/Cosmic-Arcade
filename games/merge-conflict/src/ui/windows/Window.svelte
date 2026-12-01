<script lang="ts">
	import type { Snippet } from 'svelte';
	import { TEXT } from '#config/words/screens.ts';
	import Icon, { type IconName } from '../art/Icon.svelte';

	/** A KettleOS window: a folder tab on top and a thick lower edge. */
	let {
		title,
		icon,
		name,
		onminimize,
		children,
	}: { title: string; icon: IconName; name: string; onminimize?: () => void; children: Snippet } = $props();
</script>

<section class={['window', `window--${name}`]} aria-label={title}>
	<header class="window__head">
		<div class="window__tab">
			<Icon name={icon} size={16} />
			<h2 class="window__title">{title}</h2>
		</div>
		<div class="window__rule" aria-hidden="true"></div>
		{#if onminimize}
			<button type="button" class="window__tool" aria-label={TEXT.spoken.putAway(title)} onclick={onminimize}>
				<Icon name="minimize" size={16} />
			</button>
		{/if}
	</header>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="window__body" tabindex="0">
		{@render children()}
	</div>
</section>

<style>
	.window {
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
		height: 100%;
		animation: open 0.3s var(--spring);
	}

	.window__head {
		display: flex;
		align-items: flex-end;
		gap: var(--space-2);
		min-height: 30px;
	}

	.window__tab {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		max-width: 75%;
		height: 30px;
		margin-inline-start: var(--space-3);
		padding: 0 var(--space-3);
		border: var(--line-w) solid var(--line);
		border-bottom: 0;
		border-radius: var(--radius) var(--radius) 0 0;
		background: var(--gloss), var(--tab);
		color: var(--tab-text);
	}

	.window__title {
		overflow: hidden;
		font-family: var(--font-display);
		font-size: var(--text-body);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.window__rule {
		flex: 1;
		height: 10px;
		margin-bottom: 6px;
		background: repeating-linear-gradient(90deg, var(--line) 0 3px, transparent 3px 7px);
		opacity: 0.35;
	}

	.window__tool {
		position: relative;
		display: grid;
		place-items: center;
		width: 30px;
		height: 24px;
		margin: 0 var(--space-2) 3px 0;
		border: var(--line-w) solid var(--line);
		border-radius: var(--radius-small);
		background: var(--win);
		color: var(--text);
	}

	/* The button looks small, and the finger gets a full target. */
	.window__tool::after {
		content: '';
		position: absolute;
		inset: -10px -8px;
	}

	.window__body {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: var(--space-3);
		border: var(--line-w) solid var(--line);
		border-bottom-width: calc(var(--line-w) * 3);
		border-radius: var(--radius);
		background: var(--win);
		box-shadow: var(--shadow);
		container-type: inline-size;
		scrollbar-width: thin;
	}

	@keyframes open {
		from {
			scale: 0.96;
			translate: 0 14px;
			opacity: 0;
		}
	}
</style>
