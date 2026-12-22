<!-- A flag on the map where a place was reached. -->
<script lang="ts">
	import type { Place } from '../core/places.ts';
	import { SCENE_GROUND } from '../core/places.ts';

	let { place, h }: { place: Place; h: number } = $props();
</script>

<span class="map-flag" style={`height: ${h}px`} title={place.name}>
	<svg viewBox="0 0 16 40" width={12} height={h} aria-hidden="true">
		<path d="M3 38 L 3 4" class="flag-pole" />
		<path d="M3 4 L 14 8 L 3 12 Z" style={`fill: ${SCENE_GROUND[place.scene]}`} class="flag-cloth" />
	</svg>
</span>
