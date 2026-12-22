<!-- The lab: hidden dev tools. Look up a puzzle by code, make your own, check variety, and test shortcuts. -->
<script lang="ts">
	import { audio } from '../app/audio.ts';
	import type { LabTab } from '../app/dev.svelte.ts';
	import { labView } from '../app/dev.svelte.ts';
	import type { SaveData } from '../app/save.ts';
	import type { Puzzle } from '../core/types.ts';
	import LabLook from './LabLook.svelte';
	import LabMake from './LabMake.svelte';
	import LabTools from './LabTools.svelte';
	import LabVariety from './LabVariety.svelte';
	import Page from './Page.svelte';

	interface LabProps {
		data: SaveData;
		today: string;
		onPlay: (p: Puzzle, code: string) => void;
		onUpdate: (fn: (d: SaveData) => SaveData) => void;
		onBack: () => void;
	}

	let { data, today, onPlay, onUpdate, onBack }: LabProps = $props();

	const TABS: { id: LabTab; name: string }[] = [
		{ id: 'look', name: 'Look up' },
		{ id: 'make', name: 'Make' },
		{ id: 'variety', name: 'Variety' },
		{ id: 'tools', name: 'Tools' },
	];

	const go = (tab: LabTab) => {
		labView.tab = tab;
		audio.play('ui');
	};
	/** Opens a code in Look up (from a list in another tab). */
	const look = (code: string) => {
		labView.code = code;
		go('look');
	};
</script>

<Page title="Lab" {onBack}>
	<div class="tabs lab-tabs" role="tablist">
		{#each TABS as t (t.id)}
			<button type="button" role="tab" aria-selected={labView.tab === t.id} class={labView.tab === t.id ? 'on' : ''} onclick={() => go(t.id)}>
				{t.name}
			</button>
		{/each}
	</div>
	<div class="lab">
		{#if labView.tab === 'look'}
			<LabLook {data} {today} {onPlay} onEdit={() => go('make')} />
		{:else if labView.tab === 'make'}
			<LabMake {data} {onPlay} />
		{:else if labView.tab === 'variety'}
			<LabVariety {today} onLook={look} />
		{:else}
			<LabTools {data} {onUpdate} />
		{/if}
	</div>
</Page>
