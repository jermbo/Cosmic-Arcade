<!-- The art of every piece, once. PieceArt shows a copy with <use>, so 64 pieces stay light. -->
<script lang="ts">
	import { circlePath, CLOUD, DOME, ROCKET, ROCKET_FINS, ROCKET_FLAME, SAUCER, STAR, starPath, SUN } from './shapes.ts';
</script>

<!-- A clay shape: a darker side below, then the top. `turn` tilts both the same way. -->
{#snippet clay(path: string, kind = '', turn = '')}
	<g transform="translate(0 5)"><path class="clay-side {kind}" d={path} transform={turn} /></g>
	<path class="clay-top {kind}" d={path} transform={turn} />
{/snippet}

<svg class="charm-defs" aria-hidden="true">
	<defs>
		<clipPath id="swirl-clip"><circle cx="50" cy="48" r="38" /></clipPath>
		<clipPath id="ring-front"><rect x="-10" y="50" width="120" height="60" /></clipPath>
		<radialGradient id="pearl" cx="0.36" cy="0.3" r="0.8">
			<stop offset="0" stop-color="#ffffff" />
			<stop offset="0.42" stop-color="#f3ecff" />
			<stop offset="0.72" stop-color="#cfd9ff" />
			<stop offset="1" stop-color="#f4c4e4" />
		</radialGradient>
		<radialGradient id="glow">
			<stop offset="0.35" stop-color="#fff6d8" stop-opacity="0.95" />
			<stop offset="1" stop-color="#ffd877" stop-opacity="0" />
		</radialGradient>

		<symbol id="charm-sun" viewBox="0 0 100 100">
			{@render clay(SUN)}
			<circle class="clay-light" cx="50" cy="50" r="22" />
			<path class="shine" d="M 37 45 C 39 38 45 35 51 35" />
		</symbol>

		<symbol id="charm-cloud" viewBox="0 0 100 100">
			{@render clay(CLOUD)}
			<path class="mark" d="M 51 34 C 56 37 59 41 60 46" />
			<path class="shine" d="M 27 44 C 27 36 33 32 39 33" />
		</symbol>

		<symbol id="charm-star" viewBox="0 0 100 100">
			{@render clay(STAR)}
			<path class="shine" d="M 36 44 L 45 42 L 49 31" />
		</symbol>

		<symbol id="charm-swirl" viewBox="0 0 100 100">
			{@render clay(circlePath(50, 48, 38))}
			<g clip-path="url(#swirl-clip)">
				<path class="mark wide" d="M 6 38 C 26 52 44 22 62 34 C 76 43 84 36 96 30" />
				<path class="mark wide" d="M 6 66 C 26 78 42 50 60 60 C 74 68 84 62 96 56" />
			</g>
			<path class="shine" d="M 25 36 C 28 28 33 23 40 20" />
		</symbol>

		<symbol id="charm-ringed" viewBox="0 0 100 100">
			<g transform="rotate(-20 50 50)">
				<ellipse class="ring-line" cx="50" cy="50" rx="45" ry="14" />
				<ellipse class="ring-fill" cx="50" cy="50" rx="45" ry="14" />
			</g>
			{@render clay(circlePath(50, 48, 30))}
			<g transform="rotate(-20 50 50)" clip-path="url(#ring-front)">
				<ellipse class="ring-line" cx="50" cy="50" rx="45" ry="14" />
				<ellipse class="ring-fill" cx="50" cy="50" rx="45" ry="14" />
			</g>
			<path class="shine" d="M 31 39 C 34 31 39 27 46 25" />
		</symbol>

		<symbol id="charm-rocket" viewBox="0 0 100 100">
			<g transform="rotate(38 50 50)">
				<path class="flame" d={ROCKET_FLAME} />
			</g>
			{@render clay(ROCKET_FINS, 'deep', 'rotate(38 50 50)')}
			{@render clay(ROCKET, '', 'rotate(38 50 50)')}
			<g transform="rotate(38 50 50)">
				<circle class="window" cx="50" cy="38" r="10" />
			</g>
			<path class="shine" d="M 47 34 C 51 28 57 23 64 20" />
		</symbol>

		<symbol id="charm-ufo" viewBox="0 0 100 100">
			<path class="glass" d={DOME} />
			<path class="shine" d="M 35 41 C 36 33 41 28 47 27" />
			{@render clay(SAUCER)}
			<circle class="lamp" cx="24" cy="61" r="5.5" />
			<circle class="lamp" cx="50" cy="65" r="5.5" />
			<circle class="lamp" cx="76" cy="61" r="5.5" />
		</symbol>

		<symbol id="charm-moonstone" viewBox="0 0 100 100">
			<circle cx="50" cy="50" r="50" fill="url(#glow)" />
			<circle class="pearl-side" cx="50" cy="54" r="38" />
			<circle class="pearl" cx="50" cy="49" r="38" fill="url(#pearl)" />
			<path class="face-line" d="M 29 49 C 32 54 39 54 42 49 M 58 49 C 61 54 68 54 71 49 M 45 60 C 47 63 53 63 55 60" />
			<circle class="cheek" cx="29" cy="59" r="5" />
			<circle class="cheek" cx="71" cy="59" r="5" />
		</symbol>

		<symbol id="light-tail" viewBox="0 0 100 100">
			<path class="streak-back" d="M 12 24 H 88 M 3 50 H 97 M 12 76 H 88" />
			<path class="streak-front" d="M 12 24 H 88 M 3 50 H 97 M 12 76 H 88" />
			<circle class="burst-front" cx="50" cy="50" r="33" />
		</symbol>

		<symbol id="light-burst" viewBox="0 0 100 100">
			<path class="burst-back" d={starPath(8, 52, 36, 0.12)} />
			<path class="burst-front" d={starPath(8, 45, 34, 0.12)} transform="rotate(22.5 50 50)" />
		</symbol>
	</defs>
</svg>
