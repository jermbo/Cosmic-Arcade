<script lang="ts">
	let { done, needed, label }: { done: number; needed: number; label: string } = $props();
</script>

<progress class="meter" value={done} max={needed || 1} aria-label={label}></progress>

<style>
	/* Each browser has its own name for the filled part, and one rule cannot hold both. */
	.meter {
		appearance: none;
		display: block;
		width: 100%;
		height: 0.75rem;
		padding: 2px;
		border: 0;
		background: var(--panel-low);
		box-shadow: inset 0 0 0 2px var(--stroke);
	}

	.meter::-webkit-progress-bar {
		background: none;
	}

	.meter::-webkit-progress-value {
		background: var(--green);
		box-shadow: inset 0 2px #fff4;
	}

	.meter::-moz-progress-bar {
		background: var(--green);
		box-shadow: inset 0 2px #fff4;
	}

	@media (prefers-reduced-motion: no-preference) {
		.meter::-webkit-progress-value { transition: inline-size 460ms var(--land) var(--lands); }
		.meter::-moz-progress-bar { transition: inline-size 460ms var(--land) var(--lands); }
	}
</style>
