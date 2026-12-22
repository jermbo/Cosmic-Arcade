<!-- The art of the three powers: the ice fire of a comet, the burning ring of a supernova, and the moonstone. -->
<script lang="ts">
	import { closedPath, pointsAround } from './shapes.ts';
	import type { Point } from './shapes.ts';

	const MIDDLE: Point = [50, 50];

	/** A flame to the right of the middle: wide at the stone, and it thins out to `tip`. `wave` bends its edge. */
	const flame = (halfWidth: number, tip: number, wave: number) =>
		`M 50 ${50 - halfWidth} C ${50 + tip * 0.35} ${50 - halfWidth - wave} ${50 + tip * 0.6} ${50 - halfWidth * 0.25} ${50 + tip} 50 C ${50 + tip * 0.6} ${50 + halfWidth * 0.25} ${50 + tip * 0.35} ${50 + halfWidth + wave} 50 ${50 + halfWidth} Z`;
	const COMET_FLAMES = [
		{ path: flame(36, 60, 3), paint: 'url(#comet-fire)' },
		{ path: flame(25, 55, 2), paint: '#a9d4ff' },
		{ path: flame(13, 57, 0), paint: '#ffffff' },
	];
	const COMET_SPARKS = [[88, 31, 2.6], [98, 38, 1.8], [84, 72, 2.2], [97, 63, 2.8]];

	/** Curved tongues of fire around a star. All of them lean the same way, so it looks like it turns. */
	const corona = (count: number, near: number, far: number, lean: number) => {
		const from = pointsAround(count, near, MIDDLE);
		const step = 360 / count;
		return from
			.map(([x, y], index) => {
				const angle = -90 + index * step;
				const [tip] = pointsAround(1, far * (index % 2 ? 0.86 : 1), MIDDLE, angle + lean);
				const [bend] = pointsAround(1, (near + far) / 2, MIDDLE, angle + lean * 0.2);
				const [back] = pointsAround(1, (near + far) / 2, MIDDLE, angle + step * 0.75);
				const next = from[(index + 1) % count];
				return `M ${x} ${y} Q ${bend[0]} ${bend[1]} ${tip[0]} ${tip[1]} Q ${back[0]} ${back[1]} ${next[0]} ${next[1]} L 50 50 Z`;
			})
			.join(' ');
	};

	const OPAL = ['#9fd8ff', '#d9b8ff', '#ffc2de', '#ffe6ab', '#b4ffe2', '#a7c4ff'];
	const FACETS = 12;
	const outer = pointsAround(FACETS, 43, MIDDLE);
	const inner = pointsAround(FACETS, 25, MIDDLE, -75);
	/** The outside of the moonstone: one triangle on each edge, and one between two edges. */
	const opalFacets = outer.flatMap((corner, index) => {
		const next = outer[(index + 1) % FACETS];
		const before = inner.at(index - 1)!;
		return [
			{ path: closedPath([corner, next, inner[index]]), color: OPAL[index % OPAL.length], strength: 0.95 },
			{ path: closedPath([corner, inner[index], before]), color: OPAL[(index + 2) % OPAL.length], strength: 0.6 },
		];
	});
</script>

<svg class="stone-defs" aria-hidden="true">
	<defs>
		<linearGradient id="comet-fire">
			<stop offset="0" stop-color="#5aa2ff" />
			<stop offset="1" stop-color="#2f62ff" stop-opacity="0.55" />
		</linearGradient>
		<radialGradient id="comet-glow">
			<stop offset="0.25" stop-color="#6fb2ff" stop-opacity="0.85" />
			<stop offset="1" stop-color="#3f7dff" stop-opacity="0" />
		</radialGradient>
		<radialGradient id="nova-glow">
			<stop offset="0.45" stop-color="#ff5b8c" stop-opacity="0.8" />
			<stop offset="1" stop-color="#8d4dff" stop-opacity="0" />
		</radialGradient>
		<radialGradient id="nova-fire" gradientUnits="userSpaceOnUse" cx="50" cy="50" r="54">
			<stop offset="0.6" stop-color="#ffb14a" />
			<stop offset="0.8" stop-color="#ff5a5f" />
			<stop offset="1" stop-color="#b04dff" />
		</radialGradient>
		<radialGradient id="opal-heart" cx="0.42" cy="0.36" r="0.75">
			<stop offset="0" stop-color="#ffffff" />
			<stop offset="0.55" stop-color="#eaf2ff" />
			<stop offset="1" stop-color="#b9c8f5" />
		</radialGradient>
		<radialGradient id="opal-glow">
			<stop offset="0.6" stop-color="#dcebff" stop-opacity="0.8" />
			<stop offset="1" stop-color="#b9a4ff" stop-opacity="0" />
		</radialGradient>

		<symbol id="light-comet" viewBox="0 0 100 100">
			<ellipse cx="50" cy="50" rx="60" ry="42" fill="url(#comet-glow)" />
			{#each [1, -1] as way (way)}
				<g transform="translate(50 50) scale({way}) translate(-50 -50)">
					{#each COMET_FLAMES as { path, paint } (path)}<path d={path} fill={paint} />{/each}
					{#each COMET_SPARKS as [x, y, size] (x)}<circle cx={x} cy={y} r={size} fill="#dcefff" />{/each}
				</g>
			{/each}
		</symbol>

		<symbol id="light-supernova" viewBox="0 0 100 100">
			<circle cx="50" cy="50" r="60" fill="url(#nova-glow)" />
			<path d={corona(14, 32, 56, 24)} fill="url(#nova-fire)" />
			<path d={corona(14, 32, 46, 20)} fill="#ffd673" />
			<circle cx="50" cy="50" r="35" fill="#fff6d8" />
		</symbol>

		<symbol id="stone-moonstone" viewBox="0 0 100 100">
			<circle cx="50" cy="50" r="60" fill="url(#opal-glow)" />
			<path class="moonstone-under" d={closedPath(outer)} transform="translate(0 4)" />
			<path d={closedPath(outer)} fill="#f3f6ff" />
			{#each opalFacets as { path, color, strength } (path)}<path d={path} fill={color} fill-opacity={strength} />{/each}
			<path d={closedPath(inner)} fill="url(#opal-heart)" />
			<path d="M 57 33 A 18 18 0 1 0 67 58 A 14.5 14.5 0 1 1 57 33 Z" fill="#7d8fd0" fill-opacity="0.8" />
			<path class="stone-shine" d="M 17 38 L 27 24 L 40 16" />
			<path class="stone-rim bright" d={closedPath(outer)} />
		</symbol>
	</defs>
</svg>
