<script lang="ts">
	// Goes up and down the levels. It sits on the view, near the thumb.
	import { GROUND, layerName, LAYERS } from '../../engine/grid.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import Stepper from '../parts/Stepper.svelte';

	const heightText = $derived(workspace.layer === GROUND ? 'on the ground' : workspace.layer > GROUND ? `${workspace.layer - GROUND} up` : `${GROUND - workspace.layer} down`);
</script>

<div class="layers">
	<Stepper label="Level" value={layerName(workspace.layer)} isTall less={() => (workspace.layer -= 1)} more={() => (workspace.layer += 1)} canLess={workspace.layer > 0} canMore={workspace.layer < LAYERS - 1} />
	<!-- How far a zombie falls from the bottom of this layer to the ground. -->
	<p class="layers__height">{heightText}</p>
</div>

<style>
	.layers {
		position: absolute;
		right: 0.6rem;
		bottom: 0.6rem;
		display: grid;
		justify-items: end;
		gap: 0.3rem;
	}

	.layers__height {
		padding: 0.1rem 0.4rem;
		border-radius: 3px;
		background: var(--ink);
		color: var(--panel);
		font: 600 0.9375rem/1.3 var(--head);
	}
</style>
