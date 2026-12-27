<script lang="ts">
	// One line that says how the maze is now, and one button for what makes sense next.
	import { GROUND, spotOf } from '../../engine/grid.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { look } from '../../state/look.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import { zombies } from '../../state/zombies.svelte.ts';
	import { spareText, TIGHT } from '../route-lines.ts';
	import { count } from '../words.ts';

	interface Next {
		text: string;
		button: string;
		act: () => void;
	}

	/** A new path starts on the ground. A longer one goes on from the layer that is open. */
	function drawPath(fromGround = true) {
		if (fromGround) workspace.layer = GROUND;
		workspace.tool = 'path';
		if (!look.isWide) workspace.view = 'map';
		router.go('design');
	}

	function showWall() {
		const wall = zombies.report?.shortcut?.breaks[0];
		if (wall === undefined) return;
		zombies.showsShortcut = !zombies.showsShortcut;
		workspace.layer = spotOf(store.open.grid.size, wall).z;
	}

	const next = $derived.by((): Next => {
		if (zombies.tool === 'new-spot' || zombies.tool === 'move-spot') return { text: 'Tap the floor where you stand.', button: 'Cancel', act: () => (zombies.tool = 'look') };
		if (store.stand === null) return { text: 'Where do you stand on horde night?', button: 'Choose a spot', act: () => zombies.askForSpot() };
		const { report } = zombies;
		if (!report) return zombies.isSearching ? { text: 'Looking for the route…', button: 'Draw a path', act: () => drawPath() } : { text: 'Nobody can stand on your spot now.', button: 'Move it', act: () => { zombies.mode = 'spots'; zombies.tool = 'move-spot'; } };
		const [main] = report.routes;
		if (!main.arrives) return { text: 'They cannot get to you, so they hit your base.', button: 'Draw a path', act: () => drawPath() };
		if (main.breaks.length) return { text: `No open way. They break ${count(main.breaks.length, 'block')} to get in.`, button: 'Draw a path', act: () => drawPath() };
		const steps = count(main.cells.length - 1, 'step');
		const { shortcut } = report;
		if (!shortcut) return { text: `${steps}, and no wall to cut through.`, button: 'Make it longer', act: () => drawPath(false) };
		if (zombies.showsShortcut || shortcut.spare < TIGHT) return { text: `${steps}, ${spareText(shortcut.spare)}. Past that, they break a wall.`, button: zombies.showsShortcut ? 'Hide the wall' : 'Show the wall', act: showWall };
		return { text: `${steps}, ${spareText(shortcut.spare)}.`, button: 'Make it longer', act: () => drawPath(false) };
	});
</script>

<div class="next">
	<p aria-live="polite">{next.text}</p>
	<button class="btn btn--go" onclick={next.act}>{next.button}</button>
</div>

<style>
	.next {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.6rem;
	}

	.next p {
		font: 600 1.1rem/1.15 var(--head);
	}
</style>
