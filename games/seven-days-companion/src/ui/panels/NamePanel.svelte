<script lang="ts">
	// The name and the plot size of the open base.
	import { PLOT_SIZES, resizeGrid } from '../../engine/grid.ts';
	import { MAX_DAY, MAX_NAME, MAX_NOTE } from '../../engine/save.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import { count } from '../words.ts';

	let message = $state('');

	function rename(event: Event & { currentTarget: HTMLInputElement }) {
		const name = event.currentTarget.value.trim().slice(0, MAX_NAME);
		if (name) store.rename(name);
		else event.currentTarget.value = store.open.name;
	}

	function setDay(event: Event & { currentTarget: HTMLInputElement }) {
		const day = Math.round(Number(event.currentTarget.value));
		const isGood = day >= 1 && day <= MAX_DAY && store.setDay(day);
		message = isGood ? '' : `Day ${day} does not work, or this base has it already.`;
		if (!isGood) event.currentTarget.value = String(store.open.day);
	}

	function resize(event: Event & { currentTarget: HTMLSelectElement }) {
		const size = Number(event.currentTarget.value);
		const { grid, lost } = resizeGrid(store.open.grid, size);
		if (lost) {
			event.currentTarget.value = String(store.open.grid.size);
			message = `The base does not fit on ${size} × ${size}. Move or erase ${count(lost, 'block')} first.`;
			return;
		}
		message = '';
		workspace.cancel();
		store.edit(grid);
	}
</script>

<div class="stack">
	<label class="name__line">Name
		<input class="field" value={store.open.name} maxlength={MAX_NAME} onchange={rename} />
	</label>
	<label class="name__line">Horde day
		<input class="field" type="number" inputmode="numeric" value={store.open.day} onchange={setDay} />
	</label>
	<label class="name__line">What this day is about
		<input class="field" value={store.open.note} maxlength={MAX_NOTE} onchange={(event) => store.change({ note: event.currentTarget.value.trim() })} />
	</label>
	<label class="name__line">Plot size
		<select class="field" value={store.open.grid.size} onchange={resize}>
			{#each PLOT_SIZES as size (size)}<option value={size}>{size} × {size}</option>{/each}
		</select>
	</label>
	{#if message}<p class="is-danger" role="alert">{message}</p>{/if}
	<p class="mute">Another plot size keeps the base in the middle. You choose again where you fight, and the check marks of the build start again.</p>
</div>

<style>
	.name__line {
		display: grid;
		gap: 0.25rem;
		color: var(--mute);
	}
</style>
