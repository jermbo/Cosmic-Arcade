<script lang="ts">
	import { cue } from '../../sound/cues.ts';
	import PixelIcon from './PixelIcon.svelte';

	let { value = $bindable(), label }: { value: string; label: string } = $props();
	let input = $state<HTMLInputElement | null>(null);

	let length = 0;
	function type(event: Event & { currentTarget: HTMLInputElement }) {
		const { value: typed } = event.currentTarget;
		cue.letter(typed.length, typed.length >= length);
		length = typed.length;
	}

	function clear() {
		value = '';
		input?.focus();
	}
</script>

<!-- It sits at the bottom of the screen, where a thumb can reach it. -->
<search>
	<form class="search-field" onsubmit={(event) => { event.preventDefault(); input?.blur(); }}>
		<span class="search-field__icon"><PixelIcon name="search" /></span>
		<input class="field search-field__input" type="search" bind:this={input} bind:value oninput={type} aria-label={label} placeholder={label} autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" />
		{#if value}
			<button class="search-field__clear" type="button" onclick={clear} aria-label="Clear">×</button>
		{/if}
	</form>
</search>

<style>
	.search-field {
		position: relative;
		width: min(100%, 44rem);
		margin-inline: auto;
		padding: 0.5rem 0.75rem;
	}

	.search-field__icon {
		position: absolute;
		inset-block: 0;
		inset-inline-start: 1.6rem;
		display: grid;
		align-items: center;
		pointer-events: none;
	}

	.search-field__input {
		display: block;
		padding-inline: 3rem;
		appearance: none;
	}

	.search-field__input::-webkit-search-cancel-button {
		display: none;
	}

	.search-field__clear {
		position: absolute;
		inset-block: 0;
		inset-inline-end: 0.9rem;
		width: 3rem;
		border: 0;
		background: none;
		font-size: 1.75rem;
		line-height: 1;
	}
</style>
