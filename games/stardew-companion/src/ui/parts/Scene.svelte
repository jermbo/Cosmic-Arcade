<script lang="ts">
	import { SCENE, sceneLayers } from '../../art/scene.ts';
</script>

<svg class="scene" viewBox="0 0 {SCENE.width} {SCENE.height}" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges" aria-hidden="true">
	{#each sceneLayers as { name, path } (name)}<path class="scene__{name}" d={path} />{/each}
</svg>

<style>
	/* The same farm by day and by night. At night the windows are lit. */
	.scene {
		--sky: light-dark(#8fd0ee, #141832);
		--horizon: light-dark(#dff3ea, #3a3560);
		--star: light-dark(transparent, #fff3c4);
		--orb: light-dark(#ffe27a, #f4ecd0);
		--cloud: light-dark(#ffffff, #2c2d52);
		--far: light-dark(#86bf6a, #233a45);
		--near: light-dark(#5f9e48, #1b2b30);
		--trunk: light-dark(#7a4a25, #1a1416);
		--tree: light-dark(#3f7d4a, #15262c);
		--roof: light-dark(#7b3b2b, #2a1a26);
		--barn: light-dark(#c9503f, #5b2c33);
		--trim: light-dark(#fff1d6, #8d6a5c);
		--door: light-dark(#8c4f24, #35202a);
		--window: light-dark(#6fb4d6, #ffcf66);
		--soil: light-dark(#8a5a33, #2a1d1f);
		--leaf: light-dark(#a7d65c, #3d5f3c);
		--pumpkin: light-dark(#f08c2e, #b5642c);
		--fence: light-dark(#d9a466, #574036);

		display: block;
		width: 100%;
		height: 100%;
		background: linear-gradient(var(--sky), var(--horizon));
	}

	/* The farm follows the season that is open in the calendar. */
	:global(:root[data-season='summer']) .scene {
		--far: light-dark(#78b552, #24433c);
		--near: light-dark(#4f933a, #1b3029);
		--leaf: light-dark(#f2d04a, #7a7434);
	}

	:global(:root[data-season='fall']) .scene {
		--sky: light-dark(#f0c890, #1f1730);
		--horizon: light-dark(#fbeccb, #54354f);
		--far: light-dark(#d79a48, #4a3130);
		--near: light-dark(#b5752f, #35211f);
		--tree: light-dark(#b8501f, #56271f);
		--leaf: light-dark(#d8b04a, #6e5a2c);
	}

	:global(:root[data-season='winter']) .scene {
		--sky: light-dark(#b9d3e6, #10192f);
		--horizon: light-dark(#eef5f9, #35486b);
		--far: light-dark(#e3eef4, #5d7590);
		--near: light-dark(#f7fbfd, #7d94ab);
		--tree: light-dark(#56808a, #22384a);
		--roof: light-dark(#f2f8fb, #8ba2b8);
		--soil: light-dark(#c9d8e2, #5d7288);
		--leaf: light-dark(#dfeaf1, #6d8399);
		--pumpkin: light-dark(#dfeaf1, #6d8399);
		--orb: light-dark(#fff3cf, #f4ecd0);
	}

	/* Once, when you open the page: the sun or the moon comes up, and the clouds drift in. Then the picture rests. */
	@media (prefers-reduced-motion: no-preference) {
		.scene__orb { animation: 1100ms cubic-bezier(0.2, 0.8, 0.3, 1) both sunrise; }
		.scene__cloud { animation: 1900ms cubic-bezier(0.1, 0.7, 0.3, 1) both drift; }
		.scene__star { animation: 1200ms steps(5) 300ms both twinkle; }
	}

	@keyframes sunrise { from { transform: translate(-14px, 26px); } }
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
