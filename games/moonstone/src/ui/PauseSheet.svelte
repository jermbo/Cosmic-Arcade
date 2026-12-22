<script lang="ts">
	import Sheet from './Sheet.svelte';

	let { onResume, onSettings, onEnd, onHome }: { onResume: () => void; onSettings: () => void; onEnd: () => void; onHome: () => void } = $props();
	let asksToEnd = $state(false);
</script>

<Sheet label="Paused" onClose={onResume}>
	<h2>Paused</h2>
	{#if asksToEnd}
		<p>End this game now? You keep the score and the coins.</p>
		<div class="row">
			<button type="button" class="btn" onclick={() => (asksToEnd = false)}>Not yet</button>
			<button type="button" class="btn primary" onclick={onEnd}>End game</button>
		</div>
	{:else}
		<button type="button" class="btn primary wide" onclick={onResume}>Keep playing</button>
		<button type="button" class="btn wide" onclick={onSettings}>Settings</button>
		<button type="button" class="btn wide" onclick={() => (asksToEnd = true)}>End game</button>
		<button type="button" class="btn ghost wide" onclick={onHome}>Save and go home</button>
	{/if}
</Sheet>
