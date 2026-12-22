<!-- The art of every piece, drawn once. PieceArt shows it with <use>. -->
<script lang="ts">
	import type { Stone } from '../core/types.ts';
	import { STONES } from '../core/types.ts';
	import { CUTS, facetPaint } from './cuts.ts';
	import { closedPath, pointsAround } from './shapes.ts';
	import StoneSign from './StoneSign.svelte';

	/** Pale lines inside each stone. */
	const VEINS: Record<Stone, string> = {
		garnet: 'M 10 66 C 34 52 44 74 92 44 M 22 20 C 40 34 60 18 84 30',
		sapphire: 'M 6 38 C 30 48 52 24 96 40 M 12 78 C 40 62 62 88 92 70',
		amber: 'M 20 34 C 44 48 60 30 84 48 M 22 74 C 44 66 58 84 82 72',
		jade: 'M 6 60 C 28 40 46 74 66 52 C 78 40 88 50 96 40 M 24 24 C 40 32 58 16 76 26',
		amethyst: 'M 14 30 L 50 44 L 88 24 M 14 62 L 46 74 L 88 58',
		copper: 'M 14 46 C 34 60 56 34 88 54 M 34 78 C 48 68 60 82 70 72',
		rose: 'M 14 58 C 36 46 56 70 88 54 M 26 80 C 46 72 58 88 76 78',
	};

	const RAY_COUNT = 16;
	/** The rays of a supernova: long and short ones in turn. */
	const rays = pointsAround(RAY_COUNT, 1, [0, 0])
		.map(([x, y], index) => {
			const reach = index % 2 ? 44 : 53;
			const halfWidth = 5;
			return closedPath([[50 - y * halfWidth, 50 + x * halfWidth], [50 + x * reach, 50 + y * reach], [50 + y * halfWidth, 50 - x * halfWidth]]);
		})
		.join(' ');
</script>

<svg class="stone-defs" aria-hidden="true">
	<defs>
		<radialGradient id="stone-depth" cx="0.62" cy="0.72" r="0.75">
			<stop offset="0" stop-color="#fff" stop-opacity="0.34" />
			<stop offset="0.55" stop-color="#fff" stop-opacity="0" />
			<stop offset="1" stop-color="#000" stop-opacity="0.28" />
		</radialGradient>
		<linearGradient id="stone-gloss" x1="0" y1="0" x2="0.35" y2="1">
			<stop offset="0" stop-color="#fff" stop-opacity="0.55" />
			<stop offset="1" stop-color="#fff" stop-opacity="0.02" />
		</linearGradient>
		<radialGradient id="milk" cx="0.4" cy="0.34" r="0.78">
			<stop offset="0" stop-color="#ffffff" />
			<stop offset="0.45" stop-color="#e4e9f4" />
			<stop offset="0.8" stop-color="#a9b7d6" />
			<stop offset="1" stop-color="#7f8db6" />
		</radialGradient>
		<radialGradient id="sheen">
			<stop offset="0" stop-color="#8fd0ff" stop-opacity="0.95" />
			<stop offset="1" stop-color="#6aa9ff" stop-opacity="0" />
		</radialGradient>
		<radialGradient id="special-glow">
			<stop offset="0.3" stop-color="var(--glint)" stop-opacity="0.75" />
			<stop offset="1" stop-color="var(--glint)" stop-opacity="0" />
		</radialGradient>
		<clipPath id="moonstone-edge"><circle cx="50" cy="50" r="41" /></clipPath>

		{#each STONES as stone (stone)}
			{@const cut = CUTS[stone]}
			<clipPath id="edge-{stone}"><path d={cut.outline} /></clipPath>
			<symbol id="stone-{stone}" viewBox="0 0 100 100">
				<path class="stone-under" d={cut.outline} transform="translate(0 4)" />
				<g clip-path="url(#edge-{stone})">
					<path class="stone-base" d={cut.outline} />
					{#each cut.facets as facet (facet.path)}
						{@const paint = facetPaint(facet)}
						<path d={facet.path} fill={paint.fill} fill-opacity={paint.opacity} />
					{/each}
					<path class="stone-vein" d={VEINS[stone]} />
				</g>
				<path d={cut.table} fill="url(#stone-depth)" />
				<path class="stone-table" d={cut.table} />
				<g transform="translate({cut.middle[0] - 50} {cut.middle[1] - 50})">
					<g class="sign carved" transform="translate(-0.8 -1.8)"><StoneSign {stone} /></g>
					<g class="sign"><StoneSign {stone} /></g>
				</g>
				<path class="stone-rim" d={cut.outline} />
			</symbol>
		{/each}

		<symbol id="stone-moonstone" viewBox="0 0 100 100">
			<circle class="moonstone-under" cx="50" cy="54" r="42" />
			<circle cx="50" cy="50" r="42" fill="url(#milk)" />
			<g clip-path="url(#moonstone-edge)">
				<ellipse cx="60" cy="62" rx="36" ry="22" transform="rotate(-32 60 62)" fill="url(#sheen)" />
				<path class="stone-vein bright" d="M 8 60 C 34 44 58 66 94 34" />
			</g>
			<path class="stone-shine" d="M 22 38 C 26 24 38 17 50 17" />
			<circle class="stone-rim bright" cx="50" cy="50" r="41" />
		</symbol>

		<symbol id="light-comet" viewBox="0 0 100 100">
			<ellipse cx="50" cy="50" rx="54" ry="34" fill="url(#special-glow)" />
			<path class="glint" d="M -4 50 L 50 42 L 104 50 L 50 58 Z M 4 27 L 50 23 L 96 27 L 50 31 Z M 4 73 L 50 69 L 96 73 L 50 77 Z" />
		</symbol>
		<symbol id="light-supernova" viewBox="0 0 100 100">
			<circle cx="50" cy="50" r="50" fill="url(#special-glow)" />
			<path class="glint" d={rays} />
		</symbol>
	</defs>
</svg>
