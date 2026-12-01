<script lang="ts">
	import { TEXT } from '#config/words/screens.ts';
	import { formatTime } from '../game/format.ts';
	import { canRaise } from '../game/funding.ts';
	import type { AppId } from '../game/tutorial.ts';
	import { canHireAManager, canLaunchAProduct } from '../game/ready.ts';
	import { session } from '../state/session.svelte.ts';
	import { sounds } from '../audio/sounds.ts';
	import Avatar from './art/Avatar.svelte';
	import Icon, { type IconName } from './art/Icon.svelte';

	let { active, docked }: { active: AppId | null; docked: boolean } = $props();

	const APPS: { id: AppId; icon: IconName }[] = [
		{ id: 'code', icon: 'code' },
		{ id: 'team', icon: 'team' },
		{ id: 'products', icon: 'products' },
		{ id: 'funding', icon: 'funding' },
		{ id: 'mail', icon: 'mail' },
	];

	const game = $derived(session.game!);
	const apps = $derived(docked ? APPS.filter((app) => app.id !== 'code') : APPS);
	const badges = $derived<Partial<Record<AppId, string>>>({
		team: canHireAManager(game) ? '!' : undefined,
		products: canLaunchAProduct(game) ? '!' : undefined,
		funding: canRaise(game) ? '!' : undefined,
		mail: game.inbox.filter((mail) => !mail.read).length > 0 ? String(game.inbox.filter((mail) => !mail.read).length) : undefined,
	});

	function open(app: AppId): void {
		sounds.open();
		session.openApp(app);
	}
</script>

<nav class="taskbar" aria-label={TEXT.spoken.apps}>
	{#if docked}
		<button type="button" class="taskbar__kettle" onclick={() => (session.dialog = 'settings')}>
			<Avatar id="kettle" size={32} />
			<span>{TEXT.hud.menu}</span>
		</button>
	{/if}
	<ul class="taskbar__apps">
		{#each apps as app (app.id)}
			<li class="taskbar__item">
				<button
					type="button"
					class={['task', active === app.id && 'task--open']}
					data-task={app.id}
					aria-current={active === app.id ? 'page' : undefined}
					onclick={() => open(app.id)}
				>
					<Icon name={app.icon} size={22} />
					<span class="task__label">{TEXT.apps[app.id]}</span>
					{#if badges[app.id]}
						{#key badges[app.id]}
							<span class="task__badge">{badges[app.id]}</span>
						{/key}
					{/if}
				</button>
			</li>
		{/each}
	</ul>
	{#if docked}
		<p class="taskbar__clock number">{formatTime(game.elapsed)}</p>
	{/if}
</nav>

<style>
	.taskbar {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		padding: var(--space-1) var(--space-1) var(--space-2);
		background: var(--bar);
		border-top: var(--line-w) solid var(--line);
		color: var(--bar-text);
	}

	.taskbar__apps {
		display: flex;
		flex: 1;
		justify-content: center;
		gap: var(--space-1);
	}

	.taskbar__item {
		flex: 1;
		max-width: 150px;
	}

	.task {
		position: relative;
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 1px;
		width: 100%;
		min-height: 50px;
		border: var(--line-w) solid transparent;
		border-radius: var(--radius-small);
		transition: translate var(--quick) var(--spring);
	}

	.task:active {
		translate: 0 2px;
	}

	.task--open {
		border-color: var(--line);
		background: var(--win);
		color: var(--text);
	}

	.task__label {
		font-family: var(--font-display);
		font-size: var(--text-small);
		font-weight: var(--display-weight);
	}

	.task__badge {
		position: absolute;
		top: -4px;
		right: calc(50% - 26px);
		min-width: 20px;
		height: 20px;
		padding: 0 5px;
		border: 2px solid var(--bug-edge);
		border-radius: 99px;
		background: var(--bug-body);
		color: #1d0310;
		font-size: 11px;
		font-weight: 700;
		line-height: 16px;
		text-align: center;
		animation: badge 0.5s var(--spring);
	}

	.taskbar__kettle {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		min-height: 48px;
		padding: 0 var(--space-4) 0 var(--space-2);
		border: var(--line-w) solid var(--line);
		border-radius: var(--radius-small);
		background: var(--gloss), var(--accent);
		color: var(--on-accent);
		font-family: var(--font-display);
		font-weight: var(--display-weight);
	}

	.taskbar__clock {
		min-width: 6.5em;
		padding-inline-end: var(--space-2);
		text-align: end;
	}

	@keyframes badge {
		from {
			scale: 0;
		}
	}
</style>
