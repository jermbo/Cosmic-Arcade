<!-- A color's symbol. Hidden unless the Color shapes setting is on (or the device asks for more contrast). -->
<script module lang="ts">
	/** Ruby circle, cobalt triangle, amber square, jade diamond. */
	const SHAPE_PATHS = [
		'M 6 1.4 A 4.6 4.6 0 1 1 5.99 1.4 Z',
		'M 6 1 L 11.2 10.6 L 0.8 10.6 Z',
		'M 1.8 1.8 L 10.2 1.8 L 10.2 10.2 L 1.8 10.2 Z',
		'M 6 0.6 L 11.4 6 L 6 11.4 L 0.6 6 Z',
	];
</script>

<script lang="ts">
	let { c }: { c: number } = $props();
</script>

<span class="shape" aria-hidden="true"><svg viewBox="0 0 12 12"><path d={SHAPE_PATHS[c]} fill="currentColor" stroke-linejoin="round" /></svg></span>
