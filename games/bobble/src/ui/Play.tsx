/** A game: both harbors stacked, the charm tray, the rival's turns and the end sheet. */
import type { CSSProperties } from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { audio } from '../app/audio.ts';
import { useKeys } from '../app/input.ts';
import type { Settings } from '../app/save.ts';
import { LEVEL_NAME } from '../app/save.ts';
import type { Earning, Paint } from '../app/shop.ts';
import { EARN } from '../app/shop.ts';
import { clearWater, rivalAction } from '../core/ai.ts';
import type { Action, ActionResult, GameState, Level, Side } from '../core/game.ts';
import { act } from '../core/game.ts';
import type { CharmId, Sea } from '../core/rules.ts';
import { CHARMS, FLEET, N, UNKNOWN, cellName, colOf, flareArea, plusArea, rowCells, rowName, rowOf, shipCells, shipDef } from '../core/rules.ts';
import type { Box, Fresh, HarborBoat } from './Harbor.tsx';
import { Harbor } from './Harbor.tsx';
import type { Mood } from './bits.tsx';
import { CoinChip, CoinIcon, Icon, RivalFace } from './bits.tsx';

export interface FinishInfo {
	won: boolean;
	earned: Earning[];
	total: number;
	coins: number;
	newBest: boolean;
}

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

/** A charm on its way from a sunk boat to its owner's tray. */
interface Flight {
	id: number;
	side: Side;
	charm: CharmId;
	from: { x: number; y: number };
	to: { x: number; y: number };
	delay: number;
}

type Holds = Record<Side, Record<CharmId, number>>;
const noHolds = (): Holds => ({ you: { flare: 0, spyglass: 0, gull: 0 }, rival: { flare: 0, spyglass: 0, gull: 0 } });

function boatsOf(sea: Sea, reveal: boolean): HarborBoat[] {
	return sea.fleet.flatMap((p): HarborBoat[] => (sea.sunk.includes(p.id) ? [{ p, state: 'sunk' }] : reveal ? [{ p, state: 'ghost' }] : []));
}

export function Play(p: PlayProps) {
	const [game, setGame] = useState(p.initial);
	const gameRef = useRef(game);
	gameRef.current = game;
	const [armed, setArmed] = useState<CharmId | null>(null);
	const [hover, setHover] = useState<number | null>(null);
	const [note, setNote] = useState<string | null>(null);
	const [fx, setFx] = useState<Record<Side, Fresh | null>>({ you: null, rival: null });
	const [sinking, setSinking] = useState<Record<Side, { id: number; cells: number[] } | null>>({ you: null, rival: null });
	const [shake, setShake] = useState<{ at: number; id: number } | null>(null);
	const [end, setEnd] = useState<FinishInfo | null>(null);
	const [rivalMood, setRivalMood] = useState<Mood>('idle');
	const [reticle, setReticle] = useState<{ box: Box; id: number } | null>(null);
	const [gull, setGull] = useState<Record<Side, { row: number; id: number } | null>>({ you: null, rival: null });
	const [spy, setSpy] = useState<Record<Side, { i: number; id: number } | null>>({ you: null, rival: null });
	const [flights, setFlights] = useState<Flight[]>([]);
	/** Charms still in the air: the tray counts them once they land. */
	const [holds, setHolds] = useState<Holds>(noHolds);
	const [ring, setRing] = useState<CSSProperties | null>(null);
	const mainRef = useRef<HTMLElement>(null);
	/** True while a move's animations play. Nobody moves again until they finish. */
	const [settling, setSettling] = useState(false);
	/** Whose turn the screen shows: it changes only once the last move has played out. */
	const [shownTurn, setShownTurn] = useState<Side | null>(p.initial.turn);
	const shownRef = useRef(shownTurn);
	const settleTimer = useRef(0);
	const ids = useRef(0);
	const usedFree = useRef(false);
	const timers = useRef<number[]>([]);
	const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
	useEffect(() => () => timers.current.forEach(clearTimeout), []);

	const level = game.level;
	const yourTurn = shownTurn === 'you' && !settling && !end;

	/** Waits for a move's animations, then hands the turn over. */
	const hold = (ms: number) => {
		setSettling(true);
		clearTimeout(settleTimer.current);
		settleTimer.current = window.setTimeout(() => {
			const turn = gameRef.current.turn;
			if (turn === 'you' && shownRef.current === 'rival') audio.play('yours');
			shownRef.current = turn;
			setShownTurn(turn);
			setSettling(false);
		}, ms);
	};
	useEffect(() => () => clearTimeout(settleTimer.current), []);

	const finishSoon = (g: GameState, wait: number) => {
		later(() => {
			const info = p.onFinish(g);
			setEnd(info);
			setArmed(null);
			audio.play(info.won ? 'win' : 'lose');
			if (info.total) later(() => audio.play('coin'), 1400);
		}, wait);
	};

	/** The screen point at the middle of some cells of a harbor. */
	const cellsPoint = (sea: Side, cells: number[]) => {
		const box = mainRef.current?.querySelector(`.harbor.${sea === 'rival' ? 'big' : 'small'} .harbor-in`)?.getBoundingClientRect();
		if (!box) return null;
		const r = cells.reduce((s, i) => s + rowOf(i), 0) / cells.length;
		const c = cells.reduce((s, i) => s + colOf(i), 0) / cells.length;
		return { x: box.left + ((c + 0.5) / N) * box.width, y: box.top + ((r + 0.5) / N) * box.height };
	};

	/** Where a found charm flies to: your charm button, or the rival's charm row. */
	const charmTarget = (side: Side, charm: CharmId) => {
		const el = mainRef.current?.querySelector(side === 'you' ? `[data-charm="${charm}"] .charm-icon` : '.their-charms');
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
			const id = ++ids.current;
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
			setFx((f) => ({ ...f, [hitSea]: { id, cells, cast, from: mine ? 'below' : 'above', area } }));
			const hits = r.shots.filter((s) => s.hit);
			const sunk = r.shots.filter((s) => s.sunk);
			const at = land / 1000;
			if (flare) audio.play('flare');
			audio.play(hits.length ? 'hit' : 'splash', { delay: at });
			if (hits.length) later(() => audio.buzz(mine ? 14 : [10, 40, 10]), land);
			const last = Math.max(...cells.values());
			if (sunk.length) {
				const boat = sea.fleet.find((b) => b.id === sunk[sunk.length - 1].sunk)!;
				const sid = ++ids.current;
				later(() => {
					setSinking((s) => ({ ...s, [hitSea]: { id: sid, cells: shipCells(boat) } }));
					audio.play('sink');
					audio.buzz(mine ? [16, 60, 16] : 30);
				}, last + 380);
				later(() => setSinking((s) => (s[hitSea]?.id === sid ? { ...s, [hitSea]: null } : s)), last + 2200);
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
				if (!mine) setRivalMood(hits.length ? 'happy' : 'idle');
				else if (sunk.length) setRivalMood('sad');
			}, last);
			land = last;

			// Found charms rise out of the sunk boat and fly to their owner's tray.
			if (r.found.length && !p.calm) {
				const boat = sea.fleet.find((b) => b.id === sunk[sunk.length - 1].sunk)!;
				const from = cellsPoint(hitSea, shipCells(boat));
				const add: Flight[] = [];
				r.found.forEach((charm, k) => {
					const to = charmTarget(side, charm);
					if (from && to) add.push({ id: ++ids.current, side, charm, from, to, delay: last + 700 + k * 180 });
				});
				if (add.length) {
					setHolds((h) => {
						const next = { you: { ...h.you }, rival: { ...h.rival } };
						for (const f of add) next[f.side][f.charm]++;
						return next;
					});
					setFlights((f) => [...f, ...add]);
				}
			}
		}
		if (r.peeks && a.kind === 'spyglass') {
			const sid = ++ids.current;
			setSpy((v) => ({ ...v, [hitSea]: { i: a.i, id: sid } }));
			later(() => setSpy((v) => (v[hitSea]?.id === sid ? { ...v, [hitSea]: null } : v)), 1200);
			audio.play('spy', { delay: 0.15 });
			const boats = r.peeks.filter((x) => x.ship).length;
			parts.push(
				mine
					? `Spyglass: ${boats ? `${boats} boat cell${boats === 1 ? '' : 's'}` : 'just water'} around ${cellName(a.i)}.`
					: `The rival used a Spyglass around your ${cellName(a.i)}.`,
			);
		}
		if (r.row) {
			const gid = ++ids.current;
			setGull((g) => ({ ...g, [hitSea]: { row: r.row!.row, id: gid } }));
			later(() => setGull((g) => (g[hitSea]?.id === gid ? { ...g, [hitSea]: null } : g)), 1500);
			audio.play('gull', { delay: p.calm ? 0 : 0.5 });
			parts.push(mine ? `Gull: ${r.row.total} boat cell${r.row.total === 1 ? '' : 's'} in row ${rowName(r.row.row)}.` : `A gull circles your row ${rowName(r.row.row)}.`);
		}
		if (r.found.length) {
			later(() => audio.play('charm'), land + 700);
			const names = r.found.map((c) => CHARMS.find((x) => x.id === c)!.name).join(' and a ');
			parts.push(mine ? `You found a ${names}.` : `They found a ${names}.`);
		}
		const text = parts.join(' ');
		if (r.shots.length && cast) later(() => setNote(text), land);
		else setNote(text);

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

		gameRef.current = r.game;
		setGame(r.game);
		p.onSave(r.game);
		if (r.game.winner) finishSoon(r.game, settle + 200);
		return land;
	};

	/** A charm landed in its tray: count it, and give its slot a little bump. */
	const landed = (f: Flight) => {
		setFlights((all) => all.filter((x) => x.id !== f.id));
		setHolds((h) => ({ ...h, [f.side]: { ...h[f.side], [f.charm]: Math.max(0, h[f.side][f.charm] - 1) } }));
		const el = mainRef.current?.querySelector<HTMLElement>(f.side === 'you' ? `[data-charm="${f.charm}"]` : '.their-charms');
		el?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
		audio.play('coin', { gain: 0.6 });
	};

	// A game saved after its last shot ends at once.
	useEffect(() => {
		if (game.winner && !end) finishSoon(game, 300);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// The rival's turn: it thinks, its aim circle glides to the target, then it acts.
	// It may use a free charm first, then a shot or a Flare.
	useEffect(() => {
		if (end || game.winner || settling) return;
		if (game.turn !== 'rival') {
			usedFree.current = false;
			return;
		}
		setRivalMood('think');
		const g = game;
		const think = AIM_MS[g.level] * (p.calm ? 1 : 0.55) + (usedFree.current ? 200 : 0);
		const glide = p.calm ? 0 : 800;
		let fire = 0;
		const id = window.setTimeout(() => {
			if (gameRef.current !== g) return;
			let a: Action = rivalAction(g, 'rival', usedFree.current);
			let r = act(g, 'rival', a);
			if (!r) {
				a = { kind: 'shoot', i: g.seas.you.shots.indexOf(UNKNOWN) };
				r = act(g, 'rival', a);
			}
			if (!r) return;
			const done = r;
			const used = a;
			if (!p.calm) setReticle({ box: aimBox(used), id: ++ids.current });
			fire = window.setTimeout(() => {
				if (gameRef.current !== g) return;
				// One free charm per turn. The turn goes on after a hit, but not a second free charm.
				if (used.kind === 'spyglass' || used.kind === 'gull') usedFree.current = true;
				const land = show(done, 'rival', used);
				if (done.game.turn === 'you') later(() => setReticle(null), land + 250);
			}, glide);
		}, think);
		return () => {
			clearTimeout(id);
			clearTimeout(fire);
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [game, end, settling]);

	// The turn outline glides between the two harbors.
	useLayoutEffect(() => {
		const main = mainRef.current;
		if (!main) return;
		const place = () => {
			const el = main.querySelector<HTMLElement>(shownTurn === 'you' ? '.harbor.big' : '.harbor.small');
			if (!el || end) return setRing(null);
			const m = main.getBoundingClientRect();
			const b = el.getBoundingClientRect();
			setRing({ left: b.left - m.left, top: b.top - m.top, width: b.width, height: b.height });
		};
		place();
		const ro = new ResizeObserver(place);
		ro.observe(main);
		return () => ro.disconnect();
	}, [shownTurn, end]);

	const tap = (i: number) => {
		const g = gameRef.current;
		if (!yourTurn || p.covered) return;
		let a: Action;
		if (armed === 'flare') a = { kind: 'flare', i };
		else if (armed === 'spyglass') a = { kind: 'spyglass', i };
		else if (armed === 'gull') a = { kind: 'gull', row: rowOf(i) };
		else a = { kind: 'shoot', i };
		const r = act(g, 'you', a);
		if (!r) {
			audio.play('blocked');
			setShake({ at: i, id: ++ids.current });
			later(() => setShake(null), 420);
			return;
		}
		setArmed(null);
		setHover(null);
		show(r, 'you', a);
	};

	const toggleCharm = (c: CharmId) => {
		if (!yourTurn || !game.charms.you.includes(c)) return;
		audio.play('ui');
		setArmed((a) => (a === c ? null : c));
	};

	useKeys((e) => {
		if (p.covered || e.metaKey || e.ctrlKey) return;
		const k = e.key.toLowerCase();
		if (k === 'f') toggleCharm('flare');
		else if (k === 's') toggleCharm('spyglass');
		else if (k === 'g') toggleCharm('gull');
	});

	const rival = game.seas.rival;
	const you = game.seas.you;
	const aimCells = armed && hover !== null ? (armed === 'flare' ? flareArea(hover) : armed === 'gull' ? rowCells(rowOf(hover)) : plusArea(hover)) : [];
	const count = (side: Side, c: CharmId) => Math.max(0, game.charms[side].filter((x) => x === c).length - holds[side][c]);
	const earnedSoFar = rival.sunk.length * EARN.sink;

	const status = end ? (end.won ? 'You sank the whole fleet!' : 'Your fleet is down.') : armed ? AIM_HINT[armed] : (note ?? (yourTurn ? 'Tap their harbor to shoot.' : 'The rival is aiming…'));
	const turnLine = end ? '' : shownTurn === 'you' ? 'Your turn' : 'Rival’s turn';

	return (
		<main ref={mainRef} className={`play${shownTurn === 'you' ? ' your-turn' : ' their-turn'}${settling ? ' settling' : ''}`} data-layer={end ? undefined : ''}>
			{ring && <span className={`turn-ring${shownTurn === 'you' ? ' mine' : ''}`} style={ring} aria-hidden="true" />}
			<header className="bar">
				<button type="button" className="icon-btn" onClick={p.onQuit} aria-label="Back to the menu">
					<Icon name="back" />
				</button>
				<div className="bar-title">
					<b>Vs {LEVEL_NAME[level]}</b>
					<span>Shot {game.shots.you + (yourTurn ? 1 : 0)}</span>
				</div>
				<CoinChip coins={p.coins} extra={earnedSoFar || undefined} />
				<button type="button" className="icon-btn" onClick={p.onSettings} aria-label="Settings">
					<Icon name="gear" />
				</button>
			</header>

			<section className="side rival-side" aria-label="The rival's harbor">
				<div className="side-head">
					<RivalFace level={level} mood={end ? (end.won ? 'sad' : 'happy') : rivalMood} size={36} />
					<span className="side-name">
						<b>Their harbor</b>
						<FleetDots sea={rival} />
					</span>
					<span className="their-charms" aria-label={`The rival holds ${game.charms.rival.length} charms`}>
						{CHARMS.map((c) =>
							count('rival', c.id) ? (
								<span key={c.id} className="mini-charm" title={c.name}>
									<Icon name={c.id} size={15} />
									{count('rival', c.id) > 1 && <small>{count('rival', c.id)}</small>}
								</span>
							) : null,
						)}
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
					onHover={setHover}
					locked={!yourTurn}
					shake={shake}
					calm={p.calm}
				/>
			</section>

			<p className={`status${note && !armed ? ' note' : ''}${armed ? ' armed' : ''}`} aria-live="polite">
				{turnLine && <span className="turn-pill">{turnLine}</span>} {status}
			</p>

			<div className="charm-tray" role="group" aria-label="Your charms">
				{CHARMS.map((c) => {
					const n = count('you', c.id);
					return (
						<button
							key={c.id}
							type="button"
							className={`charm${armed === c.id ? ' on' : ''}${n ? ' has' : ''}`}
							data-charm={c.id}
							aria-pressed={armed === c.id}
							disabled={!n || !yourTurn}
							onClick={() => toggleCharm(c.id)}
							title={c.blurb}
						>
							<span className="charm-icon">
								<Icon name={c.id} size={20} />
							</span>
							<span className="charm-text">
								<b>{c.name}</b>
								<small>{n ? (c.usesTurn ? 'Ends turn' : 'Keeps turn') : 'Sink to find'}</small>
							</span>
							<span className="charm-count">{n}</span>
						</button>
					);
				})}
			</div>

			<section className="side home-side" aria-label="Your harbor">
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
					reticle={reticle}
					paint={p.paint}
					calm={p.calm}
				/>
				<div className="home-info">
					<b>Your harbor</b>
					<ul className="fleet-list">
						{FLEET.map((s) => {
							const b = you.fleet.find((x) => x.id === s.id)!;
							const hits = shipCells(b).filter((i) => you.shots[i] === 2).length;
							const down = you.sunk.includes(s.id);
							return (
								<li key={s.id} className={down ? 'down' : ''}>
									<span>{s.name}</span>
									<span className="hp" aria-label={down ? 'sunk' : `${s.len - hits} of ${s.len} afloat`}>
										{Array.from({ length: s.len }, (_, k) => (
											<i key={k} className={k < hits ? 'lit' : ''} />
										))}
									</span>
								</li>
							);
						})}
					</ul>
				</div>
			</section>

			{flights.map((f) => (
				<CharmFlight key={f.id} flight={f} onDone={() => landed(f)} />
			))}
			{end && <EndSheet info={end} game={game} calm={p.calm} onAgain={p.onAgain} onNewGame={p.onNewGame} onMenu={p.onQuit} />}
		</main>
	);
}

/** The rival's fleet as little bars, one per boat. Sunk ones are crossed out. */
function FleetDots({ sea }: { sea: Sea }) {
	return (
		<span className="fleet-dots" aria-label={`${sea.fleet.length - sea.sunk.length} of ${sea.fleet.length} boats afloat`}>
			{FLEET.map((s) => (
				<span key={s.id} className={`fd${sea.sunk.includes(s.id) ? ' down' : ''}`} style={{ ['--len' as string]: s.len }} title={s.name} />
			))}
		</span>
	);
}

/** A found charm: it pops up out of the sunk boat, then arcs over to its tray slot. */
function CharmFlight({ flight, onDone }: { flight: Flight; onDone: () => void }) {
	const el = useRef<HTMLSpanElement>(null);
	const done = useRef(onDone);
	done.current = onDone;
	useLayoutEffect(() => {
		const { from, to, delay } = flight;
		const dx = to.x - from.x;
		const dy = to.y - from.y;
		const lift = Math.min(90, Math.abs(dx) * 0.25 + 40);
		const anim = el.current?.animate(
			[
				{ transform: 'translate(-50%, -50%) scale(0.3)', opacity: 0 },
				{ transform: 'translate(-50%, -110%) scale(1.15)', opacity: 1, offset: 0.25 },
				{ transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - lift}px)) scale(1)`, opacity: 1, offset: 0.62 },
				{ transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.7)`, opacity: 0.9 },
			],
			{ duration: 1000, delay, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'both' },
		);
		if (!anim) return done.current();
		anim.onfinish = () => done.current();
		return () => anim.cancel();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);
	return createPortal(
		<span ref={el} className={`charm-flight ${flight.side}`} style={{ left: flight.from.x, top: flight.from.y }} aria-hidden="true">
			<Icon name={flight.charm} size={20} />
		</span>,
		document.body,
	);
}

function EndSheet({ info, game, calm, onAgain, onNewGame, onMenu }: { info: FinishInfo; game: GameState; calm: boolean; onAgain: () => void; onNewGame: () => void; onMenu: () => void }) {
	// Each earning slides in after the last, with a soft tick, and the total counts up.
	const STEP = 320;
	const START = 700;
	const [shown, setShown] = useState(calm ? info.total : 0);
	useEffect(() => {
		if (calm || !info.total) return;
		const ts: number[] = [];
		let sum = 0;
		info.earned.forEach((e, k) => {
			const from = sum;
			sum += e.coins;
			const to = sum;
			ts.push(
				window.setTimeout(() => {
					audio.play('coin', { gain: 0.55 });
					const t0 = performance.now();
					const tick = () => {
						const f = Math.min(1, (performance.now() - t0) / 260);
						setShown(Math.round(from + (to - from) * f));
						if (f < 1) ts.push(window.setTimeout(tick, 30));
					};
					tick();
				}, START + k * STEP),
			);
		});
		return () => ts.forEach(clearTimeout);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);
	const title = info.won ? 'You win!' : 'The rival wins';
	const sub = info.won ? (info.newBest ? `A new best on ${LEVEL_NAME[game.level]}!` : 'Calm seas and a clear win.') : 'So close. Try again?';
	const acc = game.fired.you ? Math.round((game.hits.you / game.fired.you) * 100) : 0;
	return (
		<div className="sheet-back" data-layer>
			<div className="sheet end-sheet" role="dialog" aria-modal="true" aria-label={title}>
				<div className="end-face">
					<RivalFace level={game.level} mood={info.won ? 'sad' : 'happy'} size={72} />
				</div>
				<h2>{title}</h2>
				<p className="muted">{sub}</p>
				<div className="end-stats">
					<span>
						<b>{game.shots.you}</b>
						<small>Shots</small>
					</span>
					<span>
						<b>{game.hits.you}</b>
						<small>Hits</small>
					</span>
					<span>
						<b>{acc}%</b>
						<small>Aim</small>
					</span>
					<span>
						<b>{game.seas.rival.sunk.length}/5</b>
						<small>Sunk</small>
					</span>
				</div>
				<ul className="earn-list">
					{info.earned.map((e, k) => (
						<li key={e.label} className={calm ? undefined : 'earn-in'} style={{ animationDelay: `${START + k * STEP}ms` }}>
							<span>{e.label}</span>
							<b>+{e.coins}</b>
						</li>
					))}
					{!info.earned.length && <li className="muted">No Coins this time. Each boat you sink pays.</li>}
				</ul>
				<p className="earn-total">
					<CoinIcon /> +{shown} <span className="muted">· {info.coins - info.total + shown} in all</span>
				</p>
				<button type="button" className="btn primary wide" onClick={onAgain} autoFocus>
					<Icon name="reset" size={18} /> Play again
				</button>
				<div className="row">
					<button type="button" className="btn" onClick={onNewGame}>
						New game
					</button>
					<button type="button" className="btn" onClick={onMenu}>
						Menu
					</button>
				</div>
			</div>
		</div>
	);
}
