<!-- The sign carved in a stone. Each stone has its own, so nobody needs to see color to play. -->
<script lang="ts">
	import type { Stone } from '../core/types.ts';
	import { starPath } from './shapes.ts';

	let { stone }: { stone: Stone } = $props();
	const STAR = starPath(5, 19, 8, 0.05);
</script>

{#if stone === 'garnet'}
	<circle class="sign-fill" cx="50" cy="50" r="8" />
	<path class="sign-line" d="M 50 32 V 37 M 50 63 V 68 M 32 50 H 37 M 63 50 H 68 M 37.3 37.3 L 40.8 40.8 M 59.2 59.2 L 62.7 62.7 M 37.3 62.7 L 40.8 59.2 M 59.2 40.8 L 62.7 37.3" />
{:else if stone === 'sapphire'}
	<path class="sign-fill" d="M 55 32 A 18.5 18.5 0 1 0 67 59 A 16 16 0 0 1 55 32 Z" />
{:else if stone === 'amber'}
	<path class="sign-fill" d={STAR} />
{:else if stone === 'jade'}
	<path class="sign-line" d="M 50 50 C 50 45 57 45 58 51 C 59 60 46 63 41 55 C 35 44 46 33 58 36 C 68 39 70 49 66 57" />
{:else if stone === 'amethyst'}
	<circle class="sign-fill" cx="50" cy="50" r="9.5" />
	<ellipse class="sign-line thin" cx="50" cy="50" rx="19" ry="5.5" transform="rotate(-24 50 50)" />
{:else if stone === 'copper'}
	<path class="sign-line thin" d="M 35 61 L 44 43 L 56 54 L 65 36" />
	<path class="sign-dots" d="M 35 61 h 0 M 44 43 h 0 M 56 54 h 0 M 65 36 h 0" />
{:else}
	<circle class="sign-line thin" cx="50" cy="50" r="15" />
	<circle class="sign-fill" cx="50" cy="50" r="5" />
	<path class="sign-dots" d="M 61 39 h 0" />
{/if}
