<!-- Lab · Make: tap squares to place dots. The solver checks it live: no answer, one, or more. -->
<script lang="ts">
	import { audio } from '../app/audio.ts';
	import type { Draft, Made } from '../app/dev.svelte.ts';
	import { labView, loadDraft, loadMade, saveDraft, saveMade } from '../app/dev.svelte.ts';
	import { checkInWorker } from '../app/lab.ts';
	import type { SaveData } from '../app/save.ts';
	import type { Check } from '../core/code.ts';
	import { MAX_SIZE, MIN_SIZE, answerOf, difficulty, puzzleCode, puzzleFromCode, readCode } from '../core/code.ts';
	import type { Pair, Puzzle } from '../core/types.ts';
	import { PALETTE } from '../core/types.ts';
	import { COLOR_NAMES } from './bits.ts';
	import Icon from './Icon.svelte';
	import LabAnswer from './LabAnswer.svelte';
	import LabBoard from './LabBoard.svelte';

	let { data, onPlay }: { data: SaveData; onPlay: (p: Puzzle, code: string) => void } = $props();

	let draft = $state.raw<Draft>(loadDraft());
	let past = $state.raw<Draft[]>([]);
	let check = $state.raw<Check | null>(null);
	const solvable = $derived(!!check && !!answerOf(check));
	let busy = $state(false);
	let answer = $state(false);
	let made = $state.raw<Made[]>(loadMade());
	let copied = $state(false);

	const set = (next: Draft) => {
		past = [...past.slice(-80), draft];
		draft = next;
		saveDraft(next);
	};
	const undo = () => {
		if (!past.length) return;
		draft = past[past.length - 1];
		past = past.slice(0, -1);
		saveDraft(draft);
		audio.play('undo');
	};

	const open = $derived(draft.pairs.map((p, k) => (p.b < 0 ? k : -1)).filter((k) => k >= 0));
	const done = $derived(draft.pairs.length > 0 && open.length === 0);
	// Open pairs show one dot: drawn twice on its square, and ringed.
	const shown = $derived(draft.pairs.map((p) => (p.b < 0 ? { a: p.a, b: p.a } : p)));
	const code = $derived(done ? puzzleCode(draft.size, draft.pairs) : '');

	function tap(cell: number) {
		const pairs = draft.pairs.map((p) => ({ ...p }));
		const k = pairs.findIndex((p) => p.a === cell || p.b === cell);
		if (k >= 0) {
			// Tap a dot: take it away. Its partner waits for a new spot.
			const pr = pairs[k];
			if (pr.b < 0) pairs.splice(k, 1);
			else pairs[k] = { a: pr.a === cell ? pr.b : pr.a, b: -1 };
			audio.play('clear');
		} else if (open.length) {
			pairs[open[0]].b = cell;
			audio.play('link');
		} else if (pairs.length < PALETTE) {
			pairs.push({ a: cell, b: -1 });
			audio.play('pick');
		} else {
			audio.play('blocked');
			return;
		}
		set({ size: draft.size, pairs });
	}

	// Check the board a moment after it changes (in the worker, so taps stay quick).
	$effect(() => {
		const d = draft;
		const ready = done;
		check = null;
		answer = false;
		if (!ready) {
			busy = false;
			return;
		}
		busy = true;
		const id = window.setTimeout(() => {
			void checkInWorker(d.size, d.pairs as Pair[]).then((res) => {
				if (!res) return;
				check = res;
				busy = false;
			});
		}, 200);
		return () => clearTimeout(id);
	});

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(code);
			copied = true;
			window.setTimeout(() => (copied = false), 1200);
		} catch {
			// The code is on screen.
		}
	};
	const play = () => {
		if (!check) return;
		const p = puzzleFromCode(draft.size, draft.pairs, check);
		if (p) onPlay(p, code);
	};
	const keep = () => {
		if (!check || !solvable) return;
		made = [{ code, on: Date.now(), guesses: check.guesses }, ...made.filter((m) => m.code !== code)];
		saveMade(made);
		audio.play('coin');
	};
	const drop = (c: string) => {
		made = made.filter((m) => m.code !== c);
		saveMade(made);
	};
	const load = (c: string) => {
		const r = readCode(c);
		if (r.ok) set({ size: r.size, pairs: r.pairs });
	};
	const saved = $derived(made.some((m) => m.code === code));
	const status = $derived(
		draft.pairs.length === 0
			? 'Tap a square to place the first dot.'
			: open.length
				? `Tap a square for the second ${COLOR_NAMES[open[0]]} dot. Tap a dot to take it away.`
				: null,
	);
</script>

<section class="card lab-card">
	<div class="setting">
		<span>Size</span>
		<span class="seg" role="group" aria-label="Board size">
			{#each Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => MIN_SIZE + i) as s (s)}
				<button type="button" aria-pressed={draft.size === s} onclick={() => draft.size !== s && set({ size: s, pairs: [] })}>{s}</button>
			{/each}
		</span>
	</div>

	<div class="lab-stage">
		<LabBoard
			{data}
			size={draft.size}
			pairs={shown}
			lines={answer && check ? answerOf(check) : null}
			lones={open.map((k) => draft.pairs[k].a)}
			onTap={tap}
			className="maker"
			label={`Puzzle maker, ${draft.size} by ${draft.size}, ${draft.pairs.length} colors`}
		/>
	</div>

	{#if status}
		<p class="lab-note">{status}</p>
	{:else if busy}
		<p class="lab-verdict maybe"><b>Checking…</b></p>
	{:else if check}
		<LabAnswer {data} size={draft.size} pairs={draft.pairs} {check} />
	{/if}

	{#if code}
		<button type="button" class="lab-codebox" onclick={copy} aria-label={`Code ${code}. Copy`}>
			<span>{copied ? 'Copied' : code}</span>
			<Icon name="copy" size={18} />
		</button>
	{/if}

	<div class="row wrap lab-actions">
		<button type="button" class="btn" onclick={undo} disabled={!past.length}><Icon name="undo" size={18} /> Undo</button>
		<button type="button" class="btn" onclick={() => set({ size: draft.size, pairs: [] })} disabled={!draft.pairs.length}><Icon name="reset" size={18} /> Clear</button>
		<button type="button" class="btn" onclick={() => (answer = !answer)} disabled={!solvable}><Icon name="eye" size={18} /> {answer ? 'Hide' : 'Answer'}</button>
		<button type="button" class="btn" onclick={keep} disabled={!solvable || saved}><Icon name="check" size={18} /> {saved ? 'Saved' : 'Save'}</button>
		<button type="button" class="btn primary" onclick={play} disabled={!solvable}><Icon name="play" size={18} /> Play it</button>
	</div>
	<p class="lab-note">“One answer” uses the rule the game's puzzles are made with: no line touches itself. Any full board still wins, so the check lists every way to solve it.</p>
</section>

<section class="lab-section">
	<header class="lab-head"><h2>My puzzles</h2></header>
	{#if made.length === 0}
		<p class="lab-note">Puzzles you save show here.</p>
	{:else}
		<ol class="list lab-list">
			{#each made as m (m.code)}
				{@const size = Number(m.code[0])}
				<li class="lab-made">
					<button type="button" class="row-btn" onclick={() => load(m.code)}>
						<span class="row-mid">
							<b class="lab-code">{m.code}</b>
							<span>{size}×{size} · {difficulty(size, m.guesses).label} · {new Date(m.on).toLocaleDateString()}</span>
						</span>
					</button>
					<button type="button" class="icon-btn small" onclick={() => drop(m.code)} aria-label={`Delete ${m.code}`}><Icon name="close" size={16} /></button>
				</li>
			{/each}
		</ol>
	{/if}
	<button type="button" class="btn ghost small-text" onclick={() => (labView.tab = 'look')}>Open a code in Look up</button>
</section>
