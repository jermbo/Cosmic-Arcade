<script lang="ts">
	import { SCENE, sceneLayers } from '../../art/scene.ts';
</script>

<svg class="scene" viewBox="0 0 {SCENE.width} {SCENE.height}" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges" aria-hidden="true">
	{#each sceneLayers as { name, path } (name)}<path class="scene__{name}" d={path} />{/each}
</svg>

<style>
	/* The same farm by day and by night. At night the windows are lit. */
	.scene {
		--sky: #8fd0ee;
		--horizon: #dff3ea;
		--star: transparent;
		--orb: #ffe27a;
		--cloud: #ffffff;
		--far: #86bf6a;
		--near: #5f9e48;
		--trunk: #7a4a25;
		--tree: #3f7d4a;
		--roof: #7b3b2b;
		--barn: #c9503f;
		--trim: #fff1d6;
		--door: #8c4f24;
		--window: #6fb4d6;
		--soil: #8a5a33;
		--leaf: #a7d65c;
		--pumpkin: #f08c2e;
		--fence: #d9a466;

		display: block;
		width: 100%;
		height: 100%;
		background: linear-gradient(var(--sky), var(--horizon));
	}

	:global(:root[data-theme='dark']) .scene {
		--sky: #141832;
		--horizon: #3a3560;
		--star: #fff3c4;
		--orb: #f4ecd0;
		--cloud: #2c2d52;
		--far: #233a45;
		--near: #1b2b30;
		--trunk: #1a1416;
		--tree: #15262c;
		--roof: #2a1a26;
		--barn: #5b2c33;
		--trim: #8d6a5c;
		--door: #35202a;
		--window: #ffcf66;
		--soil: #2a1d1f;
		--leaf: #3d5f3c;
		--pumpkin: #b5642c;
		--fence: #574036;
	}

	/* The farm follows the season that is open in the calendar. */
	:global(:root[data-season='summer']) .scene { --far: #78b552; --near: #4f933a; --leaf: #f2d04a; }
	:global(:root[data-season='fall']) .scene { --sky: #f0c890; --horizon: #fbeccb; --far: #d79a48; --near: #b5752f; --tree: #b8501f; --leaf: #d8b04a; }
	:global(:root[data-season='winter']) .scene { --sky: #b9d3e6; --horizon: #eef5f9; --far: #e3eef4; --near: #f7fbfd; --tree: #56808a; --roof: #f2f8fb; --soil: #c9d8e2; --leaf: #dfeaf1; --pumpkin: #dfeaf1; --orb: #fff3cf; }
	:global(:root[data-season='summer'][data-theme='dark']) .scene { --far: #24433c; --near: #1b3029; --leaf: #7a7434; }
	:global(:root[data-season='fall'][data-theme='dark']) .scene { --sky: #1f1730; --horizon: #54354f; --far: #4a3130; --near: #35211f; --tree: #56271f; --leaf: #6e5a2c; }
	:global(:root[data-season='winter'][data-theme='dark']) .scene { --sky: #10192f; --horizon: #35486b; --far: #5d7590; --near: #7d94ab; --tree: #22384a; --roof: #8ba2b8; --soil: #5d7288; --leaf: #6d8399; --pumpkin: #6d8399; }

	/* Once, when you open the page: the sun or the moon comes up, and the clouds drift in. Then the picture rests. */
	@media (prefers-reduced-motion: no-preference) {
		.scene__orb { animation: 1100ms cubic-bezier(0.2, 0.8, 0.3, 1) both sunrise; }
		.scene__cloud { animation: 1900ms cubic-bezier(0.1, 0.7, 0.3, 1) both drift; }
		:global(:root[data-theme='dark']) .scene__orb { animation-name: moonrise; }
		:global(:root[data-theme='dark']) .scene__star { animation: 1200ms steps(5) 300ms both twinkle; }
	}

	@keyframes sunrise { from { transform: translate(-14px, 26px); } }
	@keyframes moonrise { from { transform: translate(-14px, 26px); } }
	@keyframes drift { from { transform: translateX(-13px); } }
	@keyframes twinkle { 0% { opacity: 0; } 60% { opacity: 1; } 80% { opacity: 0.4; } }

	.scene__star { fill: var(--star); }
	.scene__orb { fill: var(--orb); }
	.scene__cloud { fill: var(--cloud); }
	.scene__far { fill: var(--far); }
	.scene__near { fill: var(--near); }
	.scene__trunk { fill: var(--trunk); }
	.scene__tree { fill: var(--tree); }
	.scene__roof { fill: var(--roof); }
	.scene__barn { fill: var(--barn); }
	.scene__trim { fill: var(--trim); }
	.scene__door { fill: var(--door); }
	.scene__window { fill: var(--window); }
	.scene__soil { fill: var(--soil); }
	.scene__leaf { fill: var(--leaf); }
	.scene__pumpkin { fill: var(--pumpkin); }
	.scene__fence { fill: var(--fence); }
</style>
