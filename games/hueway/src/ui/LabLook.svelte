<!-- Lab · Look up: type a code, see the board and its answer. Below: every board you've been shown. -->
<script lang="ts">
	import { checkInWorker } from '../app/lab.ts';
	import { labView, saveDraft } from '../app/dev.svelte.ts';
	import type { SaveData } from '../app/save.ts';
	import { seenList, whereFrom } from '../app/seen.ts';
	import type { Check } from '../core/code.ts';
	import { answerOf, codeOf, puzzleCode, puzzleFromCode, readCode } from '../core/code.ts';
	import { dailyPuzzle } from '../core/daily.ts';
	import type { Puzzle } from '../core/types.ts';
	import Icon from './Icon.svelte';
	import LabAnswer from './LabAnswer.svelte';
	import LabBoard from './LabBoard.svelte';

	interface LookProps {
		data: SaveData;
		today: string;
		onPlay: (p: Puzzle, code: string) => void;
		onEdit: () => void;
	}

	let { data, today, onPlay, onEdit }: LookProps = $props();

	const read = $derived(labView.code.trim() ? readCode(labView.code) : null);
	const board = $derived(read?.ok ? read : null);
	let check = $state.raw<Check | null>(null);
	const solvable = $derived(!!check && !!answerOf(check));
	let busy = $state(false);
	let answer = $state(false);
	let onlyRepeats = $state(false);

	$effect(() => {
		const b = board;
		check = null;
		answer = false;
		if (!b) return;
		busy = true;
		void checkInWorker(b.size, b.pairs).then((res) => {
			if (!res) return;
			check = res;
			busy = false;
		});
	});

	const seen = seenList();
	const list = $derived((onlyRepeats ? seen.filter((s) => s.n > 1) : seen).slice(0, 60));
	const repeats = seen.filter((s) => s.n > 1).length;
	const todayCode = $derived(codeOf(dailyPuzzle(today)));

	const play = () => {
		if (!board || !check) return;
		const p = puzzleFromCode(board.size, board.pairs, check);
		if (p) onPlay(p, puzzleCode(board.size, board.pairs));
	};
	const edit = () => {
		if (!board) return;
		saveDraft({ size: board.size, pairs: board.pairs });
		onEdit();
	};
</script>

<section class="card lab-card">
	<label class="lab-field">
		<span>Puzzle code</span>
		<input
			type="text"
			value={labView.code}
			oninput={(e) => (labView.code = e.currentTarget.value)}
			placeholder="5E-…"
			autocomplete="off"
			autocapitalize="characters"
			spellcheck="false"
		/>
	</label>
	{#if !labView.code.trim()}
		<p class="lab-note">Turn on board chips (Tools) to see each board's code while you play. Or try <button type="button" class="lab-link" onclick={() => (labView.code = todayCode)}>today's puzzle</button>.</p>
	{:else if read && !read.ok}
		<p class="lab-verdict bad">{read.why}</p>
	{/if}

	{#if board}
		<div class="lab-stage">
			<LabBoard {data} size={board.size} pairs={board.pairs} lines={answer && check ? answerOf(check) : null} label={`${board.size} by ${board.size} board from a code`} />
		</div>
		{#if busy}
			<p class="lab-verdict maybe"><b>Checking…</b></p>
		{:else if check}
			<LabAnswer {data} size={board.size} pairs={board.pairs} {check} />
		{/if}
		<div class="row wrap lab-actions">
			<button type="button" class="btn" onclick={() => (answer = !answer)} disabled={!solvable}>
				<Icon name="eye" size={18} />
				{answer ? 'Hide answer' : 'Show answer'}
			</button>
			<button type="button" class="btn" onclick={edit}><Icon name="pencil" size={18} /> Edit</button>
			<button type="button" class="btn primary" onclick={play} disabled={!solvable}><Icon name="play" size={18} /> Play it</button>
		</div>
	{/if}
</section>

<section class="lab-section">
	<header class="lab-head">
		<h2>Boards you've been shown</h2>
		<span class="seg" role="group" aria-label="Which boards">
			<button type="button" aria-pressed={!onlyRepeats} onclick={() => (onlyRepeats = false)}>All {seen.length}</button>
			<button type="button" aria-pressed={onlyRepeats} onclick={() => (onlyRepeats = true)}>Repeats {repeats}</button>
		</span>
	</header>
	{#if list.length === 0}
		<p class="lab-note">{onlyRepeats ? 'No repeats yet: every board you have played was new.' : 'Nothing yet. Play a few boards.'}</p>
	{:else}
		<ol class="list lab-list">
			{#each list as s (s.shape)}
				<li>
					<button type="button" class="row-btn" onclick={() => (labView.code = s.code)}>
						<span class="row-mid">
							<b class="lab-code">{s.code}</b>
							<span>{whereFrom(s.ids[s.ids.length - 1])}{s.n > 1 ? ` · also ${s.ids.slice(0, -1).map(whereFrom).join(', ')}` : ''}</span>
						</span>
						{#if s.n > 1}<span class="lab-times">×{s.n}</span>{/if}
					</button>
				</li>
			{/each}
		</ol>
	{/if}
	<p class="lab-note">A repeat is the same board, maybe turned or mirrored, shown as a different puzzle. Opening one board twice doesn't count.</p>
</section>
