<script lang="ts">
	// What to do with the selection, or with the part in the hand. It shows only when there is one.
	import { layerName } from '../../engine/grid.ts';
	import { drawing } from '../../state/drawing.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import Icon from '../parts/Icon.svelte';
	import Stepper from '../parts/Stepper.svelte';

	const selection = $derived(workspace.selection);
	const placing = $derived(workspace.placing);
	let isNaming = $state(false);
	let name = $state('');

	$effect(() => {
		if (!selection) isNaming = false;
	});

	function savePart(event: SubmitEvent) {
		event.preventDefault();
		drawing.savePart(name.trim() || 'My part');
		isNaming = false;
		name = '';
	}
</script>

{#if placing}
	<div class="hand">
		<div class="row">
			<button class="btn btn--icon" onclick={() => workspace.movePlacing(-1, 0)} aria-label="Move left"><Icon name="left" /></button>
			<button class="btn btn--icon" onclick={() => workspace.movePlacing(0, -1)} aria-label="Move back"><Icon name="up" /></button>
			<button class="btn btn--icon" onclick={() => workspace.movePlacing(0, 1)} aria-label="Move front"><Icon name="down" /></button>
			<button class="btn btn--icon" onclick={() => workspace.movePlacing(1, 0)} aria-label="Move right"><Icon name="right" /></button>
			<button class="btn" onclick={() => workspace.turnRight()}><Icon name="turn" />Turn</button>
		</div>
		<div class="row">
			<button class="btn btn--go" onclick={() => drawing.putDown()}><Icon name="check" />Put down</button>
			<button class="btn" onclick={() => workspace.stopPlacing()}>{placing.from ? 'Cancel' : 'Done'}</button>
			<span class="mute">Tap where it goes. It starts at the open layer.</span>
		</div>
	</div>
{:else if selection && isNaming}
	<form class="hand row" onsubmit={savePart}>
		<!-- svelte-ignore a11y_autofocus -->
		<input class="field hand__name" bind:value={name} maxlength="40" placeholder="Name of the part" aria-label="Name of the part" autofocus />
		<button class="btn btn--go">Save</button>
		<button class="btn" type="button" onclick={() => (isNaming = false)}>Cancel</button>
	</form>
{:else if selection}
	<div class="hand">
		<div class="row">
			<Stepper label="From layer" value={layerName(selection.z0)} less={() => drawing.growSelection('z0', -1)} more={() => drawing.growSelection('z0', 1)} />
			<Stepper label="To layer" value={layerName(selection.z1)} less={() => drawing.growSelection('z1', -1)} more={() => drawing.growSelection('z1', 1)} />
			<button class="btn btn--icon" onclick={() => (workspace.selection = null)} aria-label="Drop the selection"><Icon name="close" /></button>
		</div>
		<div class="row">
			<button class="btn" onclick={() => drawing.lift(true)}><Icon name="move" />Move</button>
			<button class="btn" onclick={() => drawing.lift(false)}><Icon name="copy" />Copy</button>
			<button class="btn" onclick={() => drawing.changeMaterial()}>Use my material</button>
			<button class="btn" onclick={() => (isNaming = true)}><Icon name="save" />Save as part</button>
			<button class="btn" onclick={() => drawing.deleteSelection()}><Icon name="trash" />Delete</button>
		</div>
	</div>
{:else if workspace.corner}
	<div class="hand row">
		<span>Now tap the other corner.</span>
		<button class="btn" onclick={() => (workspace.corner = null)}>Cancel</button>
	</div>
{:else if workspace.tool === 'select'}
	<div class="hand row">
		<span>Tap two corners.</span>
		<button class="btn" onclick={() => workspace.selectAll()}>Select the whole base</button>
	</div>
{/if}

<style>
	.hand {
		display: grid;
		gap: 0.5rem;
	}

	.hand.row {
		display: flex;
	}

	.hand__name {
		flex: 1 1 10rem;
	}
</style>
