<!-- One row of buttons for each part of a set, to mix your own. -->
<script lang="ts" generics="Values extends object">
	interface ChoicesProps {
		/** What each part is called, in order. */
		labels: Partial<Record<keyof Values, string>>;
		options: Record<keyof Values, Record<string, { label: string }>>;
		inUse: Values;
		onPick: (values: Partial<Values>) => void;
	}

	let { labels, options, inUse, onPick }: ChoicesProps = $props();
	const parts = $derived(Object.keys(labels) as (keyof Values & string)[]);
</script>

{#each parts as part (part)}
	<div class="lab-choice">
		<h3 id="lab-{part}">{labels[part]}</h3>
		<div class="lab-options" role="group" aria-labelledby="lab-{part}">
			{#each Object.entries(options[part]) as [id, option] (id)}
				<button type="button" aria-pressed={inUse[part] === id} onclick={() => onPick({ [part]: id } as Partial<Values>)}>{option.label}</button>
			{/each}
		</div>
	</div>
{/each}
