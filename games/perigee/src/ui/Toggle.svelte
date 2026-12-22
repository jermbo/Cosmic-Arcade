<script lang="ts">
	let { label, on, onChange, hint }: { label: string; on: boolean; onChange: (on: boolean) => void; hint?: string } = $props();
</script>

<label class="setting">
	<span>{label}{#if hint}<small>{hint}</small>{/if}</span>
	<input type="checkbox" role="switch" checked={on} onchange={(event) => onChange(event.currentTarget.checked)} />
</label>
