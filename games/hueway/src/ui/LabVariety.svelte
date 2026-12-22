<!-- Lab · Variety: make many boards like the game does and count how many differ. Plus your own repeats. -->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { VarietyRun } from '../app/lab.ts';
	import { runVariety } from '../app/lab.ts';
	import { seenList, whereFrom } from '../app/seen.ts';
	import type { VarietyJob, VarietyRow } from '../core/variety.ts';

	let { today, onLook }: { today: string; onLook: (code: string) => void } = $props();

	const JOBS: { id: VarietyJob; name: string; blurb: string }[] = [
		{ id: 'clock', name: 'Clock run', blurb: 'The first boards of many free runs.' },
		{ id: 'practice', name: 'Practice', blurb: 'Practice puzzles #1 onward, per level.' },
		{ id: 'daily', name: 'Daily', blurb: 'The daily puzzles from today on.' },
	];
	const SAMPLES = [100, 300, 1000];

	let job = $state<VarietyJob>('clock');
	let samples = $state(300);
	let rows = $state.raw<VarietyRow[]>([]);
	let progress = $state<{ done: number; total: number; label: string } | null>(null);
	let run: VarietyRun | null = null;

	const start = () => {
		run?.stop();
		rows = [];
		progress = { done: 0, total: 1, label: 'Starting' };
		run = runVariety(job, samples, today, {
			progress: (done, total, label) => (progress = { done, total, label }),
			row: (r) => (rows = [...rows, r]),
			done: () => {
				progress = null;
				run = null;
			},
		});
	};
	const stop = () => {
		run?.stop();
		run = null;
		progress = null;
	};
	onDestroy(stop);

	const pct = (a: number, b: number) => `${Math.round((a / Math.max(1, b)) * 100)}%`;

	const seen = seenList();
	const shown = seen.reduce((s, b) => s + b.n, 0);
	const again = seen.filter((b) => b.n > 1);
	const top = [...again].sort((a, b) => b.n - a.n).slice(0, 5);
</script>

<section class="card lab-card">
	<div class="setting">
		<span>Boards</span>
		<span class="seg" role="group" aria-label="Which boards">
			{#each JOBS as j (j.id)}
				<button type="button" aria-pressed={job === j.id} onclick={() => (job = j.id)}>{j.name}</button>
			{/each}
		</span>
	</div>
	<div class="setting">
		<span>How many<small>{JOBS.find((j) => j.id === job)?.blurb}</small></span>
		<span class="seg" role="group" aria-label="How many">
			{#each SAMPLES as n (n)}
				<button type="button" aria-pressed={samples === n} onclick={() => (samples = n)}>{n}</button>
			{/each}
		</span>
	</div>
	{#if progress}
		<div class="lab-progress" aria-live="polite">
			<span>Making {progress.label}…</span>
			<i style={`width: ${pct(progress.done, progress.total)}`}></i>
		</div>
		<button type="button" class="btn" onclick={stop}>Stop</button>
	{:else}
		<button type="button" class="btn primary" onclick={start}>Run</button>
	{/if}

	{#if rows.length}
		<div class="lab-table-wrap">
			<table class="lab-table">
				<thead>
					<tr><th>Boards</th><th>Exact</th><th>Shape</th><th>Top</th><th>Other ways</th></tr>
				</thead>
				<tbody>
					{#each rows as r (r.label)}
						<tr class={r.shapes < r.made * 0.9 ? 'low' : ''}>
							<th>{r.label}</th>
							<td>{pct(r.codes, r.made)}</td>
							<td>{pct(r.shapes, r.made)}</td>
							<td>
								{#if r.top > 1}
									<button type="button" class="lab-link" onclick={() => onLook(r.topCode)}>×{r.top}</button>
								{:else}–{/if}
							</td>
							<td>
								{#if r.loose > 0}
									<button type="button" class="lab-link" onclick={() => onLook(r.looseCode)}>{pct(r.loose, r.made)}</button>
								{:else}0%{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="lab-note">Out of {rows[0].made} boards each. <b>Exact</b>: different boards. <b>Shape</b>: different when a board turned or mirrored counts as the same (under 90% is marked). <b>Top</b>: the most a shape came back. <b>Other ways</b>: boards that can also be solved another way, with a line that touches itself (fine, just good to know). Tap a number to see one.</p>
	{/if}
</section>

<section class="lab-section">
	<header class="lab-head"><h2>Your play</h2></header>
	<div class="lab-stats">
		<div><b>{shown}</b><span>boards shown</span></div>
		<div><b>{seen.length}</b><span>different</span></div>
		<div><b>{again.length}</b><span>came back</span></div>
	</div>
	{#if top.length}
		<ol class="list lab-list">
			{#each top as s (s.shape)}
				<li>
					<button type="button" class="row-btn" onclick={() => onLook(s.code)}>
						<span class="row-mid">
							<b class="lab-code">{s.code}</b>
							<span>{s.ids.map(whereFrom).join(' · ')}</span>
						</span>
						<span class="lab-times">×{s.n}</span>
					</button>
				</li>
			{/each}
		</ol>
	{:else}
		<p class="lab-note">No board has come back yet.</p>
	{/if}
</section>
