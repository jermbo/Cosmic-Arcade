<script lang="ts">
	import { paintBuilding } from '../../art/buildings.ts';
	import type { Building } from '../../core/types.ts';
	import PaintedPicture from './PaintedPicture.svelte';

	let { building, size = '2rem' }: { building: Building; size?: string } = $props();
</script>

<PaintedPicture shapes={paintBuilding(building.id)} {size} />
