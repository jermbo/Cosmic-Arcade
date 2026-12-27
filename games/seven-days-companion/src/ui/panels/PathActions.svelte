<script lang="ts">
	// What to do with the path that is on the plan. On a phone it takes the place of the tools, so the plan keeps its size.
	import { pathing } from '../../state/pathing.svelte.ts';
	import { zombies } from '../../state/zombies.svelte.ts';
	import Icon from '../parts/Icon.svelte';
</script>

<div class="row">
	<button class="btn btn--go" disabled={!pathing.plan || pathing.isBuilding} onclick={() => pathing.build(zombies.report?.routes[0].cells ?? [])}><Icon name="check" />Build it</button>
	<button class="btn" onclick={() => pathing.takeBack()}><Icon name="undo" />Last point</button>
	<button class="btn" onclick={() => pathing.clear()}>Cancel</button>
</div>
