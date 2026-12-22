<!-- A game: both harbors stacked, the charm tray, the rival's turns and the end sheet. -->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { audio } from '../app/audio.ts';
	import { useKeys } from '../app/input.ts';
	import type { Settings } from '../app/save.ts';
	import { LEVEL_NAME } from '../app/save.ts';
	import type { Paint } from '../app/shop.ts';
	import { EARN } from '../app/shop.ts';
	import { clearWater, rivalAction } from '../core/ai.ts';
	import type { Action, ActionResult, GameState, Level, Side } from '../core/game.ts';
	import { act } from '../core/game.ts';
	import type { CharmId, Sea } from '../core/rules.ts';
	import { CHARMS, FLEET, N, UNKNOWN, cellName, colOf, flareArea, plusArea, rowCells, rowName, rowOf, shipCells, shipDef } from '../core/rules.ts';
	import CharmFlight from './CharmFlight.svelte';
	import CoinChip from './CoinChip.svelte';
	import EndSheet from './EndSheet.svelte';
	import FleetDots from './FleetDots.svelte';
	import Harbor from './Harbor.svelte';
	import Icon from './Icon.svelte';
	import RivalFace from './RivalFace.svelte';
	import type { Mood } from './bits.ts';
	import type { Box, Fresh, HarborBoat } from './harbor.ts';
	import type { FinishInfo, Flight } from './play.ts';

	interface PlayProps {
		initial: GameState;
		settings: Settings;
		paint: Paint;
		calm: boolean;
		coins: number;
		covered: boolean;
		onSave: (g: GameState) => void;
		onFinish: (g: GameState) => FinishInfo;
		onQuit: () => void;
		onAgain: () => void;
		onNewGame: () => void;
		onSettings: () => void;
	}

	let p: PlayProps = $props();

	/** How long the rival seems to aim, in ms. */
	const AIM_MS: Record<Level, number> = { easy: 1000, medium: 900, hard: 800 };

	const AIM_HINT: Record<CharmId, string> = {
		flare: 'Flare: tap the middle of a 3×3 area.',
		spyglass: 'Spyglass: tap a cell to see it and the 4 beside it.',
		gull: 'Gull: tap any cell in a row.',
	};

	const shipName = (id: string) => shipDef(id as never).name;

	/** How long a cast lantern flies, and the gap between a Flare's lanterns, in ms. */
	const CAST_MS = 420;
	const FLARE_STEP = 75;
	/** A Flare lands from the middle out, then round the ring clockwise. */
	const SPIRAL = [
		[0, 0],
		[-1, -1],
		[-1, 0],
		[-1, 1],
		[0, 1],
		[1, 1],
		[1, 0],
		[1, -1],
		[0, -1],
	];

	/** The box the rival's aim circle settles on for an action. */
	function aimBox(a: Action): Box {
		if (a.kind === 'gull') return { r: a.row, c: 0, w: N, h: 1 };
		const r = rowOf(a.i);
		const c = colOf(a.i);
		if (a.kind === 'shoot') return { r, c, w: 1, h: 1 };
		const r0 = Math.max(0, r - 1);
		const c0 = Math.max(0, c - 1);
		return { r: r0, c: c0, w: Math.min(N - 1, c + 1) - c0 + 1, h: Math.min(N - 1, r + 1) - r0 + 1 };
	}

	type Holds = Record<Side, Record<CharmId, number>>;
	const noHolds = (): Holds => ({ you: { flare: 0, spyglass: 0, gull: 0 }, rival: { flare: 0, spyglass: 0, gull: 0 } });

	function boatsOf(sea: Sea, reveal: boolean): HarborBoat[] {
		return sea.fleet.flatMap((b): HarborBoat[] => (sea.sunk.includes(b.id) ? [{ p: b, state: 'sunk' }] : reveal ? [{ p: b, state: 'ghost' }] : []));
	}

	// Play starts from `initial` and keeps its own copy after that.
	const start = untrack(() => p.initial);
	let game = $state.raw(start);
	let armed = $state<CharmId | null>(null);
	let hover = $state<number | null>(null);
	let note = $state<string | null>(null);
	let fx = $state.raw<Record<Side, Fresh | null>>({ you: null, rival: null });
	let sinking = $state.raw<Record<Side, { id: number; cells: number[] } | null>>({ you: null, rival: null });
	let shake = $state.raw<{ at: number; id: number } | null>(null);
	let end = $state.raw<FinishInfo | null>(null);
	let rivalMood = $state<Mood>('idle');
	let reticle = $state.raw<{ box: Box; id: number } | null>(null);
	let gull = $state.raw<Record<Side, { row: number; id: number } | null>>({ you: null, rival: null });
	let spy = $state.raw<Record<Side, { i: number; id: number } | null>>({ you: null, rival: null });
	let flights = $state.raw<Flight[]>([]);
	/** Charms still in the air: the tray counts them once they land. */
	let holds = $state.raw<Holds>(noHolds());
	let ring = $state<string | null>(null);
	let mainEl = $state<HTMLElement | null>(null);
	/** True while a move's animations play. Nobody moves again until they finish. */
	let settling = $state(false);
	/** Whose turn the screen shows: it changes only once the last move has played out. */
	let shownTurn = $state<Side | null>(start.turn);
	let settleTimer = 0;
	let ids = 0;
	let usedFree = false;
	const timers: number[] = [];
	const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
	onMount(() => () => timers.forEach(clearTimeout));

	const level = $derived(game.level);
	const yourTurn = $derived(shownTurn === 'you' && !settling && !end);

	/** Waits for a move's animations, then hands the turn over. */
	const hold = (ms: number) => {
		settling = true;
		clearTimeout(settleTimer);
		settleTimer = window.setTimeout(() => {
			const turn = game.turn;
			if (turn === 'you' && shownTurn === 'rival') audio.play('yours');
			shownTurn = turn;
			settling = false;
		}, ms);
	};
	onMount(() => () => clearTimeout(settleTimer));

	const finishSoon = (g: GameState, wait: number) => {
		later(() => {
			const info = p.onFinish(g);
			end = info;
			armed = null;
			audio.play(info.won ? 'win' : 'lose');
			if (info.total) later(() => audio.play('coin'), 1400);
		}, wait);
	};

	/** The screen point at the middle of some cells of a harbor. */
	const cellsPoint = (sea: Side, cells: number[]) => {
		const box = mainEl?.querySelector(`.harbor.${sea === 'rival' ? 'big' : 'small'} .harbor-in`)?.getBoundingClientRect();
		if (!box) return null;
		const r = cells.reduce((s, i) => s + rowOf(i), 0) / cells.length;
		const c = cells.reduce((s, i) => s + colOf(i), 0) / cells.length;
		return { x: box.left + ((c + 0.5) / N) * box.width, y: box.top + ((r + 0.5) / N) * box.height };
	};

	/** Where a found charm flies to: your charm button, or the rival's charm row. */
	const charmTarget = (side: Side, charm: CharmId) => {
		const el = mainEl?.querySelector(side === 'you' ? `[data-charm="${charm}"] .charm-icon` : '.their-charms');
		const b = el?.getBoundingClientRect();
		if (!b) return null;
		return side === 'you' ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : { x: b.right - 12, y: b.top + b.height / 2 };
	};

	/**
	 * Shows, sounds and saves the result of an action by either side. The game state
	 * changes at once; the cast lanterns, sounds and notes follow when they land.
	 */
	const show = (r: ActionResult, side: Side, a: Action) => {
		const hitSea: Side = side === 'you' ? 'rival' : 'you';
		const sea = r.game.seas[hitSea];
		const mine = side === 'you';
		const parts: string[] = [];
		const cast = p.calm ? 0 : CAST_MS;
		let land = cast;
		if (r.shots.length) {
			const id = ++ids;
			const flare = a.kind === 'flare';
			let cells: Map<number, number>;
			let area: Box | undefined;
			if (flare) {
				const mid = a.i;
				const order = (i: number) => SPIRAL.findIndex(([dr, dc]) => rowOf(i) - rowOf(mid) === dr && colOf(i) - colOf(mid) === dc);
				const sorted = [...r.shots].sort((a, b) => order(a.i) - order(b.i));
				cells = new Map(sorted.map((s, k) => [s.i, cast + 260 + k * FLARE_STEP]));
				area = aimBox(a);
				land = cast + 260;
			} else cells = new Map(r.shots.map((s) => [s.i, cast]));
			fx = { ...fx, [hitSea]: { id, cells, cast, from: mine ? 'below' : 'above', area } };
			const hits = r.shots.filter((s) => s.hit);
			const sunk = r.shots.filter((s) => s.sunk);
			const at = land / 1000;
			if (flare) audio.play('flare');
			audio.play(hits.length ? 'hit' : 'splash', { delay: at });
			if (hits.length) later(() => audio.buzz(mine ? 14 : [10, 40, 10]), land);
			const last = Math.max(...cells.values());
			if (sunk.length) {
				const boat = sea.fleet.find((b) => b.id === sunk[sunk.length - 1].sunk)!;
				const sid = ++ids;
				later(() => {
					sinking = { ...sinking, [hitSea]: { id: sid, cells: shipCells(boat) } };
					audio.play('sink');
					audio.buzz(mine ? [16, 60, 16] : 30);
				}, last + 380);
				later(() => {
					if (sinking[hitSea]?.id === sid) sinking = { ...sinking, [hitSea]: null };
				}, last + 2200);
			}
			if (flare) parts.push(`${mine ? 'Flare!' : 'The rival fired a Flare!'} ${hits.length} hit${hits.length === 1 ? '' : 's'}, ${r.shots.length - hits.length} splash${r.shots.length - hits.length === 1 ? '' : 'es'}.`);
			else {
				const s = r.shots[0];
				if (mine) parts.push(s.hit ? 'Hit! A lantern lights up.' : `Splash. Ripple ${s.ripple}.`);
				else parts.push(s.hit ? `The rival hit your ${shipName(s.ship!)} at ${cellName(s.i)}.` : `The rival missed at ${cellName(s.i)}.`);
				if (r.goAgain) parts.push(mine ? 'Shoot again.' : 'They go again.');
			}
			for (const s of sunk) parts.push(mine ? `You sank their ${shipName(s.sunk!)}!` : `They sank your ${shipName(s.sunk!)}.`);
			later(() => {
				if (!mine) rivalMood = hits.length ? 'happy' : 'idle';
				else if (sunk.length) rivalMood = 'sad';
			}, last);
			land = last;

			// Found charms rise out of the sunk boat and fly to their owner's tray.
			if (r.found.length && !p.calm) {
				const boat = sea.fleet.find((b) => b.id === sunk[sunk.length - 1].sunk)!;
				const from = cellsPoint(hitSea, shipCells(boat));
				const add: Flight[] = [];
				r.found.forEach((charm, k) => {
					const to = charmTarget(side, charm);
					if (from && to) add.push({ id: ++ids, side, charm, from, to, delay: last + 700 + k * 180 });
				});
				if (add.length) {
					const next = { you: { ...holds.you }, rival: { ...holds.rival } };
					for (const f of add) next[f.side][f.charm]++;
					holds = next;
					flights = [...flights, ...add];
				}
			}
		}
		if (r.peeks && a.kind === 'spyglass') {
			const sid = ++ids;
			spy = { ...spy, [hitSea]: { i: a.i, id: sid } };
			later(() => {
				if (spy[hitSea]?.id === sid) spy = { ...spy, [hitSea]: null };
			}, 1200);
			audio.play('spy', { delay: 0.15 });
			const boats = r.peeks.filter((x) => x.ship).length;
			parts.push(
				mine
					? `Spyglass: ${boats ? `${boats} boat cell${boats === 1 ? '' : 's'}` : 'just water'} around ${cellName(a.i)}.`
					: `The rival used a Spyglass around your ${cellName(a.i)}.`,
			);
		}
		if (r.row) {
			const gid = ++ids;
			gull = { ...gull, [hitSea]: { row: r.row.row, id: gid } };
			later(() => {
				if (gull[hitSea]?.id === gid) gull = { ...gull, [hitSea]: null };
			}, 1500);
			audio.play('gull', { delay: p.calm ? 0 : 0.5 });
			parts.push(mine ? `Gull: ${r.row.total} boat cell${r.row.total === 1 ? '' : 's'} in row ${rowName(r.row.row)}.` : `A gull circles your row ${rowName(r.row.row)}.`);
		}
		if (r.found.length) {
			later(() => audio.play('charm'), land + 700);
			const names = r.found.map((c) => CHARMS.find((x) => x.id === c)!.name).join(' and a ');
			parts.push(mine ? `You found a ${names}.` : `They found a ${names}.`);
		}
		const text = parts.join(' ');
		if (r.shots.length && cast) later(() => (note = text), land);
		else note = text;

		// How long this move takes to play out: the last lantern, a sinking boat,
		// charms flying to a tray, a Spyglass focusing or a Gull crossing.
		let settle = p.calm ? 250 : land + 500;
		if (!p.calm) {
			if (r.shots.some((s) => s.sunk)) settle = Math.max(settle, land + 1900);
			if (r.found.length) settle = Math.max(settle, land + 1900 + (r.found.length - 1) * 180);
			if (r.peeks) settle = Math.max(settle, 1100);
			if (r.row) settle = Math.max(settle, 1700);
		} else if (r.shots.some((s) => s.sunk)) settle = 700;
		hold(settle);

		game = r.game;
		p.onSave(r.game);
		if (r.game.winner) finishSoon(r.game, settle + 200);
		return land;
	};

	/** A charm landed in its tray: count it, and give its slot a little bump. */
	const landed = (f: Flight) => {
		flights = flights.filter((x) => x.id !== f.id);
		holds = { ...holds, [f.side]: { ...holds[f.side], [f.charm]: Math.max(0, holds[f.side][f.charm] - 1) } };
		const el = mainEl?.querySelector<HTMLElement>(f.side === 'you' ? `[data-charm="${f.charm}"]` : '.their-charms');
		el?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
		audio.play('coin', { gain: 0.6 });
	};

	// A game saved after its last shot ends at once.
	onMount(() => {
		if (game.winner && !end) finishSoon(game, 300);
	});

	// The rival's turn: it thinks, its aim circle glides to the target, then it acts.
	// It may use a free charm first, then a shot or a Flare.
	$effect(() => {
		const g = game;
		const isEnd = end;
		const isSettling = settling;
		return untrack(() => {
			if (isEnd || g.winner || isSettling) return;
			if (g.turn !== 'rival') {
				usedFree = false;
				return;
			}
			rivalMood = 'think';
			const think = AIM_MS[g.level] * (p.calm ? 1 : 0.55) + (usedFree ? 200 : 0);
			const glide = p.calm ? 0 : 800;
			let fire = 0;
			const id = window.setTimeout(() => {
				if (game !== g) return;
				let a: Action = rivalAction(g, 'rival', usedFree);
				let r = act(g, 'rival', a);
				if (!r) {
					a = { kind: 'shoot', i: g.seas.you.shots.indexOf(UNKNOWN) };
					r = act(g, 'rival', a);
				}
				if (!r) return;
				const done = r;
				const used = a;
				if (!p.calm) reticle = { box: aimBox(used), id: ++ids };
				fire = window.setTimeout(() => {
					if (game !== g) return;
					// One free charm per turn. The turn goes on after a hit, but not a second free charm.
					if (used.kind === 'spyglass' || used.kind === 'gull') usedFree = true;
					const land = show(done, 'rival', used);
					if (done.game.turn === 'you') later(() => (reticle = null), land + 250);
				}, glide);
			}, think);
			return () => {
				clearTimeout(id);
				clearTimeout(fire);
			};
		});
	});

	// The turn outline glides between the two harbors.
	$effect(() => {
		const main = mainEl;
		const turn = shownTurn;
		const over = end;
		if (!main) return;
		return untrack(() => {
			const place = () => {
				const el = main.querySelector<HTMLElement>(turn === 'you' ? '.harbor.big' : '.harbor.small');
				if (!el || over) {
					ring = null;
					return;
				}
				const m = main.getBoundingClientRect();
				const b = el.getBoundingClientRect();
				ring = `left: ${b.left - m.left}px; top: ${b.top - m.top}px; width: ${b.width}px; height: ${b.height}px;`;
			};
			place();
			const ro = new ResizeObserver(place);
			ro.observe(main);
			return () => ro.disconnect();
		});
	});

	const tap = (i: number) => {
		const g = game;
		if (!yourTurn || p.covered) return;
		let a: Action;
		if (armed === 'flare') a = { kind: 'flare', i };
		else if (armed === 'spyglass') a = { kind: 'spyglass', i };
		else if (armed === 'gull') a = { kind: 'gull', row: rowOf(i) };
		else a = { kind: 'shoot', i };
		const r = act(g, 'you', a);
		if (!r) {
			audio.play('blocked');
			shake = { at: i, id: ++ids };
			later(() => (shake = null), 420);
			return;
		}
		armed = null;
		hover = null;
		show(r, 'you', a);
	};

	const toggleCharm = (c: CharmId) => {
		if (!yourTurn || !game.charms.you.includes(c)) return;
		audio.play('ui');
		armed = armed === c ? null : c;
	};

	useKeys((e) => {
		if (p.covered || e.metaKey || e.ctrlKey) return;
		const k = e.key.toLowerCase();
		if (k === 'f') toggleCharm('flare');
		else if (k === 's') toggleCharm('spyglass');
		else if (k === 'g') toggleCharm('gull');
	});

	const rival = $derived(game.seas.rival);
	const you = $derived(game.seas.you);
	const aimCells = $derived(armed && hover !== null ? (armed === 'flare' ? flareArea(hover) : armed === 'gull' ? rowCells(rowOf(hover)) : plusArea(hover)) : []);
	const count = (side: Side, c: CharmId) => Math.max(0, game.charms[side].filter((x) => x === c).length - holds[side][c]);
	const earnedSoFar = $derived(rival.sunk.length * EARN.sink);

	const status = $derived(end ? (end.won ? 'You sank the whole fleet!' : 'Your fleet is down.') : armed ? AIM_HINT[armed] : (note ?? (yourTurn ? 'Tap their harbor to shoot.' : 'The rival is aiming…')));
	const turnLine = $derived(end ? '' : shownTurn === 'you' ? 'Your turn' : 'Rival’s turn');
</script>

<main bind:this={mainEl} class={`play${shownTurn === 'you' ? ' your-turn' : ' their-turn'}${settling ? ' settling' : ''}`} data-layer={end ? undefined : ''}>
	{#if ring}
		<span class={`turn-ring${shownTurn === 'you' ? ' mine' : ''}`} style={ring} aria-hidden="true"></span>
	{/if}
	<header class="bar">
		<button type="button" class="icon-btn" onclick={p.onQuit} aria-label="Back to the menu"><Icon name="back" /></button>
		<div class="bar-title">
			<b>Vs {LEVEL_NAME[level]}</b>
			<span>Shot {game.shots.you + (yourTurn ? 1 : 0)}</span>
		</div>
		<CoinChip coins={p.coins} extra={earnedSoFar || undefined} />
		<button type="button" class="icon-btn" onclick={p.onSettings} aria-label="Settings"><Icon name="gear" /></button>
	</header>

	<section class="side rival-side" aria-label="The rival's harbor">
		<div class="side-head">
			<RivalFace {level} mood={end ? (end.won ? 'sad' : 'happy') : rivalMood} size={36} />
			<span class="side-name">
				<b>Their harbor</b>
				<FleetDots sea={rival} />
			</span>
			<span class="their-charms" aria-label={`The rival holds ${game.charms.rival.length} charms`}>
				{#each CHARMS as c (c.id)}
					{#if count('rival', c.id)}
						<span class="mini-charm" title={c.name}><Icon name={c.id} size={15} />{#if count('rival', c.id) > 1}<small>{count('rival', c.id)}</small>{/if}</span>
					{/if}
				{/each}
			</span>
		</div>
		<Harbor
			size="big"
			label="Their harbor. Tap a cell to shoot."
			boats={boatsOf(rival, !!end)}
			shots={rival.shots}
			ripples={rival.ripples}
			clear={p.settings.clearWater ? clearWater(game, 'you') : undefined}
			peeks={game.intel.you.peeks}
			rows={game.intel.you.rows}
			aim={aimCells.length ? { cells: aimCells, tone: 'aim' } : undefined}
			fresh={fx.rival}
			sinking={sinking.rival}
			gull={gull.rival}
			spy={spy.rival}
			paint={p.paint}
			onCell={tap}
			onHover={(i) => (hover = i)}
			locked={!yourTurn}
			{shake}
			calm={p.calm}
		/>
	</section>

	<p class={`status${note && !armed ? ' note' : ''}${armed ? ' armed' : ''}`} aria-live="polite">{#if turnLine}<span class="turn-pill">{turnLine}</span>{/if} {status}</p>

	<div class="charm-tray" role="group" aria-label="Your charms">
		{#each CHARMS as c (c.id)}
			{@const n = count('you', c.id)}
			<button
				type="button"
				class={`charm${armed === c.id ? ' on' : ''}${n ? ' has' : ''}`}
				data-charm={c.id}
				aria-pressed={armed === c.id}
				disabled={!n || !yourTurn}
				onclick={() => toggleCharm(c.id)}
				title={c.blurb}
			>
				<span class="charm-icon"><Icon name={c.id} size={20} /></span>
				<span class="charm-text">
					<b>{c.name}</b>
					<small>{n ? (c.usesTurn ? 'Ends turn' : 'Keeps turn') : 'Sink to find'}</small>
				</span>
				<span class="charm-count">{n}</span>
			</button>
		{/each}
	</div>

	<section class="side home-side" aria-label="Your harbor">
		<Harbor
			size="small"
			label="Your harbor"
			boats={you.fleet.map((b) => ({ p: b, state: you.sunk.includes(b.id) ? 'sunk' : 'afloat' }))}
			shots={you.shots}
			ripples={you.ripples}
			peeks={game.intel.rival.peeks}
			rows={game.intel.rival.rows}
			fresh={fx.you}
			sinking={sinking.you}
			gull={gull.you}
			spy={spy.you}
			{reticle}
			paint={p.paint}
			calm={p.calm}
		/>
		<div class="home-info">
			<b>Your harbor</b>
			<ul class="fleet-list">
				{#each FLEET as s (s.id)}
					{@const b = you.fleet.find((x) => x.id === s.id)!}
					{@const hits = shipCells(b).filter((i) => you.shots[i] === 2).length}
					{@const down = you.sunk.includes(s.id)}
					<li class={down ? 'down' : ''}>
						<span>{s.name}</span>
						<span class="hp" aria-label={down ? 'sunk' : `${s.len - hits} of ${s.len} afloat`}>{#each Array.from({ length: s.len }, (_, k) => k) as k (k)}<i class={k < hits ? 'lit' : ''}></i>{/each}</span>
					</li>
				{/each}
			</ul>
		</div>
	</section>

	{#each flights as f (f.id)}
		<CharmFlight flight={f} onDone={() => landed(f)} />
	{/each}
	{#if end}
		<EndSheet info={end} {game} calm={p.calm} onAgain={p.onAgain} onNewGame={p.onNewGame} onMenu={p.onQuit} />
	{/if}
</main>
