<!-- Dev mode: a chip under a board with its code (tap to copy), times seen and how hard it is. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { dev } from '../app/dev.svelte.ts';
	import { noteSeen } from '../app/seen.ts';
	import { codeOf, difficulty } from '../core/code.ts';
	import { solve } from '../core/solve.ts';
	import type { Puzzle } from '../core/types.ts';

	let { p }: { p: Puzzle } = $props();

	const code = $derived(codeOf(p));
	let before = $state(0);
	let copied = $state(false);
	// Every board shown goes in the seen log, dev mode or not.
	onMount(() => {
		before = noteSeen(p);
	});
	// The solver's guesses: only worked out while the chip shows.
	const guesses = $derived(dev.on && dev.chips ? solve(p.w, p.h, p.pairs, 2).guesses : 0);
	const hard = $derived(difficulty(p.w, guesses));

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(code);
			copied = true;
			window.setTimeout(() => (copied = false), 1200);
		} catch {
			// No clipboard here: the code is on screen to read.
		}
	};
</script>

{#if dev.on && dev.chips}
	<div class="dev-chip">
		<button type="button" class="dc-code" onclick={copy} aria-label={`Puzzle code ${code}. Copy`}>
			{copied ? 'Copied' : code}
		</button>
		<span class={`dc-seen${before > 0 ? ' again' : ''}`}>{before > 0 ? `Seen ${before}× before` : 'New board'}</span>
		<span class={`dc-hard ${hard.label.toLowerCase()}`}>{hard.label} · {guesses}g</span>
	</div>
{/if}
