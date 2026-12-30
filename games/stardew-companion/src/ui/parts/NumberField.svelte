<script lang="ts">
	/** A whole number that you type. Other signs are left out, and an empty field goes back to the number it had. */
	let { id, label, value, most, onnumber }: { id?: string; label?: string; value: number; most: number; onnumber: (value: number) => void } = $props();
	let typed = $state<string | null>(null);

	function read(text: string) {
		typed = text.replace(/\D/g, '');
		if (typed) onnumber(Math.min(Number(typed), most));
	}
</script>

<input
	{id}
	class="field number-field"
	type="text"
	inputmode="numeric"
	autocomplete="off"
	aria-label={label}
	bind:value={() => typed ?? String(value), read}
	onfocus={(event) => event.currentTarget.select()}
	onblur={() => (typed = null)}
/>

<style>
	.number-field {
		min-width: 0;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
</style>
