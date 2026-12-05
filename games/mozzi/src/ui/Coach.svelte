<!-- The first-play tutorial: short coach cards that move on as you act. Skip ends the whole tutorial; the rules stay in How to play. -->
<script lang="ts">
	import { autofocus } from './focus.ts';
	import Icon from './Icon.svelte';
	import Mini from './Mini.svelte';
	import Mozzi from './Mozzi.svelte';

	let { step: s, keys, onDone }: { step: number; keys: boolean; onDone: () => void } = $props();

	const cards = $derived([
		{ title: 'Pick a tile', body: keys ? 'Tap a tile in the window, or use the arrow keys.' : 'Tap a tile in the window.' },
		{ title: 'Give it a number', body: keys ? 'Tap a number below, or press 1–4.' : 'Tap a number below.' },
		{ title: 'Now a color', body: keys ? 'Tap a color, or press Q W E R. A tile with both is glued in.' : 'Tap a color. A tile with both is glued in.' },
	]);
</script>

{#if s >= 3}
	<div class="overlay" data-layer>
		<div class="card modal coach-rules" role="dialog" aria-label="The rules">
			<div class="coach-hello"><Mozzi mood="happy" size={64} /><p>Hi, I’m <b>Mozzi</b>! I’ll keep you company. Tap me any time for a hint.</p></div>
			<h2>The rules</h2>
			<ul class="rules-list">
				<li><b>Rows and columns:</b> each has every number 1–4 once and every color once.</li>
				<li><b>Pairs:</b> each number + color pair, like <Mini n={1} c={0} size={20} /> ruby 2, is used once in the whole window.</li>
				<li><b>Clues:</b> bold numbers, and colors with a small bar in the corner, are clues. They can’t change.</li>
				<li><b>Stuck?</b> Tap Mozzi or <Icon name="bulb" size={16} /> Hint. Mozzi shows where to look, then why, then what.</li>
			</ul>
			<p class="muted small">Gamepad: D-pad moves, A cycles numbers, X cycles colors, Y notes, B erase, Select hint, Start pause.</p>
			<button class="btn btn-main" use:autofocus onclick={onDone}>Start mending</button>
		</div>
	</div>
{:else}
	{@const c = cards[s]}
	<div class="coach coach-{s}" role="status"><Mozzi mood={s === 0 ? 'idle' : 'happy'} size={44} /><span class="coach-step">{s + 1}/4</span><div><b>{c.title}</b><p>{c.body}</p></div><button class="link" onclick={onDone} aria-label="Skip the tutorial">Skip</button></div>
{/if}
