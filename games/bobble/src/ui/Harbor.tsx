/**
 * A harbor: a 10×10 tray of water with boats, lanterns (hits), ripple rings (misses)
 * and charm notes. Used for placement, for the rival's harbor and for your own.
 */
import type { CSSProperties, PointerEvent as ReactPointerEvent, Ref } from 'react';
import { useLayoutEffect, useRef, useState } from 'react';
import type { Paint } from '../app/shop.ts';
import type { Placed, ShipId } from '../core/rules.ts';
import { CELLS, HIT, MISS, N, around, cellName, colOf, rowCells, rowName, rowOf, shipDef } from '../core/rules.ts';
import type { BoatState } from './Boat.tsx';
import { Boat } from './Boat.tsx';
import { Icon } from './bits.tsx';

export interface HarborBoat {
	p: Placed;
	state: BoatState;
}

/** A shot that just landed, for its animation. */
export interface Fresh {
	id: number;
	/** Each cell shot, and when its lantern lands (ms from now). */
	cells: Map<number, number>;
	/** How long a cast lantern flies before it lands, in ms. 0 for no cast. */
	cast: number;
	/** Where the cast comes from: your side (below) or the rival's (above). */
	from: 'below' | 'above';
	/** A Flare's area, lit for a moment before its lanterns land. */
	area?: Box;
}

/** A box of cells, for the rival's aim circle and a Flare's glow. */
export interface Box {
	r: number;
	c: number;
	w: number;
	h: number;
}

const boxStyle = (b: Box): CSSProperties => ({ left: `${b.c * 10}%`, top: `${b.r * 10}%`, width: `${b.w * 10}%`, height: `${b.h * 10}%` });

interface HarborProps {
	size: 'big' | 'small' | 'place';
	label: string;
	boats: HarborBoat[];
	/** UNKNOWN, MISS or HIT per cell. Missing for placement. */
	shots?: number[];
	ripples?: number[];
	/** Cells shaded as proven empty (a ripple of 0). */
	clear?: Set<number>;
	peeks?: { i: number; ship: boolean }[];
	rows?: { row: number; total: number }[];
	/** Cells to light up: a Flare area, a Gull row or a placement preview. */
	aim?: { cells: number[]; tone: 'aim' | 'ok' | 'bad' };
	fresh?: Fresh | null;
	/** Bubbles over a boat that just sank. */
	sinking?: { id: number; cells: number[] } | null;
	paint: Paint;
	/** Taps on cells. Leave out for a harbor you can't tap. */
	onCell?: (i: number) => void;
	onHover?: (i: number | null) => void;
	onBoatDown?: (e: ReactPointerEvent<HTMLElement>, p: Placed) => void;
	locked?: boolean;
	shake?: { at: number; id: number } | null;
	gridRef?: Ref<HTMLDivElement>;
	calm: boolean;
	hidden?: ShipId | null;
	/** Placement: a round turn button on each boat (a tap on the boat turns it). */
	turnBadges?: boolean;
	/** The rival's aim circle, gliding to its target before a shot. */
	reticle?: { box: Box; id: number } | null;
	/** A Spyglass lens: a plus of light over the cells it sees. */
	spy?: { i: number; id: number } | null;
	/** A Gull's shadow gliding across a row. */
	gull?: { row: number; id: number } | null;
	/** Placement: a ring spreads under a boat that was just put down. */
	landed?: { ship: ShipId; id: number } | null;
}

const at = (i: number) => ({ left: `${colOf(i) * 10}%`, top: `${rowOf(i) * 10}%` });

function boatBox(p: Placed): CSSProperties {
	const len = shipDef(p.id).len;
	return { ...at(p.at), width: `${(p.dir === 'h' ? len : 1) * 10}%`, height: `${(p.dir === 'v' ? len : 1) * 10}%` };
}

export function Harbor(p: HarborProps) {
	const buttons = useRef<(HTMLButtonElement | null)[]>([]);
	const [focus, setFocus] = useState(44);
	const tappable = !!p.onCell;
	const aimSet = new Set(p.aim?.cells ?? []);
	const peekAt = new Map((p.peeks ?? []).map((x) => [x.i, x.ship]));
	const lantern = useRef<(HTMLSpanElement | null)[]>([]);
	const cellEls = useRef<(HTMLElement | null)[]>([]);
	const casts = useRef(new Map<number, HTMLSpanElement>());
	const reticleEl = useRef<HTMLSpanElement>(null);
	const lastBox = useRef<Box | null>(null);

	// A shot: each lantern flies in an arc from the shooter's side, then lands. A hit's
	// lantern drops in and glows. A miss sends a soft pulse through the 8 cells its
	// ripple counts.
	useLayoutEffect(() => {
		const f = p.fresh;
		if (!f || p.calm) return;
		for (const [i, land] of f.cells) {
			const r = rowOf(i);
			const c = colOf(i);
			const fly = casts.current.get(i);
			if (fly && f.cast) {
				const dx = (4.5 - c) * 100;
				const dy = ((f.from === 'below' ? 10.6 : -1.6) - r) * 100;
				const lift = 140 + Math.abs(dy) * 0.18;
				fly.animate(
					[
						{ transform: `translate(${dx}%, ${dy}%) scale(0.5)`, opacity: 0 },
						{ opacity: 1, offset: 0.12 },
						{ transform: `translate(${dx * 0.45}%, ${dy * 0.45 - lift}%) scale(1.2)`, offset: 0.55 },
						{ transform: 'translate(0, 0) scale(0.95)', opacity: 1, offset: 0.93 },
						{ transform: 'translate(0, 0) scale(0.6)', opacity: 0 },
					],
					{ duration: f.cast, delay: land - f.cast, easing: 'cubic-bezier(.35,.1,.45,1)', fill: 'both' },
				);
			}
			lantern.current[i]?.animate(
				[
					{ transform: 'translateY(-40%) scale(1.4)', opacity: 0 },
					{ transform: 'translateY(6%) scale(0.95)', opacity: 1, offset: 0.7 },
					{ transform: 'translateY(0) scale(1)', opacity: 1 },
				],
				{ duration: 380, delay: land, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' },
			);
			if (p.shots?.[i] === MISS)
				for (const j of around(i))
					cellEls.current[j]?.querySelector('.well')?.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.5)', offset: 0.3 }, { filter: 'brightness(1)' }], {
						duration: 900,
						delay: land + 90,
						easing: 'ease-out',
					});
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [p.fresh, p.calm]);

	// The rival's aim circle glides from where it last was to its new target.
	useLayoutEffect(() => {
		const el = reticleEl.current;
		const box = p.reticle?.box;
		if (!el || !box) return;
		const from = lastBox.current ?? { r: 4.5, c: 4.5, w: 1, h: 1 };
		lastBox.current = box;
		if (p.calm) return;
		const s = (b: Box) => ({ left: `${b.c * 10}%`, top: `${b.r * 10}%`, width: `${b.w * 10}%`, height: `${b.h * 10}%` });
		el.animate([{ ...s(from), opacity: 0.4 }, { ...s(box), opacity: 1 }], { duration: 650, easing: 'cubic-bezier(.45,0,.25,1)' });
		el.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.86)' }, { transform: 'scale(1)' }], { duration: 300, delay: 650, easing: 'ease-out' });
	}, [p.reticle, p.calm]);

	// Gull rows: how many boat cells are still unfound in each counted row.
	const gullRows = (p.rows ?? []).map((r) => ({ ...r, left: Math.max(0, r.total - rowCells(r.row).filter((i) => p.shots?.[i] === HIT).length) }));

	// When a boat surfaces after it sinks, it waits for the last lantern to land.
	const sinkDelay = p.fresh && !p.calm ? Math.max(...p.fresh.cells.values()) + 250 : 0;

	const onKey = (e: React.KeyboardEvent, i: number) => {
		const go: Record<string, number> = { ArrowUp: -N, ArrowDown: N, ArrowLeft: -1, ArrowRight: 1 };
		const d = go[e.key];
		if (d === undefined) return;
		e.preventDefault();
		e.stopPropagation();
		let j = i + d;
		if (j < 0 || j >= CELLS || (Math.abs(d) === 1 && rowOf(j) !== rowOf(i))) j = i;
		setFocus(j);
		buttons.current[j]?.focus();
	};

	const describe = (i: number) => {
		const shot = p.shots?.[i] ?? 0;
		const parts = [cellName(i)];
		if (shot === HIT) parts.push('hit');
		else if (shot === MISS) parts.push(`miss, ripple ${p.ripples?.[i] ?? 0}`);
		else if (peekAt.has(i)) parts.push(peekAt.get(i) ? 'Spyglass saw a boat' : 'Spyglass saw water');
		else if (p.clear?.has(i)) parts.push('clear water');
		else parts.push('water');
		return parts.join(', ');
	};

	return (
		<div className={`harbor ${p.size}${p.locked ? ' locked' : ''}${tappable ? ' tappable' : ''}`}>
			<div className="harbor-in" ref={p.gridRef}>
				<div className="cells" role="grid" aria-label={p.label}>
					{Array.from({ length: N }, (_, r) => (
						<div className="cell-row" role="row" key={r}>
							{Array.from({ length: N }, (_, c) => {
								const i = r * N + c;
								const shot = p.shots?.[i] ?? 0;
								const peek = peekAt.get(i);
								const cls = [
									'cell',
									shot === MISS ? 'miss' : '',
									shot === HIT ? 'hit' : '',
									!shot && p.clear?.has(i) ? 'clear' : '',
									aimSet.has(i) ? `aim-${p.aim!.tone}` : '',
									p.shake?.at === i ? 'shake' : '',
								]
									.filter(Boolean)
									.join(' ');
								const ripple = shot === MISS ? (p.ripples?.[i] ?? 0) : -1;
								const delay = p.fresh?.cells.get(i);
								const inner = (
									<>
										<span className="well" />
										{ripple >= 0 && (
											<span className={`ripple-mark r${Math.min(ripple, 4)}`} style={{ ['--d' as string]: `${delay ?? 0}ms` }} key={delay !== undefined ? `f${p.fresh!.id}` : 'r'}>
												<span className="ring" />
												{delay !== undefined && !p.calm && <span className="ring wave" />}
												<b>{ripple}</b>
											</span>
										)}
										{!shot && peek !== undefined && <span className={`peek ${peek ? 'ship' : 'water'}`} />}
									</>
								);
								return tappable ? (
									<button
										key={i}
										ref={(el) => {
											buttons.current[i] = el;
											cellEls.current[i] = el;
										}}
										type="button"
										role="gridcell"
										className={cls}
										tabIndex={i === focus ? 0 : -1}
										aria-label={describe(i)}
										onFocus={() => setFocus(i)}
										onKeyDown={(e) => onKey(e, i)}
										onClick={() => p.onCell!(i)}
										onPointerEnter={(e) => e.pointerType === 'mouse' && p.onHover?.(i)}
										onPointerLeave={(e) => e.pointerType === 'mouse' && p.onHover?.(null)}
									>
										{inner}
									</button>
								) : (
									<span
										key={i}
										ref={(el) => {
											cellEls.current[i] = el;
										}}
										role="gridcell"
										className={cls}
										aria-label={describe(i)}
									>
										{inner}
									</span>
								);
							})}
						</div>
					))}
				</div>

				{p.fresh?.area && !p.calm && <span className="flare-glow" key={`fg${p.fresh.id}`} style={boxStyle(p.fresh.area)} />}

				{gullRows.map((r) => (
					<span key={r.row} className={`gull-row${r.left ? '' : ' done'}`} style={{ top: `${r.row * 10}%` }} aria-hidden="true" />
				))}

				<div className="boats" style={{ ['--sd' as string]: `${sinkDelay}ms` }}>
					{p.boats.map(({ p: b, state }) =>
						b.id === p.hidden ? null : (
							<div
								key={b.id}
								className={`boat-slot ${state}${p.onBoatDown ? ' grabbable' : ''}`}
								data-boat={b.id}
								style={boatBox(b)}
								onPointerDown={p.onBoatDown ? (e) => p.onBoatDown!(e, b) : undefined}
							>
								<Boat id={b.id} dir={b.dir} paint={p.paint} state={state} />
								{p.landed?.ship === b.id && !p.calm && <span className="land-ring" key={p.landed.id} />}
								{p.turnBadges && (
									<span className="turn-badge" aria-hidden="true">
										<Icon name="turn" size={14} />
									</span>
								)}
							</div>
						),
					)}
				</div>

				<div className="lanterns" aria-hidden="true">
					{p.shots?.map((s, i) =>
						s === HIT ? (
							<span key={i} className="lantern-slot" style={at(i)}>
								<span
									className="lantern"
									ref={(el) => {
										lantern.current[i] = el;
									}}
								>
									<span className="glow" />
									<span className="flame" />
								</span>
							</span>
						) : null,
					)}
					{p.sinking &&
						!p.calm &&
						p.sinking.cells.map((i, k) => (
							<span key={`${p.sinking!.id}-${i}`} className="bubbles" style={{ ...at(i), ['--d' as string]: `${k * 90}ms` }}>
								<i />
								<i />
								<i />
							</span>
						))}
				</div>

				{p.fresh && p.fresh.cast > 0 && !p.calm && (
					<div className="casts" aria-hidden="true">
						{[...p.fresh.cells.keys()].map((i) => (
							<span
								key={`${p.fresh!.id}-${i}`}
								className="cast"
								style={at(i)}
								ref={(el) => {
									if (el) casts.current.set(i, el);
									else casts.current.delete(i);
								}}
							>
								<span className="lantern">
									<span className="glow" />
									<span className="flame" />
								</span>
							</span>
						))}
					</div>
				)}

				{p.spy && !p.calm && (
					<span className="spy-plus" key={p.spy.id} aria-hidden="true">
						<span style={boxStyle({ r: rowOf(p.spy.i), c: Math.max(0, colOf(p.spy.i) - 1), w: Math.min(N - 1, colOf(p.spy.i) + 1) - Math.max(0, colOf(p.spy.i) - 1) + 1, h: 1 })} />
						<span style={boxStyle({ r: Math.max(0, rowOf(p.spy.i) - 1), c: colOf(p.spy.i), w: 1, h: Math.min(N - 1, rowOf(p.spy.i) + 1) - Math.max(0, rowOf(p.spy.i) - 1) + 1 })} />
					</span>
				)}

				{p.reticle && <span className="reticle" ref={reticleEl} style={boxStyle(p.reticle.box)} aria-hidden="true" />}

				{p.gull && !p.calm && (
					<span className="gull-fly" key={p.gull.id} style={{ top: `${p.gull.row * 10}%` }} aria-hidden="true">
						<svg viewBox="0 0 60 24">
							<path d="M 2 14 C 12 4 22 4 30 14 C 38 4 48 4 58 14 C 48 10 40 12 30 19 C 20 12 12 10 2 14 Z" />
						</svg>
					</span>
				)}

				{gullRows.map((r) => (
					<span
						key={r.row}
						className={`gull-perch${r.left ? '' : ' done'}`}
						style={{ top: `${r.row * 10}%` }}
						role="note"
						aria-label={r.left ? `Row ${rowName(r.row)}: ${r.left} of ${r.total} boat cells still to find` : `Row ${rowName(r.row)}: every boat cell found`}
					>
						<svg className="perched" viewBox="0 0 40 24" aria-hidden="true">
							<path d="M 6 14 C 10 8 16 7 21 10 L 30 6 L 27 11 C 31 12 34 15 35 19 C 28 18 22 19 14 19 C 10 19 7 17 6 14 Z" className="gull-body" />
							<path d="M 15 12 C 19 9 25 9 29 13 C 24 13 19 14 15 12 Z" className="gull-wing" />
							<circle cx="12" cy="12.5" r="1.3" className="gull-eye" />
							<path d="M 6 14 L 2 15 L 6 15.6 Z" className="gull-beak" />
						</svg>
						<span className="gull-chip" key={r.left}>
							{r.left ? r.left : <Icon name="check" size={12} />}
						</span>
					</span>
				))}
			</div>
		</div>
	);
}
