<script lang="ts">
	let { label, hint, on, onChange }: { label: string; hint: string; on: boolean; onChange: (on: boolean) => void } = $props();
</script>

<label class="note toggle">
	<span><strong>{label}</strong><small>{hint}</small></span>
	<input type="checkbox" role="switch" checked={on} onchange={(e) => onChange(e.currentTarget.checked)} />
</label>
