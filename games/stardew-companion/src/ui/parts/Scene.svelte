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
