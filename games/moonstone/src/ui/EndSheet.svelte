<script lang="ts">
	import { formatScore, MODE_INFO } from '../app/modes.ts';
	import type { Result } from '../app/save.ts';
	import Icon from './Icon.svelte';
	import Moon from './Moon.svelte';
	import Sheet from './Sheet.svelte';

	let { result, reason, calm, onAgain, onHome }: { result: Result; reason: string; calm: boolean; onAgain: () => void; onHome: () => void } = $props();
	const game = $derived(result.game);
</script>

<Sheet label="Game over">
	<div class="end-moon"><Moon lit={1} glowing={result.newBest} {calm} /></div>
	<h2>{result.newBest ? 'New best!' : reason}</h2>
	<p class="end-score">{formatScore(game.score)}</p>
	<p class="muted">{MODE_INFO[game.mode].name}{result.newBest ? '' : ` · Best ${formatScore(result.best)}`}</p>
	<dl class="end-stats">
		<div><dt>Best chain</dt><dd>{game.bestChain}</dd></div>
		<div><dt>Specials</dt><dd>{game.specialsMade}</dd></div>
		<div><dt>Full moons</dt><dd>{game.moonsFilled}</dd></div>
	</dl>
	<p class="end-coins"><Icon name="coin" /> +{result.coins} coins</p>
	<div class="row">
		<button type="button" class="btn" onclick={onHome}><Icon name="home" size={18} /> Home</button>
		<button type="button" class="btn primary" onclick={onAgain}><Icon name="reset" size={18} /> Play again</button>
	</div>
</Sheet>
