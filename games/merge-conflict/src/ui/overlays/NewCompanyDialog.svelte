<script lang="ts">
	import { NAME_IDEAS } from '#config/words/company.ts';
	import { TEXT } from '#config/words/screens.ts';
	import { session } from '../../state/session.svelte.ts';
	import Icon from '../art/Icon.svelte';
	import Dialog from './Dialog.svelte';

	const MOST_LETTERS = 20;

	let idea = Math.floor(Math.random() * NAME_IDEAS.length);
	let name = $state(NAME_IDEAS[idea]);

	function another(): void {
		idea = (idea + 1) % NAME_IDEAS.length;
		name = NAME_IDEAS[idea];
	}

	function start(event: SubmitEvent): void {
		event.preventDefault();
		session.start(name.trim() || NAME_IDEAS[idea]);
	}
</script>

<Dialog title={TEXT.newCompany.heading}>
	<form class="stack" onsubmit={start}>
		<label class="field">
			<span>{TEXT.newCompany.label}</span>
			<input class="field__input" type="text" maxlength={MOST_LETTERS} autocomplete="off" bind:value={name} />
		</label>
		<button type="button" class="button" onclick={another}><Icon name="dice" />{TEXT.newCompany.another}</button>
		{#if session.game}
			<p class="card__note">{TEXT.newCompany.overwrite}</p>
		{/if}
		<!-- A dialog gives its focus to the main button, so that Enter starts the company. -->
		<!-- svelte-ignore a11y_autofocus -->
		<button type="submit" class="button button--primary" autofocus>{TEXT.newCompany.start}</button>
		<button type="button" class="button button--quiet" onclick={() => session.back()}>{TEXT.newCompany.cancel}</button>
	</form>
</Dialog>

<style>
	.field {
		display: grid;
		gap: var(--space-2);
	}

	.field__input {
		min-width: 0;
		min-height: 52px;
		padding: var(--space-2) var(--space-3);
		border: var(--line-w) solid var(--line);
		border-radius: var(--radius-small);
		background: var(--win-alt);
		color: var(--text);
		font-family: var(--font-display);
		font-size: var(--text-title);
	}
</style>
