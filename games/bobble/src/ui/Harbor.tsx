/**
 * A harbor: a 10×10 tray of water with boats, lanterns (hits), ripple rings (misses)
 * and charm notes. Used for placement, for the rival's harbor and for your own.
 */
import type { CSSProperties, PointerEvent as ReactPointerEvent, Ref } from 'react';
import { useLayoutEffect, useRef, useState } from 'react';
import type { Paint } from '../app/shop.ts';
import type { Placed, ShipId } from '../core/rules.ts';
import { CELLS, HIT, MISS, N, cellName, colOf, rowName, rowOf, shipDef } from '../core/rules.ts';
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
	cells: Map<number, number>; // cell -> delay in ms
}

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

	// A hit boat gives a little bob.
	useLayoutEffect(() => {
		if (!p.fresh || p.calm) return;
		for (const [i, delay] of p.fresh.cells) {
			lantern.current[i]?.animate(
				[
					{ transform: 'translateY(-60%) scale(1.4)', opacity: 0 },
					{ transform: 'translateY(6%) scale(0.95)', opacity: 1, offset: 0.7 },
					{ transform: 'translateY(0) scale(1)', opacity: 1 },
				],
				{ duration: 380, delay, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' },
			);
		}
	}, [p.fresh, p.calm]);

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
									<span key={i} role="gridcell" className={cls} aria-label={describe(i)}>
										{inner}
									</span>
								);
							})}
						</div>
					))}
				</div>

				<div className="boats">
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

				{p.rows?.map((r) => (
					<span key={r.row} className="row-badge" style={{ top: `${r.row * 10}%` }} aria-label={`Row ${rowName(r.row)}: ${r.total} boat cells`}>
						{r.total}
					</span>
				))}
			</div>
		</div>
	);
}
