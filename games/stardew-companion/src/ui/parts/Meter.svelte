<script lang="ts">
	let { done, needed, label }: { done: number; needed: number; label: string } = $props();
</script>

<div class="meter" role="progressbar" aria-label={label} aria-valuenow={done} aria-valuemin={0} aria-valuemax={needed}>
	<span class="meter__fill" style:--part={needed ? done / needed : 0}></span>
</div>

<style>
	.meter {
		height: 0.75rem;
		background: var(--panel-low);
		box-shadow: inset 0 0 0 2px var(--stroke);
		padding: 2px;
		overflow: hidden;
	}

	.meter__fill {
		display: block;
		height: 100%;
		background: var(--green);
		transform: scaleX(var(--part));
		transform-origin: left;
		box-shadow: inset 0 2px #fff4;
	}

	@media (prefers-reduced-motion: no-preference) {
		.meter__fill {
			transition: transform 460ms var(--land) var(--lands);
		}
	}
</style>
