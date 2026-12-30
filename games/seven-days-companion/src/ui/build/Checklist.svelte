<script lang="ts">
	// What the base needs for horde night, line by line. A line that is not done has a button for the next step.
	import { zombies } from '../../state/zombies.svelte.ts';
	import Icon from '../parts/Icon.svelte';
	import { checklist } from './checklist.ts';

	const needs = $derived(checklist());
	const open = $derived(needs.filter(({ look }) => look === 'todo').length);

	$effect(() => zombies.follow());
</script>

<section class="checklist" aria-label="Checklist">
	<h3 aria-live="polite">{open ? `${open} ${open === 1 ? 'thing' : 'things'} to do before horde night` : 'Checklist for horde night'}</h3>
	<ul>
		{#each needs as { name, text, look, buttons } (name)}
			<li class="need need--{look}">
				<i aria-hidden="true">{#if look === 'done'}<Icon name="check" size={16} />{/if}</i>
				<div>
					<strong>{name}{#if look === 'done'}<span class="hidden-label">: done</span>{/if}</strong>
					<p>{text}</p>
					{#if buttons.length}
						<div class="need__buttons">{#each buttons as { label, act } (label)}<button class="btn" onclick={act}>{label}</button>{/each}</div>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
</section>

<style>
	.checklist,
	ul {
		display: grid;
		gap: 0.8rem;
		padding: 0;
		list-style: none;
	}

	.need {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0.6rem;
	}

	strong {
		font: 600 1.1rem/1.2 var(--head);
	}

	.need p {
		color: var(--mute);
		font-size: 0.95rem;
	}

	.need i {
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border: 2px solid var(--mute);
		border-radius: 3px;
	}

	.need--done i {
		border-color: #1c6e3f;
		background: #1c6e3f;
		color: #fff;
	}

	.need--todo i {
		border-color: var(--danger);
	}

	.need--info i,
	.need--wait i {
		border-style: dotted;
	}

	.need__buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin-top: 0.4rem;
	}
</style>
