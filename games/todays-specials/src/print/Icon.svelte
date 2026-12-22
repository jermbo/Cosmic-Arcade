<script lang="ts">
	import type { IconName } from './parts.ts';
	import { ICONS } from './parts.ts';

	let { name }: { name: IconName } = $props();
</script>

<svg class="icon" viewBox="0 0 64 64" aria-hidden="true"><path d={ICONS[name]} /></svg>
