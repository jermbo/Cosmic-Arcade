/** A game: both harbors stacked, the charm tray, the rival's turns and the end sheet. */
import { useEffect, useRef, useState } from 'react';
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
import { CHARMS, FLEET, UNKNOWN, cellName, flareArea, rowCells, rowName, rowOf, shipCells, shipDef } from '../core/rules.ts';
import type { HarborBoat, Fresh } from './Harbor.tsx';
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
	spyglass: 'Spyglass: tap a cell to peek at it.',
	gull: 'Gull: tap any cell in a row.',
};

const shipName = (id: string) => shipDef(id as never).name;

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
	const ids = useRef(0);
	const usedFree = useRef(false);
	const timers = useRef<number[]>([]);
	const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
	useEffect(() => () => timers.current.forEach(clearTimeout), []);

	const level = game.level;
	const yourTurn = game.turn === 'you' && !end;

	const finishSoon = (g: GameState, wait: number) => {
		later(() => {
			const info = p.onFinish(g);
			setEnd(info);
			setArmed(null);
			audio.play(info.won ? 'win' : 'lose');
			if (info.total) later(() => audio.play('coin'), 1400);
		}, wait);
	};

	/** Shows, sounds and saves the result of an action by either side. */
	const show = (r: ActionResult, side: Side) => {
		const hitSea: Side = side === 'you' ? 'rival' : 'you';
		const sea = r.game.seas[hitSea];
		const mine = side === 'you';
		const parts: string[] = [];
		if (r.shots.length) {
			const id = ++ids.current;
			const cells = new Map(r.shots.map((s, k) => [s.i, r.shots.length > 1 ? k * 70 : 0]));
			setFx((f) => ({ ...f, [hitSea]: { id, cells } }));
			const hits = r.shots.filter((s) => s.hit);
			const sunk = r.shots.filter((s) => s.sunk);
			audio.play(hits.length ? 'hit' : 'splash');
			if (r.shots.length > 1) audio.play('flare');
			if (hits.length) audio.buzz(mine ? 14 : [10, 40, 10]);
			if (sunk.length) {
				const boat = sea.fleet.find((b) => b.id === sunk[sunk.length - 1].sunk)!;
				const sid = ++ids.current;
				later(() => {
					setSinking((s) => ({ ...s, [hitSea]: { id: sid, cells: shipCells(boat) } }));
					audio.play('sink');
					audio.buzz(mine ? [16, 60, 16] : 30);
				}, 380);
				later(() => setSinking((s) => (s[hitSea]?.id === sid ? { ...s, [hitSea]: null } : s)), 2200);
			}
			if (r.shots.length > 1) parts.push(`${mine ? 'Flare!' : 'The rival fired a Flare!'} ${hits.length} hit${hits.length === 1 ? '' : 's'}, ${r.shots.length - hits.length} splash${r.shots.length - hits.length === 1 ? '' : 'es'}.`);
			else {
				const s = r.shots[0];
				if (mine) parts.push(s.hit ? 'Hit! A lantern lights up.' : `Splash. Ripple ${s.ripple}.`);
				else parts.push(s.hit ? `The rival hit your ${shipName(s.ship!)} at ${cellName(s.i)}.` : `The rival missed at ${cellName(s.i)}.`);
			}
			for (const s of sunk) parts.push(mine ? `You sank their ${shipName(s.sunk!)}!` : `They sank your ${shipName(s.sunk!)}.`);
			if (!mine) setRivalMood(hits.length ? 'happy' : 'idle');
			else if (sunk.length) setRivalMood('sad');
		}
		if (r.peek) {
			audio.play('spy');
			parts.push(mine ? `Spyglass: ${r.peek.ship ? 'a boat' : 'just water'} at ${cellName(r.peek.i)}.` : `The rival used a Spyglass on ${cellName(r.peek.i)}.`);
		}
		if (r.row) {
			audio.play('gull');
			parts.push(mine ? `Gull: ${r.row.total} boat cell${r.row.total === 1 ? '' : 's'} in row ${rowName(r.row.row)}.` : `A gull circles your row ${rowName(r.row.row)}.`);
		}
		if (r.found.length) {
			later(() => audio.play('charm'), 700);
			const names = r.found.map((c) => CHARMS.find((x) => x.id === c)!.name).join(' and a ');
			parts.push(mine ? `You found a ${names}.` : `They found a ${names}.`);
		}
		setNote(parts.join(' '));
		gameRef.current = r.game;
		setGame(r.game);
		p.onSave(r.game);
		if (r.game.winner) finishSoon(r.game, p.calm ? 500 : 1500);
	};

	// A game saved after its last shot ends at once.
	useEffect(() => {
		if (game.winner && !end) finishSoon(game, 300);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// The rival's turn: maybe a free charm first, then a shot or a Flare.
	useEffect(() => {
		if (end || game.winner) return;
		if (game.turn !== 'rival') {
			usedFree.current = false;
			return;
		}
		setRivalMood('think');
		const g = game;
		const wait = AIM_MS[g.level] + (usedFree.current ? 300 : 0);
		const id = window.setTimeout(() => {
			if (gameRef.current !== g) return;
			const a = rivalAction(g, 'rival', usedFree.current);
			const r = act(g, 'rival', a) ?? act(g, 'rival', { kind: 'shoot', i: g.seas.you.shots.indexOf(UNKNOWN) });
			if (!r) return;
			usedFree.current = !r.endsTurn;
			show(r, 'rival');
			if (r.game.turn === 'you') later(() => audio.play('yours'), 600);
		}, wait);
		return () => clearTimeout(id);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [game, end]);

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
		show(r, 'you');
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
	const aimCells = armed && hover !== null ? (armed === 'flare' ? flareArea(hover) : armed === 'gull' ? rowCells(rowOf(hover)) : [hover]) : [];
	const count = (side: Side, c: CharmId) => game.charms[side].filter((x) => x === c).length;
	const earnedSoFar = rival.sunk.length * EARN.sink;

	const status = end ? (end.won ? 'You sank the whole fleet!' : 'Your fleet is down.') : armed ? AIM_HINT[armed] : (note ?? (yourTurn ? 'Tap their harbor to shoot.' : 'The rival is aiming…'));
	const turnLine = end ? '' : yourTurn ? 'Your turn' : 'Rival’s turn';

	return (
		<main className={`play${yourTurn ? ' your-turn' : ' their-turn'}`} data-layer={end ? undefined : ''}>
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
								<small>{n ? (c.usesTurn ? 'Uses turn' : 'Free') : 'Sink to find'}</small>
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

			{end && <EndSheet info={end} game={game} onAgain={p.onAgain} onNewGame={p.onNewGame} onMenu={p.onQuit} />}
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

function EndSheet({ info, game, onAgain, onNewGame, onMenu }: { info: FinishInfo; game: GameState; onAgain: () => void; onNewGame: () => void; onMenu: () => void }) {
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
					{info.earned.map((e) => (
						<li key={e.label}>
							<span>{e.label}</span>
							<b>+{e.coins}</b>
						</li>
					))}
					{!info.earned.length && <li className="muted">No Coins this time. Each boat you sink pays.</li>}
				</ul>
				<p className="earn-total">
					<CoinIcon /> +{info.total} <span className="muted">· {info.coins} in all</span>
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
