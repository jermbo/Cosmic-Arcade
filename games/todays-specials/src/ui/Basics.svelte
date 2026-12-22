<script lang="ts">
	import { app } from './app.svelte.ts';
</script>

<button type="button" class="btn" onclick={() => app.go({ name: 'rules' })}>Rules</button>
<button type="button" class="btn" onclick={() => app.go({ name: 'settings' })}>Settings</button>
