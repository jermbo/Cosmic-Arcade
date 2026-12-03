<script lang="ts">
	import { CAST } from '#catalog';
	import { formatTime } from '../game/format.ts';
	import { notices } from '../state/notices.svelte.ts';
	import { session } from '../state/session.svelte.ts';
	import Avatar from './art/Avatar.svelte';

	/** The banner, the bonuses that run and the chat lines, over the office. `end` keeps chats clear of the icons. */
	let { end = false }: { end?: boolean } = $props();

	const buffs = $derived(session.game?.buffs ?? []);
</script>

<div class="messages">
	<ul class="messages__buffs">
		{#each buffs as buff, index (index + buff.label)}
			<li class="buff"><span>{buff.label}</span> <span class="number">{formatTime(Math.ceil(buff.seconds))}</span></li>
		{/each}
	</ul>

	{#if notices.banner}
		{#key notices.banner.id}
			<p class="banner" role="status">{notices.banner.text}</p>
		{/key}
	{/if}

	<ul class={['messages__chats', end && 'messages__chats--end']} aria-live="polite">
		{#each notices.chats as chat (chat.id)}
			<li class="chat">
				<Avatar id={chat.from} size={34} />
				<p class="chat__bubble"><strong class="chat__name">{CAST[chat.from].name}</strong> {chat.text}</p>
			</li>
		{/each}
	</ul>
</div>

<style>
	.messages {
		position: absolute;
		inset: 0;
		z-index: 4;
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		padding: var(--space-2);
		overflow: hidden;
		pointer-events: none;
		container-type: inline-size;
	}

	.messages__buffs {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: var(--space-1);
	}

	.buff {
		display: flex;
		gap: var(--space-2);
		padding: 2px var(--space-2);
		border: 2px solid var(--on-side);
		border-radius: 99px;
		background: var(--mine);
		color: var(--on-side);
		font-size: var(--text-small);
		font-weight: 700;
		animation: pop 0.4s var(--spring);
	}

	.banner {
		align-self: center;
		max-width: 100%;
		padding: var(--space-1) var(--space-4);
		border: 3px solid #14101f;
		border-radius: var(--radius-small);
		background: #ffe45c;
		box-shadow: 4px 4px 0 #14101f;
		color: #14101f;
		font-family: var(--font-display);
		font-size: clamp(0.9375rem, 4.4cqi, 1.5rem);
		font-weight: var(--display-weight);
		text-align: center;
		animation: slam 0.5s var(--spring);
	}

	.messages__chats {
		display: grid;
		gap: var(--space-1);
		justify-items: start;
	}

	.messages__chats--end {
		justify-items: end;
	}

	.chat {
		display: flex;
		align-items: flex-start;
		gap: var(--space-2);
		max-width: min(100%, 25rem);
		animation: chat-in 0.4s var(--spring);
	}

	.chat__bubble {
		padding: var(--space-1) var(--space-3);
		border: 2px solid var(--line);
		border-radius: 2px var(--radius) var(--radius) var(--radius);
		background: var(--win);
		box-shadow: 0 3px 0 rgb(0 0 0 / 0.25);
		color: var(--text);
		font-size: var(--text-small);
		line-height: 1.35;
	}

	.chat__name {
		font-family: var(--font-display);
	}

	@keyframes chat-in {
		from {
			translate: -40px 0;
			opacity: 0;
		}
	}

	@keyframes pop {
		from {
			scale: 0;
		}
	}

	@keyframes slam {
		from {
			scale: 2;
			rotate: -6deg;
			opacity: 0;
		}
	}
</style>
