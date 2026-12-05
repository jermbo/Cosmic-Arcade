/** The Endless modes: a menu, the Clock run (fast) and the Road trip (calm). */
import type { ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { audio } from '../app/audio.ts';
import type { Paths } from '../app/game.ts';
import { answerFrames, emptyPaths, isLinked, progress } from '../app/game.ts';
import { useLines } from '../app/lines.ts';
import type { EndlessSave, Leg, Settings } from '../app/save.ts';
import { formatTime, tripOver } from '../app/save.ts';
import type { Earning, Looks } from '../app/shop.ts';
import { CLOCK, clockBoard, clockSize, entryRow, exitRow, roadBoard } from '../core/endless.ts';
import type { Place } from '../core/places.ts';
import { ALL_POSTCARDS, ROUTES, SCENE_GROUND, arrivals, legOf, postcardId, roadSize, routeOf } from '../core/places.ts';
import type { Puzzle } from '../core/types.ts';
import { Board } from './Board.tsx';
import { CoinChip, Icon } from './bits.tsx';
import { Postcard } from './Postcard.tsx';
import type { TintMood } from './Tint.tsx';
import { Tint } from './Tint.tsx';

// ------------------------------------------------------------------ menu

interface MenuProps {
	endless: EndlessSave;
	onClock: () => void;
	onRoad: () => void;
	onNewTrip: () => void;
	onPostcards: () => void;
	onBack: () => void;
}

export function EndlessMenu({ endless, onClock, onRoad, onNewTrip, onPostcards, onBack }: MenuProps) {
	const going = endless.stops > 0 || !!endless.paths;
	const route = routeOf(endless.trip);
	const leg = legOf(route, endless.stops);
	const over = tripOver(endless);
	const got = endless.postcards.length;
	const fan = ALL_POSTCARDS.filter((c) => endless.postcards.includes(c.id)).slice(-3);
	return (
		<main className="menu page">
			<header className="bar">
				<button type="button" className="icon-btn" onClick={onBack} aria-label="Back">
					<Icon name="back" />
				</button>
				<div className="bar-title">
					<b>Endless</b>
				</div>
			</header>
			<p className="lead">Two ways to keep going. One is quick, one is calm.</p>

			<button type="button" className="mode-card clock-card" onClick={onClock}>
				<span className="mode-art" aria-hidden="true">
					<svg viewBox="0 0 60 60">
						<circle cx="30" cy="32" r="22" className="ma-face" />
						<path d="M30 32 L30 18 M30 32 L40 38" className="ma-hand" />
						<rect x="25" y="4" width="10" height="6" rx="3" className="ma-face" />
					</svg>
				</span>
				<span className="mode-text">
					<b>Clock run</b>
					<span>Race the clock. Each board you solve adds time, and the boards grow.</span>
					<small>{endless.clockBest > 0 ? `Best: ${endless.clockBest} board${endless.clockBest === 1 ? '' : 's'}` : 'No runs yet'}</small>
				</span>
				<span className="mode-go">Play</span>
			</button>

			<div className="mode-card road-card">
				<span className="mode-art" aria-hidden="true">
					<svg viewBox="0 0 60 60">
						<path d="M6 44 C 20 44 18 16 32 16 C 46 16 42 40 54 40" className="ma-road" />
						<circle cx="6" cy="44" r="5" className="ma-dot" />
						<circle cx="54" cy="40" r="5" className="ma-dot" />
					</svg>
				</span>
				<span className="mode-text">
					<b>Road trip</b>
					<span>No clock. Drive the red road from place to place, and collect a postcard at each one.</span>
					<small>
						{route.name}
						{over ? ' · Trip done' : going ? ` · Stop ${endless.stops + 1} · ${leg.left} stop${leg.left === 1 ? '' : 's'} to ${leg.place.name}` : ` · First stop: ${leg.place.name}`}
					</small>
				</span>
				<span className="mode-btns">
					<button type="button" className="btn primary" onClick={onRoad}>
						{over ? 'See the end' : going ? 'Continue' : 'Start'}
					</button>
					{going && !over && (
						<button type="button" className="btn" onClick={onNewTrip}>
							New trip
						</button>
					)}
				</span>
			</div>

			<button type="button" className="album-card" onClick={onPostcards}>
				<span className="album-fan" aria-hidden="true">
					{fan.length ? (
						fan.map((c, i) => <Postcard key={c.id} place={c.place} at={c.at} style={{ ['--i' as string]: i - (fan.length - 1) / 2 }} />)
					) : (
						<Postcard place={ROUTES[0].places[0]} at={arrivals(ROUTES[0])[0]} locked />
					)}
				</span>
				<span className="mode-text">
					<b>Postcards</b>
					<span>
						{got} of {ALL_POSTCARDS.length} collected
						{endless.tripsDone > 0 && ` · ${endless.tripsDone} trip${endless.tripsDone === 1 ? '' : 's'} done`}
					</span>
				</span>
			</button>
		</main>
	);
}

// ------------------------------------------------------------------ postcards

export function Postcards({ endless, onBack }: { endless: EndlessSave; onBack: () => void }) {
	const [open, setOpen] = useState<string | null>(null);
	const big = ALL_POSTCARDS.find((c) => c.id === open);
	return (
		<main className="menu page">
			<header className="bar">
				<button type="button" className="icon-btn" onClick={onBack} aria-label="Back">
					<Icon name="back" />
				</button>
				<div className="bar-title">
					<b>Postcards</b>
					<span>
						{endless.postcards.length} of {ALL_POSTCARDS.length}
					</span>
				</div>
			</header>
			<p className="lead">Each Road trip follows a route. Reach a place to get its postcard. Reach the last place to finish the trip, and the next trip takes a new route.</p>
			{ROUTES.map((route) => {
				const at = arrivals(route);
				const mine = route.places.filter((pl) => endless.postcards.includes(postcardId(route, pl))).length;
				const now = routeOf(endless.trip).id === route.id;
				return (
					<section key={route.id} className="album-route">
						<h2>
							{route.name}
							<small>
								{now && 'On the road · '}
								{mine}/{route.places.length}
							</small>
						</h2>
						<div className="album-grid">
							{route.places.map((pl, i) => {
								const id = postcardId(route, pl);
								const have = endless.postcards.includes(id);
								return have ? (
									<button key={id} type="button" className="album-slot" onClick={() => setOpen(id)} aria-label={`Postcard from ${pl.name}`}>
										<Postcard place={pl} at={at[i]} />
									</button>
								) : (
									<span key={id} className="album-slot">
										<Postcard place={pl} at={at[i]} locked />
									</span>
								);
							})}
						</div>
					</section>
				);
			})}
			{big && (
				<div className="sheet-back" onClick={() => setOpen(null)}>
					<div className="postcard-view" role="dialog" aria-modal="true" aria-label={`Postcard from ${big.place.name}`}>
						<Postcard place={big.place} at={big.at} className="tossed" />
						<p>
							{big.route.name} · stop {big.at}
						</p>
					</div>
				</div>
			)}
		</main>
	);
}

// ------------------------------------------------------------------ the board with its tools

interface RunBoardProps {
	p: Puzzle;
	looks: Looks;
	settings: Settings;
	initial?: Paths;
	onChange?: (paths: Paths) => void;
	onSolved: () => void;
	onDrawing?: (color: number) => void;
	/** Small marks at the left and right edge where the road comes in and leaves. */
	edges?: { inRow: number; outRow: number };
	/** The answer being drawn in: the board shows these lines and takes no input. */
	show?: { paths: Paths; pulse: number } | null;
	/** A tap while the answer draws. */
	onSkip?: () => void;
	children?: ReactNode;
}

/** One board and its tools. Keyed by the puzzle id, so each board starts clean. */
function RunBoard({ p, looks, settings, initial, onChange, onSolved, onDrawing, edges, show, onSkip }: RunBoardProps) {
	const lines = useLines(p, { initial, haptics: settings.haptics, onChange, onSolved: () => onSolved() });
	useEffect(() => onDrawing?.(lines.drawing), [lines.drawing, onDrawing]);
	const at = (row: number) => `${((row + 0.5) / p.h) * 100}%`;
	const shownLinked = useMemo(() => (show ? p.pairs.map((_, k) => isLinked(p, show.paths, k)) : null), [p, show]);
	return (
		<>
			<div className={`board-wrap${edges ? ' with-edges' : ''}${show ? ' showing' : ''}`} onClick={show ? onSkip : undefined}>
				<div className="board-frame">
					{edges && <span className="edge-in" style={{ top: at(edges.inRow) }} aria-hidden="true" />}
					{show && shownLinked ? (
						<Board
							puzzle={p}
							paths={show.paths}
							lineLook={looks.line}
							dotLook={looks.dot}
							marks={settings.dotMarks}
							tint={settings.fillTint}
							drawing={-1}
							linked={shownLinked}
							pulse={show.pulse}
							label="The answer to the last board, drawing in"
						/>
					) : (
						<Board
							puzzle={p}
							paths={lines.view}
							lineLook={looks.line}
							dotLook={looks.dot}
							marks={settings.dotMarks}
							tint={settings.fillTint}
							drawing={lines.drawing}
							linked={lines.linked}
							pulse={lines.pulse}
							solved={lines.solved}
							onDown={lines.down}
							onMove={lines.move}
							onUp={lines.up}
							label={`${p.w} by ${p.h} board, ${lines.progress.linked} of ${lines.progress.total} lines linked, ${lines.progress.fillPct}% filled`}
						/>
					)}
					{edges && <span className="edge-out" style={{ top: at(edges.outRow) }} aria-hidden="true" />}
				</div>
				{show && (
					<button type="button" className="skip-chip" onClick={(e) => (e.stopPropagation(), onSkip?.())}>
						Skip
					</button>
				)}
			</div>
			<footer className="tools two">
				<button type="button" className="tool" onClick={lines.undo} disabled={!lines.canUndo || !!show}>
					<Icon name="undo" />
					<span>Undo</span>
				</button>
				<button type="button" className="tool" onClick={lines.clear} disabled={!!show || lines.solved || lines.progress.filled === p.pairs.length * 2}>
					<Icon name="reset" />
					<span>Clear</span>
				</button>
			</footer>
		</>
	);
}

function Earned({ earned, coins }: { earned: Earning[]; coins: number }) {
	return (
		<>
			{earned.length > 0 && (
				<ul className="earned">
					{earned.map((e, i) => (
						<li key={i} style={{ ['--i' as string]: i }}>
							<span>{e.label}</span>
							<b>+{e.coins}</b>
						</li>
					))}
				</ul>
			)}
			<div className="coins-row">
				<CoinChip coins={coins} />
			</div>
		</>
	);
}

// ------------------------------------------------------------------ clock run

export interface ClockResult {
	earned: Earning[];
	isBest: boolean;
	coins: number;
}

interface ClockProps {
	looks: Looks;
	settings: Settings;
	/** Today's clock: the day (YYYY-MM-DD). Its boards are the same for everyone that day. */
	daily?: string;
	/** The best run: all time, or of the day for Today's clock. */
	best: number;
	covered: boolean;
	backSignal: number;
	onFinish: (boards: number) => ClockResult;
	onSettings: () => void;
	onExit: () => void;
}

type Frame = ReturnType<typeof answerFrames>[number];

export function ClockRun({ looks, settings, daily, best, covered, backSignal, onFinish, onSettings, onExit }: ClockProps) {
	const [run, setRun] = useState(() => (daily ? `daily-${daily}` : String(Date.now())));
	const [phase, setPhase] = useState<'ready' | 'run' | 'reveal' | 'over'>('ready');
	const [n, setN] = useState(0);
	const [left, setLeft] = useState(CLOCK.startMs);
	const [bonus, setBonus] = useState<{ ms: number; key: number } | null>(null);
	const [result, setResult] = useState<(ClockResult & { boards: number; ranOut: boolean; last: { linked: number; total: number } | null }) | null>(null);
	const [drawing, setDrawing] = useState(-1);
	const [cheer, setCheer] = useState(false);
	const [show, setShow] = useState<{ paths: Paths; pulse: number; color: number } | null>(null);
	const size = clockSize(n);
	const p = useMemo(() => clockBoard(run, n), [run, n]);
	// Make the next board early, so it is ready the moment this one is solved.
	useEffect(() => {
		const id = window.setTimeout(() => clockBoard(run, n + 1), 200);
		return () => clearTimeout(id);
	}, [run, n]);

	const nRef = useRef(n);
	nRef.current = n;
	/** The lines on the current board, as they last settled. */
	const drawn = useRef<{ id: string; paths: Paths }>({ id: '', paths: [] });
	const frames = useRef<Frame[]>([]);

	const record = (ranOut: boolean) => {
		const boards = nRef.current;
		const mine = drawn.current.id === p.id ? drawn.current.paths : emptyPaths(p);
		const pr = progress(p, mine);
		setResult({ ...onFinish(boards), boards, ranOut, last: ranOut ? { linked: pr.linked, total: pr.total } : null });
		return mine;
	};
	const showResults = () => {
		setPhase('over');
		audio.play('solve');
		audio.duck(3);
	};
	/** Back during a run: it ends at once. */
	const end = () => {
		record(false);
		showResults();
	};
	/** Time ran out: the answer to the last board draws itself in, then the results. */
	const timeUp = () => {
		const mine = record(true);
		frames.current = answerFrames(p, mine);
		if (!frames.current.length) return showResults();
		setPhase('reveal');
	};
	const skip = () => {
		const last = frames.current[frames.current.length - 1];
		if (last) setShow({ paths: last.paths, pulse: -1, color: -1 });
		showResults();
	};

	// The answer draws one square at a time, each line with its own tune.
	useEffect(() => {
		if (phase !== 'reveal') return;
		const list = frames.current;
		const stepMs = Math.max(28, Math.min(70, 2600 / list.length));
		let i = 0;
		let timer = 0;
		const tick = () => {
			if (i >= list.length) {
				timer = window.setTimeout(showResults, 1400);
				return;
			}
			const f = list[i++];
			setShow({ paths: f.paths, pulse: f.linked ? f.color : -1, color: f.color });
			audio.step(f.color, f.length);
			if (f.linked) audio.play('link');
			timer = window.setTimeout(tick, f.linked ? stepMs + 180 : stepMs);
		};
		timer = window.setTimeout(tick, 550);
		return () => clearTimeout(timer);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [phase]);

	// The clock: it stops while a dialog is open or the game is out of view.
	useEffect(() => {
		if (phase !== 'run' || covered) return;
		let t = performance.now();
		const id = window.setInterval(() => {
			const now = performance.now();
			const dt = document.visibilityState === 'visible' ? now - t : 0;
			t = now;
			setLeft((l) => Math.max(0, l - dt));
		}, 100);
		return () => clearInterval(id);
	}, [phase, covered]);
	useEffect(() => {
		if (phase === 'run' && left <= 0) timeUp();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [left, phase]);

	// Back: during a run it ends the run; while the answer draws it skips; otherwise it leaves.
	const firstBack = useRef(backSignal);
	useEffect(() => {
		if (backSignal === firstBack.current) return;
		if (phase === 'run') end();
		else if (phase === 'reveal') skip();
		else onExit();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [backSignal]);

	const solved = () => {
		const add = CLOCK.bonusMs(size);
		setBonus({ ms: add, key: Date.now() });
		setLeft((l) => l + add);
		setCheer(true);
		window.setTimeout(() => {
			setCheer(false);
			setN((x) => x + 1);
		}, 700);
	};

	const again = () => {
		// Today's clock keeps its boards; a free run gets new ones.
		if (!daily) setRun(String(Date.now()));
		setN(0);
		setLeft(CLOCK.startMs);
		setResult(null);
		setShow(null);
		setPhase('run');
		audio.play('page');
	};

	const low = phase === 'run' && left < 10_000;
	const mood: TintMood = phase === 'reveal' ? 'wow' : cheer ? 'happy' : low ? 'wow' : drawing >= 0 ? 'draw' : 'idle';
	const title = daily ? 'Today’s clock' : 'Clock run';

	return (
		<div className="play endless-play">
			<header className="bar">
				<button type="button" className="icon-btn" onClick={() => (phase === 'run' ? end() : phase === 'reveal' ? skip() : onExit())} aria-label={phase === 'run' ? 'End the run' : 'Back'}>
					<Icon name="back" />
				</button>
				<div className="bar-title">
					<b>{title}</b>
					<span>
						Board {n + 1} · {size}×{size}
					</span>
				</div>
				<span className="score-chip" aria-label={`${n} boards solved`}>
					{n}
				</span>
				<button type="button" className="icon-btn" onClick={onSettings} aria-label="Settings">
					<Icon name="gear" />
				</button>
			</header>

			<div className={`clock-face${low ? ' low' : ''}${phase === 'reveal' ? ' out' : ''}`}>
				<Tint mood={mood} color={phase === 'reveal' ? (show?.color ?? -1) : drawing} size={42} />
				<b aria-live="off">{formatTime(left)}</b>
				{phase === 'reveal' ? (
					<span className="clock-note">Here’s how it goes</span>
				) : (
					bonus && (
						<span key={bonus.key} className="clock-bonus">
							+{bonus.ms / 1000}s
						</span>
					)
				)}
				<div className="clock-bar" aria-hidden="true">
					<i style={{ width: `${Math.min(100, (left / CLOCK.startMs) * 100)}%` }} />
				</div>
			</div>

			<RunBoard
				key={p.id}
				p={p}
				looks={looks}
				settings={settings}
				onChange={(paths) => (drawn.current = { id: p.id, paths })}
				onSolved={solved}
				onDrawing={setDrawing}
				show={phase === 'reveal' || (phase === 'over' && show) ? show : null}
				onSkip={phase === 'reveal' ? skip : undefined}
			/>

			{phase === 'ready' && (
				<div className="sheet-back">
					<div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
						<Tint mood="wow" color={4} size={56} />
						<h2>{title}</h2>
						{daily ? (
							<p>Everyone gets the same boards today. Play as often as you like. Your best run counts, and solving a board keeps your daily streak.</p>
						) : (
							<p>
								You start with {CLOCK.startMs / 1000} seconds. Each board you solve adds time. Every two boards, the board grows.
							</p>
						)}
						{best > 0 && (
							<p className="badge">
								{daily ? 'Best today' : 'Best'}: {best} boards
							</p>
						)}
						<div className="row">
							<button type="button" className="btn" onClick={onExit}>
								Back
							</button>
							<button type="button" className="btn primary" onClick={again} autoFocus>
								Start
							</button>
						</div>
					</div>
				</div>
			)}

			{phase === 'over' && result && (
				<div className="sheet-back">
					<div className="sheet results" role="dialog" aria-modal="true" aria-label="Run over">
						<Tint mood="happy" color={result.isBest ? 2 : -1} size={60} />
						<h2>{result.ranOut ? 'Time’s up!' : 'Run over'}</h2>
						<div className="stats two">
							<div>
								<span>Boards</span>
								<b>{result.boards}</b>
							</div>
							{daily ? (
								<div>
									<span>Best today</span>
									<b>{Math.max(best, result.boards)}</b>
								</div>
							) : (
								<div>
									<span>Biggest</span>
									<b>{result.boards ? `${clockSize(result.boards - 1)}×${clockSize(result.boards - 1)}` : '–'}</b>
								</div>
							)}
						</div>
						{result.last && result.last.linked > 0 && (
							<p className="close-call">
								So close: {result.last.linked} of {result.last.total} lines on the last board.
							</p>
						)}
						{result.isBest && result.boards > 0 && <p className="badge">{daily ? 'New best today' : 'New best run'}</p>}
						<Earned earned={result.earned} coins={result.coins} />
						<div className="row">
							<button type="button" className="btn" onClick={onExit}>
								Menu
							</button>
							<button type="button" className="btn primary" onClick={again} autoFocus>
								Again
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}

// ------------------------------------------------------------------ road trip

const groundOf = (trip: number, stop: number) => `color-mix(in oklab, ${SCENE_GROUND[legOf(routeOf(trip), stop).place.scene]} 40%, var(--board))`;

/** One past stop on the map: the road bright, the other lines faint, on the ground of its scene. */
function MapLeg({ leg, inY, h, ground }: { leg: Leg; inY: number; h: number; ground: string }) {
	const s = h / leg.size;
	const pt = (c: number) => `${(c % leg.size) * s + s / 2} ${Math.floor(c / leg.size) * s + s / 2}`;
	const last = leg.road[leg.road.length - 1];
	const road = `M 0 ${inY * h} L ${leg.road.map(pt).join(' L ')} L ${leg.size * s} ${Math.floor(last / leg.size) * s + s / 2}`;
	return (
		<svg className="map-leg" viewBox={`0 0 ${leg.size * s} ${h}`} width={leg.size * s} height={h} aria-hidden="true">
			<rect width={leg.size * s} height={h} className="map-ground" style={{ fill: ground }} />
			{leg.others.map((line, i) => (
				<path key={i} d={`M ${line.map(pt).join(' L ')}`} className="map-other" style={{ stroke: `var(--c${i + 1})` }} />
			))}
			<path d={road} className="map-road" />
		</svg>
	);
}

/** A flag on the map where a place was reached. */
function MapFlag({ place, h }: { place: Place; h: number }) {
	return (
		<span className="map-flag" style={{ height: h }} title={place.name}>
			<svg viewBox="0 0 16 40" width={12} height={h} aria-hidden="true">
				<path d="M3 38 L 3 4" className="flag-pole" />
				<path d="M3 4 L 14 8 L 3 12 Z" style={{ fill: SCENE_GROUND[place.scene] }} className="flag-cloth" />
			</svg>
		</span>
	);
}

interface Arrival {
	places: Place[];
	earned: Earning[];
}

interface RoadProps {
	endless: EndlessSave;
	coins: number;
	looks: Looks;
	settings: Settings;
	onSave: (paths: Paths) => void;
	onStop: (leg: Leg) => { earned: Earning[]; coins: number; places: Place[] };
	/** Postcards a trip had earned before it had places. */
	onCatchUp: () => Arrival;
	onNewTrip: () => void;
	onPostcards: () => void;
	onSettings: () => void;
	onExit: () => void;
}

export function RoadTrip({ endless, coins, looks, settings, onSave, onStop, onCatchUp, onNewTrip, onPostcards, onSettings, onExit }: RoadProps) {
	const { trip, stops, legs } = endless;
	const route = routeOf(trip);
	const at = arrivals(route);
	const leg = legOf(route, stops);
	const over = tripOver(endless);
	const lastLeg = legs[legs.length - 1];
	const entry = stops > 0 && lastLeg ? Math.floor(lastLeg.road[lastLeg.road.length - 1] / lastLeg.size) : null;
	const p = useMemo(() => (over ? null : roadBoard(trip, stops, entry)), [over, trip, stops, entry]);
	const [toast, setToast] = useState<{ earned: Earning[]; key: number } | null>(null);
	const [drawing, setDrawing] = useState(-1);
	const [cheer, setCheer] = useState(false);
	const [askNew, setAskNew] = useState(false);
	const [arrival, setArrival] = useState<Arrival | null>(null);
	const mapRef = useRef<HTMLDivElement>(null);
	useEffect(() => {
		mapRef.current?.scrollTo({ left: mapRef.current.scrollWidth, behavior: 'smooth' });
	}, [stops]);
	// Make the next stop early, in the background.
	useEffect(() => {
		if (!p) return;
		const id = window.setTimeout(() => {
			if (stops + 1 < at[at.length - 1]) roadBoard(trip, stops + 1, exitRow(p));
		}, 300);
		return () => clearTimeout(id);
	}, [trip, stops, p, at]);
	// A trip from before places: hand over the postcards it has already earned.
	useEffect(() => {
		const got = onCatchUp();
		if (got.places.length) {
			setArrival(got);
			audio.play('solve');
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const solved = () => {
		if (!p) return;
		setCheer(true);
		const done: Leg = { size: p.w, road: p.solution[0], others: p.solution.slice(1) };
		window.setTimeout(() => {
			const res = onStop(done);
			setToast({ earned: res.earned, key: Date.now() });
			setCheer(false);
			audio.play('coin');
			if (res.places.length) {
				window.setTimeout(() => {
					setArrival({ places: res.places, earned: res.earned.filter((e) => e.label !== 'Stop reached') });
					audio.play('solve');
					audio.duck(3);
				}, 500);
			}
		}, 800);
	};

	const H = 52;
	// Where the road enters each map leg, as a share of its height.
	const inYs = legs.map((l, i) => {
		if (i === 0) return (Math.floor(l.road[0] / l.size) + 0.5) / l.size;
		const prev = legs[i - 1];
		return (Math.floor(prev.road[prev.road.length - 1] / prev.size) + 0.5) / prev.size;
	});
	const fromStart = legs.length === stops;
	const first = stops - legs.length;
	const next = routeOf(trip + 1);
	const showEnd = over && (!arrival || arrival.places.some((pl) => pl.id === route.places[route.places.length - 1].id));
	const card = arrival ? arrival.places[arrival.places.length - 1] : null;
	const cardAt = card ? at[route.places.indexOf(card)] : 0;

	return (
		<div className="play endless-play road">
			<header className="bar">
				<button type="button" className="icon-btn" onClick={onExit} aria-label="Back">
					<Icon name="back" />
				</button>
				<div className="bar-title">
					<b>Road trip</b>
					<span>{over ? route.name : `Stop ${stops + 1} · ${roadSize(trip, stops)}×${roadSize(trip, stops)}`}</span>
				</div>
				<button type="button" className="icon-btn" onClick={() => (over ? onNewTrip() : setAskNew(true))} aria-label="New trip">
					<Icon name="shuffle" />
				</button>
				<button type="button" className="icon-btn" onClick={onSettings} aria-label="Settings">
					<Icon name="gear" />
				</button>
			</header>

			<div className="road-map" ref={mapRef} aria-label={`Map: ${stops} stops so far`}>
				{fromStart && (
					<span className="map-start" aria-hidden="true">
						<svg viewBox="0 0 20 28" width={16} height={22}>
							<path d="M10 27 C 4 18 1 14 1 9.5 A 9 9 0 0 1 19 9.5 C 19 14 16 18 10 27 Z" className="pin" />
							<circle cx="10" cy="9.5" r="3.6" className="pin-hole" />
						</svg>
					</span>
				)}
				{legs.map((l, i) => {
					const stop = first + i;
					const place = at.indexOf(stop + 1);
					return (
						<span key={stop} className="map-step">
							<MapLeg leg={l} inY={inYs[i]} h={H} ground={groundOf(trip, stop)} />
							{place >= 0 && <MapFlag place={route.places[place]} h={H} />}
						</span>
					);
				})}
				{!over && (
					<span className="map-next" style={{ height: H, width: H }}>
						<Tint size={26} color={drawing >= 0 ? drawing : 0} mood={cheer ? 'happy' : drawing >= 0 ? 'draw' : 'idle'} />
					</span>
				)}
				{toast && (
					<span key={toast.key} className="road-toast">
						+{toast.earned.reduce((s, e) => s + e.coins, 0)}
					</span>
				)}
			</div>

			{!over && (
				<div className="road-next">
					<span className="rn-flag" style={{ background: SCENE_GROUND[leg.place.scene] }} aria-hidden="true" />
					<span className="rn-text">
						<b>{leg.place.name}</b> in {leg.left} stop{leg.left === 1 ? '' : 's'}
					</span>
					<span className="rn-bar" aria-hidden="true">
						<i style={{ width: `${(leg.done / leg.place.stops) * 100}%` }} />
					</span>
				</div>
			)}

			{p && (
				<>
					<RunBoard
						key={p.id}
						p={p}
						looks={looks}
						settings={settings}
						initial={endless.paths}
						onChange={onSave}
						onSolved={solved}
						onDrawing={setDrawing}
						edges={{ inRow: entryRow(p), outRow: exitRow(p) }}
					/>
					<p className="key-help">The red road comes in on the left and leaves on the right. The next stop starts where it leaves.</p>
				</>
			)}

			{(arrival || over) && (
				<div className="sheet-back">
					<div className="sheet arrival" role="dialog" aria-modal="true" aria-label={showEnd ? 'Trip done' : `You reached ${card?.name}`}>
						{showEnd ? (
							<>
								<div className="card-fan" aria-hidden="true">
									{route.places.map((pl, i) => (
										<Postcard key={pl.id} place={pl} at={at[i]} className="fanned" style={{ ['--i' as string]: i - (route.places.length - 1) / 2 }} />
									))}
								</div>
								<h2>Trip done!</h2>
								<p>
									You drove {route.name} from start to end: {stops} stops and {route.places.length} postcards. Next up: <b>{next.name}</b>.
								</p>
							</>
						) : (
							card && (
								<>
									<Postcard place={card} at={cardAt} className="tossed" />
									<h2>You reached {card.name}!</h2>
									<p>
										{arrival && arrival.places.length > 1 && `Plus ${arrival.places.length - 1} more postcard${arrival.places.length > 2 ? 's' : ''} from this trip. `}
										Next: <b>{leg.place.name}</b>, {leg.left} stop{leg.left === 1 ? '' : 's'} on.
									</p>
								</>
							)
						)}
						{arrival && arrival.earned.length > 0 && <Earned earned={arrival.earned} coins={coins} />}
						<div className="row">
							{showEnd ? (
								<>
									<button type="button" className="btn" onClick={onPostcards}>
										Postcards
									</button>
									<button
										type="button"
										className="btn primary"
										onClick={() => {
											setArrival(null);
											onNewTrip();
										}}
										autoFocus
									>
										Next trip
									</button>
								</>
							) : (
								<>
									<button type="button" className="btn" onClick={onPostcards}>
										Postcards
									</button>
									<button type="button" className="btn primary" onClick={() => setArrival(null)} autoFocus>
										Keep driving
									</button>
								</>
							)}
						</div>
					</div>
				</div>
			)}

			{askNew && (
				<div className="sheet-back" onClick={() => setAskNew(false)}>
					<div className="sheet small" role="dialog" aria-modal="true" aria-label="New trip" onClick={(e) => e.stopPropagation()}>
						<h2>Start a new trip?</h2>
						<p>
							This trip ends at {stops} stop{stops === 1 ? '' : 's'}, before {route.places[route.places.length - 1].name}. Your postcards stay. The new trip takes {next.name}.
						</p>
						<div className="row">
							<button type="button" className="btn" onClick={() => setAskNew(false)}>
								Keep going
							</button>
							<button
								type="button"
								className="btn primary"
								onClick={() => {
									setAskNew(false);
									onNewTrip();
								}}
							>
								New trip
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
