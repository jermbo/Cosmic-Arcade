<script lang="ts" generics="Value extends string">
	/** A few options, and one of them is picked. */
	let { legend, options, value = $bindable() }: { legend: string; options: { value: Value; label: string; note?: string }[]; value: Value } = $props();
	const name = $props.id();
</script>

<fieldset class="choice">
	<legend class="choice__legend">{legend}</legend>
	<div class="choice__options">
		{#each options as option (option.value)}
			<label class="choice__option panel">
				<input class="choice__input" type="radio" {name} value={option.value} bind:group={value} />
				<span><strong>{option.label}</strong>{#if option.note}<br /><span class="choice__note">{option.note}</span>{/if}</span>
			</label>
		{/each}
	</div>
</fieldset>

<style>
	.choice {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	.choice__legend {
		padding: 0 0 0.5rem;
		font: 600 1.15rem/1.2 var(--font-title);
	}

	.choice__options {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
		gap: 0.6rem;
	}

	.choice__option {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 3.5rem;
		padding: 0.6rem 0.9rem;
		cursor: pointer;
	}

	.choice__option:has(:checked) {
		--panel: var(--gold);
		--panel-high: light-dark(#ffe08a, #ffd67d);
		--panel-low: light-dark(#d79a24, #c98a22);
		color: var(--gold-ink);
	}

	.choice__option:has(:focus-visible) {
		outline: var(--pixel) solid var(--focus);
		outline-offset: var(--pixel);
	}

	.choice__input {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		margin: 0;
		accent-color: #3a2312;
	}

	.choice__note {
		font-size: 0.875rem;
	}
</style>
