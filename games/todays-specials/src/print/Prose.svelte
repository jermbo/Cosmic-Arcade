<script lang="ts">
	import type { Block } from '../core/rulebook.ts';
	import Markdown from '../ui/Markdown.svelte';

	let { blocks, className }: { blocks: Block[]; className?: string } = $props();
</script>

<div class="prose{className ? ` ${className}` : ''}"><Markdown blocks={blocks.filter((b) => b.kind !== 'rule' && b.kind !== 'table')} /></div>
