<script lang="ts" module>
	const TABS = [
		{ label: 'Job', steps: ['job'] },
		{ label: 'Explore', steps: ['explore'] },
		{ label: 'Cook', steps: ['prep', 'cook'] },
		{ label: 'Present', steps: ['present', 'name'] },
	];
</script>

<script lang="ts">
	// The session in progress: its top bar, the job card, complications and each step.
	import { onMount } from 'svelte';
	import { app } from './app.svelte.ts';
	import Complication from './Complication.svelte';
	import Cook from './Cook.svelte';
	import Explore from './Explore.svelte';
	import JobCard from './JobCard.svelte';
	import JobStep from './JobStep.svelte';
	import Naming from './Naming.svelte';
	import Prep from './Prep.svelte';
	import Present from './Present.svelte';
	import Sheet from './Sheet.svelte';

	let open = $state<'job' | 'oops' | null>(null);
	const s = $derived(app.data.session);

	// Keeps the screen awake while the device sits on the table.
	onMount(() => {
		let lock: WakeLockSentinel | null = null;
		let gone = false;
		const ask = async () => {
			if (document.visibilityState !== 'visible') return;
			try {
				lock = (await navigator.wakeLock?.request('screen')) ?? null;
				if (gone) void lock?.release();
			} catch {
				// Not allowed here. The screen sleeps as usual.
			}
		};
		void ask();
		document.addEventListener('visibilitychange', ask);
		return () => {
			gone = true;
			document.removeEventListener('visibilitychange', ask);
			void lock?.release().catch(() => {});
		};
	});
</script>

{#if s}
	<main class="page session step-{s.step}">
		<header class="top">
			<button type="button" class="btn small" onclick={app.back} aria-label="Back to the diner. The session is saved.">←</button>
			<ol class="tabs">
				{#each TABS as t (t.label)}
					<li aria-current={t.steps.includes(s.step) ? 'step' : undefined}>{t.label}</li>
				{/each}
			</ol>
		</header>
		<div class="helpers">
			{#if s.step !== 'job'}
				<button type="button" class="btn small job-btn" onclick={() => (open = 'job')}>Job card</button>
			{/if}
			<button type="button" class="btn small" onclick={() => (open = 'oops')}>Something went sideways</button>
		</div>
		{#if s.step === 'job'}
			<JobStep {s} />
		{/if}
		{#if s.step === 'explore'}
			<Explore {s} />
		{/if}
		{#if s.step === 'prep'}
			<Prep {s} />
		{/if}
		{#if s.step === 'cook'}
			<Cook {s} paused={open !== null} />
		{/if}
		{#if s.step === 'present'}
			<Present {s} />
		{/if}
		{#if s.step === 'name'}
			<Naming {s} />
		{/if}
		<!-- With room to spare, the job card stays on the table. -->
		{#if s.step !== 'job'}
			<aside class="side" aria-label="Job card">
				<h2>Job card</h2>
				<JobCard job={s.job} />
			</aside>
		{/if}

		{#if open === 'job'}
			<Sheet title="Job card" onClose={() => (open = null)}>
				<JobCard job={s.job} />
			</Sheet>
		{/if}
		{#if open === 'oops'}
			<Complication onClose={() => (open = null)} />
		{/if}
	</main>
{/if}
