<script lang="ts">
	import Sheet from './Sheet.svelte';

	let { title, text, yes, onYes, onClose }: { title: string; text: string; yes: string; onYes: () => void; onClose: () => void } = $props();

	const confirm = () => {
		onClose();
		onYes();
	};
</script>

<Sheet {title} {onClose}>
	<p>{text}</p>
	<div class="row">
		<button type="button" class="btn danger" onclick={confirm}>{yes}</button>
		<button type="button" class="btn" onclick={() => onClose()}>Keep it</button>
	</div>
</Sheet>
