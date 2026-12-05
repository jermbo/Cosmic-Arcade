<script lang="ts">
	let { label, on, onChange, hint }: { label: string; on: boolean; onChange: (v: boolean) => void; hint?: string } = $props();
</script>

<label class="setting toggle">
	<span>{label}{#if hint}<small>{hint}</small>{/if}</span>
	<input type="checkbox" role="switch" checked={on} onchange={(e) => onChange(e.currentTarget.checked)} />
</label>
