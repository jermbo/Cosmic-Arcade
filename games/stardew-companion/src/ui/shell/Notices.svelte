<script lang="ts">
	import { store } from '../../state/save.svelte.ts';
	import { update } from '../../state/update.svelte.ts';
	import { downloadJson } from '../save-file.ts';
</script>

{#if update.isReady}
	<div class="notice panel panel--padded" role="status">
		<p><strong>A new version is ready.</strong></p>
		<div class="wrap">
			<button class="button button--main" type="button" onclick={update.install}>Update</button>
			<button class="button button--plain" type="button" onclick={update.later}>Later</button>
		</div>
	</div>
{/if}

{#if store.damaged !== null}
	<div class="notice panel panel--padded" role="alert">
		<p><strong>I can't read your saved farms.</strong> Nothing is deleted. Changes are not saved until you start again or import a backup.</p>
		<div class="wrap">
			<button class="button button--main" type="button" onclick={() => downloadJson('stardew-companion-damaged.json', store.damaged ?? '')}>Download the save</button>
			<button class="button button--plain" type="button" onclick={store.startAgain}>Start again</button>
		</div>
	</div>
{/if}

{#if store.isFull}
	<p class="notice panel panel--padded" role="alert"><strong>Your last change is not saved.</strong> The browser has no room left. Export a backup in Settings.</p>
{/if}

<style>
	.notice {
		display: grid;
		gap: 0.6rem;
		margin-bottom: 1.25rem;
	}
</style>
