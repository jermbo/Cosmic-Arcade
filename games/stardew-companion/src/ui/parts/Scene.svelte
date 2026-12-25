<script lang="ts">
	import { SCENE, sceneLayers } from '../../art/scene.ts';
</script>

<svg class="scene" viewBox="0 0 {SCENE.width} {SCENE.height}" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges" aria-hidden="true">
	{#each sceneLayers as { name, path } (name)}<path class="scene__{name}" d={path} />{/each}
</svg>

<style>
	/* The same farm by day and by night. At night the windows are lit. */
	.scene {
		display: block;
		width: 100%;
		height: 100%;
		background: linear-gradient(light-dark(#8fd0ee, #141832), light-dark(#dff3ea, #3a3560));
	}

	.scene__star { fill: light-dark(transparent, #fff3c4); }
	.scene__orb { fill: light-dark(#ffe27a, #f4ecd0); }
	.scene__cloud { fill: light-dark(#ffffff, #2c2d52); }
	.scene__far { fill: light-dark(#86bf6a, #233a45); }
	.scene__near { fill: light-dark(#5f9e48, #1b2b30); }
	.scene__trunk { fill: light-dark(#7a4a25, #1a1416); }
	.scene__tree { fill: light-dark(#3f7d4a, #15262c); }
	.scene__roof { fill: light-dark(#7b3b2b, #2a1a26); }
	.scene__barn { fill: light-dark(#c9503f, #5b2c33); }
	.scene__trim { fill: light-dark(#fff1d6, #8d6a5c); }
	.scene__door { fill: light-dark(#8c4f24, #35202a); }
	.scene__window { fill: light-dark(#6fb4d6, #ffcf66); }
	.scene__soil { fill: light-dark(#8a5a33, #2a1d1f); }
	.scene__leaf { fill: light-dark(#a7d65c, #3d5f3c); }
	.scene__pumpkin { fill: light-dark(#f08c2e, #b5642c); }
	.scene__fence { fill: light-dark(#d9a466, #574036); }
</style>
