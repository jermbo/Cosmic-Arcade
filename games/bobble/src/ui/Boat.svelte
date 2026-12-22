<!--
	A toy boat seen from above, drawn in SVG. One cell is 100 units. The boat is drawn
	lying across (bow to the right) and turned for up-and-down boats.
	The colors come from the paint set, through CSS variables, so Harbor follows the theme.
-->
<script lang="ts">
	import type { Paint } from '../app/shop.ts';
	import type { Dir, ShipId } from '../core/rules.ts';
	import { FLEET, shipDef } from '../core/rules.ts';
	import type { BoatState } from './boat.ts';
	import { hullPath } from './boat.ts';

	interface BoatProps {
		id: ShipId;
		dir: Dir;
		paint: Paint;
		state?: BoatState;
		class?: string;
	}

	let { id, dir, paint, state = 'afloat', class: className = '' }: BoatProps = $props();

	const w = $derived(shipDef(id).len * 100);
	const idx = $derived(FLEET.findIndex((s) => s.id === id));
	const vars = $derived(`--hull: ${paint.hull[idx] ?? paint.hull[0]}; --trim: ${paint.trim}; --deck: ${paint.deck}; --cabin: ${paint.cabin};`);
	const turn = $derived(dir === 'v' ? 'translate(100 0) rotate(90)' : undefined);
</script>

<svg viewBox={dir === 'h' ? `0 0 ${w} 100` : `0 0 100 ${w}`} class={`boat boat-${id} ${state} ${className}`} style={vars} aria-hidden="true">
	<g transform={`translate(${dir === 'h' ? 0 : -5} ${dir === 'h' ? 6 : 0})`}>
		<g transform={turn}>
			<path d={hullPath(w, 0)} class="hull-shadow" />
		</g>
	</g>
	<g class="bob">
		<g transform={turn}>
			<path d={hullPath(w, 0)} class="hull" />
			<path d={hullPath(w, 11)} class="deck" />
			<path d={hullPath(w, 11)} class="trim" />
			<path d={`M 30 17 H ${w - 66}`} class="shine" />
			<!-- The things on deck, different for each boat. -->
			{#if id === 'dinghy'}
				<line x1="96" y1="30" x2="128" y2="4" class="oar" />
				<line x1="96" y1="70" x2="128" y2="96" class="oar" />
				<rect x="52" y="30" width="16" height="40" rx="5" class="seat" />
				<rect x="112" y="30" width="16" height="40" rx="5" class="seat" />
			{:else if id === 'sailboat'}
				<path d="M 172 46 Q 120 22 62 34 Q 74 50 62 66 Q 120 78 172 54 Z" class="sail" />
				<path d="M 172 50 L 62 50" class="boom" />
				<circle cx="176" cy="50" r="9" class="mast" />
				<path d="M 180 46 L 206 40 L 196 50 L 206 60 L 180 54 Z" class="flag" />
			{:else if id === 'tug'}
				<rect x="56" y="31" width="110" height="38" rx="11" class="cabin" />
				<rect x="68" y="39" width="86" height="22" rx="7" class="roof" />
				<circle cx="200" cy="50" r="13" class="funnel" />
				<circle cx="200" cy="50" r="6" class="funnel-top" />
				<circle cx="252" cy="27" r="7" class="tire" />
				<circle cx="252" cy="73" r="7" class="tire" />
			{:else if id === 'trawler'}
				<rect x="44" y="31" width="110" height="38" rx="11" class="cabin" />
				<rect x="56" y="39" width="86" height="22" rx="7" class="roof" />
				<path d="M 200 50 L 316 32 M 200 50 L 316 68" class="rig" />
				<rect x="270" y="36" width="44" height="28" rx="6" class="crate" />
				<path d="M 276 43 H 308 M 276 50 H 308 M 276 57 H 308" class="net" />
				<circle cx="200" cy="50" r="10" class="mast" />
			{:else if id === 'ferry'}
				<rect x="44" y="28" width="150" height="44" rx="13" class="cabin" />
				<rect x="262" y="28" width="118" height="44" rx="13" class="cabin" />
				{#each [78, 118, 158, 296, 340] as x (x)}
					<circle cx={x} cy="50" r="7" class="window" />
				{/each}
				<circle cx="228" cy="50" r="16" class="funnel" />
				<circle cx="228" cy="50" r="7" class="funnel-top" />
				<circle cx="424" cy="50" r="11" class="ring" />
			{/if}
		</g>
	</g>
</svg>
