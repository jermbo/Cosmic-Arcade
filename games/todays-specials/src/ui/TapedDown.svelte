<script lang="ts">
	// Tape slaps over the top corners and a note swings in.
	let { note }: { note: string } = $props();
</script>

<div class="taped" aria-hidden="true"><span class="strip one"></span><span class="strip two"></span><p class="slip">{note}</p></div>
