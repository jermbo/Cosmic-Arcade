<script lang="ts">
	import { SHAPE_NAMES } from '../core/words.ts';
	import Back from './Back.svelte';
	import { colorName } from './bits.ts';
	import { RULES } from './HintPanel.svelte';
	import Mini from './Mini.svelte';
	import Shape from './Shape.svelte';

	let { onBack }: { onBack: () => void } = $props();

	/** Two rows that trade in pairs: 1↔3 and 2↔4. */
	const a = [0, 1, 2, 3];
	const b = [2, 3, 0, 1];
</script>

{#snippet tradeDemo()}<div class="trade-demo" aria-label="Example: row 1 is 1 2 3 4, row 2 is 3 4 1 2. 1 and 3 swap places, and so do 2 and 4."><div>{#each a as n, i}<span class={i === 0 || i === 2 ? 'hl' : ''}>{n + 1}</span>{/each}</div><div>{#each b as n, i}<span class={i === 0 || i === 2 ? 'hl' : ''}>{n + 1}</span>{/each}</div><small>1 ↔ 3 swap places, and so do 2 ↔ 4.</small></div>{/snippet}

<main class="screen rules" data-layer>
	<Back {onBack} title="How to play" />
	<section class="card">
		<h3>The window</h3>
		<p>Each of the 16 tiles needs one number (1–4) and one color. The colors are chosen to stay easy to tell apart, also with color blindness. Turn on <b>Color shapes</b> in Settings to add a symbol to each:</p>
		<ul class="glass-list">
			{#each [0, 1, 2, 3] as c (c)}
				<li><Mini {c} size={26} /> {colorName(c)} <span class="muted rule-shape"><Shape {c} /> {SHAPE_NAMES[c]}</span></li>
			{/each}
		</ul>
		<ol class="rules-list">
			<li>Each row and each column has every number once and every color once.</li>
			<li>Each number + color pair (like ruby 2) is used once in the whole window.</li>
			<li>There are no boxes, unlike Sudoku. Just rows, columns and pairs.</li>
		</ol>
		<p>Clues are bold, and clue colors have a small bar in the corner. They can’t change.</p>
	</section>
	<section class="card">
		<h3>Play offline</h3>
		<p>
			Mozzi works without a connection after the first visit. To keep it as an app, tap <b>Install</b> on the title screen when your browser offers it. On an
			iPhone or iPad, tap Share, then <b>Add to Home Screen</b>.
		</p>
	</section>
	<section class="card">
		<h3>Controls</h3>
		<table class="controls-table">
			<tbody>
				<tr>
					<th>Touch / mouse</th>
					<td>Tap a tile, then a number and a color at the bottom. Tap the same one again to take it off.</td>
				</tr>
				<tr>
					<th>Keyboard</th>
					<td>
						Arrows move · <kbd>1</kbd>–<kbd>4</kbd> numbers · <kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> <kbd>R</kbd> colors · <kbd>N</kbd> notes · <kbd>⌫</kbd> erase ·
						<kbd>Z</kbd>/<kbd>Y</kbd> undo/redo · <kbd>H</kbd> hint · <kbd>P</kbd> pairs · <kbd>Esc</kbd> pause
					</td>
				</tr>
				<tr>
					<th>Gamepad</th>
					<td>D-pad moves (off the edge reaches the buttons) · A next number · X next color · Y notes · B erase · LB/RB undo/redo · Select hint · Start pause</td>
				</tr>
			</tbody>
		</table>
	</section>
	<section class="card">
		<h3>The glazier’s notebook</h3>
		<p class="muted">The four kinds of logic the hints use, easiest first. Every window can be solved with them, with no guessing.</p>
		<ol class="notebook">
			<li><b>Lines.</b> {RULES[1]}</li>
			<li><b>Used pairs.</b> {RULES[2]}</li>
			<li><b>Pair hunt.</b> {RULES[3]}</li>
			<li><b>Trades.</b> {RULES[4]} It is true of every finished 4×4 window, so you can lean on it.{@render tradeDemo()}</li>
		</ol>
	</section>
</main>
