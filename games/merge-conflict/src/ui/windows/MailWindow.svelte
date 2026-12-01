<script lang="ts">
	import { CAST } from '#catalog';
	import { TEXT } from '#config/words/screens.ts';
	import { mailBeat, session } from '../../state/session.svelte.ts';
	import Avatar from '../art/Avatar.svelte';
	import Icon from '../art/Icon.svelte';
	import Window from './Window.svelte';

	let { onminimize }: { onminimize?: () => void } = $props();

	const game = $derived(session.game!);
	const open = $derived(session.openMail ? mailBeat(session.openMail)?.email : undefined);
</script>

<Window title={TEXT.mail.heading} icon="mail" name="mail" {onminimize}>
	{#if open}
		<article class="stack letter">
			<button type="button" class="button letter__back" onclick={() => (session.openMail = null)}>
				<Icon name="back" size={18} />{TEXT.mail.back}
			</button>
			<div class="card__head">
				<Avatar id={open.from} size={48} />
				<div class="card__names">
					<h3 class="card__title">{open.subject}</h3>
					<p class="card__note">{TEXT.mail.from(CAST[open.from].name)}, {CAST[open.from].role}</p>
				</div>
			</div>
			<p class="letter__body">{open.body}</p>
		</article>
	{:else}
		<ul class="stack">
			{#each game.inbox as mail (mail.beat)}
				{@const email = mailBeat(mail.beat)?.email}
				{#if email}
					<li>
						<button type="button" class={['mail', !mail.read && 'mail--unread']} onclick={() => session.readMail(mail.beat)}>
							<Avatar id={email.from} size={40} />
							<span class="mail__text">
								<span class="mail__from">{CAST[email.from].name}</span>
								<span class="mail__subject">{email.subject}</span>
							</span>
							{#if !mail.read}<span class="mail__dot" aria-label={TEXT.mail.unread}></span>{/if}
						</button>
					</li>
				{/if}
			{:else}
				<li class="card card--locked"><Icon name="mail" />{TEXT.mail.empty}</li>
			{/each}
		</ul>
	{/if}
</Window>

<style>
	.mail {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		width: 100%;
		min-height: 56px;
		padding: var(--space-2) var(--space-3);
		border: var(--line-w) solid var(--line-soft);
		border-radius: var(--radius-small);
		background: var(--win-alt);
		text-align: start;
	}

	.mail--unread {
		border-color: var(--line);
	}

	.mail__text {
		display: grid;
		flex: 1;
		min-width: 0;
	}

	.mail__from {
		color: var(--muted);
		font-size: var(--text-small);
	}

	.mail__subject {
		overflow: hidden;
		font-family: var(--font-display);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.mail--unread .mail__subject {
		font-weight: 700;
	}

	.mail__dot {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--bug-body);
	}

	.letter__back {
		justify-self: start;
	}

	.letter__body {
		max-width: 60ch;
		font-size: var(--text-large);
		line-height: 1.5;
	}
</style>
