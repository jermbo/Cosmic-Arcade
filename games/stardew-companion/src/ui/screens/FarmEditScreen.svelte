<script lang="ts">
	import type { Farm } from '../../core/farm.ts';
	import { router } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import FarmForm from '../parts/FarmForm.svelte';
	import PageHead from '../parts/PageHead.svelte';

	let { farm }: { farm: Farm } = $props();

	function remove() {
		const { id } = farm;
		router.swap('farms');
		store.deleteFarm(id);
	}
</script>

<div class="stack">
	<PageHead title="Change {farm.name}" />
	<FarmForm {farm} />
	<p class="farm-edit__delete"><button class="button button--plain" type="button" popovertarget="delete-farm">Delete this farm</button></p>
	<dialog class="sheet panel panel--padded" id="delete-farm" popover aria-labelledby="delete-farm-title">
		<div class="stack">
			<h2 id="delete-farm-title">Delete {farm.name}?</h2>
			<p>Its progress is gone for good.</p>
			<div class="wrap">
				<!-- svelte-ignore a11y_autofocus -->
				<button class="button button--plain" type="button" popovertarget="delete-farm" popovertargetaction="hide" autofocus>Keep it</button>
				<button class="button" type="button" onclick={remove}>Delete it</button>
			</div>
		</div>
	</dialog>
</div>

<style>
	.farm-edit__delete {
		margin-top: 1rem;
	}
</style>
