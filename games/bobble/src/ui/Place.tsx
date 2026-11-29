/**
 * Placing the fleet. Drag a boat from the tray onto the harbor, or drag it to a new spot.
 * Tap a boat on the harbor to turn it; tap one in the tray to drop it in a free spot.
 * The dragged boat floats above a finger, so the finger does not hide it.
 */
import type { PointerEvent as ReactPointerEvent } from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { audio } from '../app/audio.ts';
import type { Paint } from '../app/shop.ts';
import type { Level } from '../core/game.ts';
import type { Dir, Placed, ShipId } from '../core/rules.ts';
import { FLEET, N, canPlace, cellsOf, isComplete, randomFleet, randomSpot, shipDef } from '../core/rules.ts';
import { LEVEL_NAME } from '../app/save.ts';
import { Boat } from './Boat.tsx';
import { Harbor } from './Harbor.tsx';
import { CoinChip, Icon, RivalFace } from './bits.tsx';

interface Drag {
	id: ShipId;
	dir: Dir;
	/** Which part of the boat is held, 0 at the stern. */
	grab: number;
	from: Placed | null;
	x: number;
	y: number;
	sx: number;
	sy: number;
	moved: boolean;
	/** How far above the pointer the boat floats (touch only). */
	lift: number;
}

interface Target {
	at: number;
	cells: number[];
	ok: boolean;
}

interface PlaceProps {
	level: Level;
	paint: Paint;
	coins: number;
	calm: boolean;
	onReady: (fleet: Placed[]) => void;
	onBack: () => void;
}

export function Place(p: PlaceProps) {
	const [fleet, setFleet] = useState<Placed[]>([]);
	const fleetRef = useRef(fleet);
	fleetRef.current = fleet;
	const [drag, setDrag] = useState<Drag | null>(null);
	const dragRef = useRef<Drag | null>(null);
	const gridRef = useRef<HTMLDivElement>(null);
	const [cell, setCell] = useState(32);
	const [shake, setShake] = useState<ShipId | null>(null);
	const [landed, setLanded] = useState<{ ship: ShipId; id: number } | null>(null);

	// The tray boats and the ghost use the harbor's cell size.
	useLayoutEffect(() => {
		const el = gridRef.current;
		if (!el) return;
		const ro = new ResizeObserver(() => setCell(el.getBoundingClientRect().width / N));
		ro.observe(el);
		return () => ro.disconnect();
	}, []);

	const rootRef = useRef<HTMLElement>(null);
	/** Where each boat was before a Shuffle or Clear, so it can fly to its new spot. */
	const flip = useRef<Map<ShipId, { rect: DOMRect; dir: Dir }> | null>(null);
	const boatEl = (id: ShipId) => rootRef.current?.querySelector<HTMLElement>(`[data-boat="${id}"]`) ?? null;
	const dirIn = (list: Placed[], id: ShipId): Dir => list.find((b) => b.id === id)?.dir ?? 'h';

	const commit = (next: Placed[], animate = false) => {
		if (animate && !p.calm) {
			const from = new Map<ShipId, { rect: DOMRect; dir: Dir }>();
			for (const s of FLEET) {
				const el = boatEl(s.id);
				if (el) from.set(s.id, { rect: el.getBoundingClientRect(), dir: dirIn(fleetRef.current, s.id) });
			}
			flip.current = from;
		}
		fleetRef.current = next;
		setFleet(next);
	};

	// A boat put down by hand settles from its lifted size, as a ring spreads under it.
	useLayoutEffect(() => {
		if (!landed || p.calm) return;
		boatEl(landed.ship)?.animate([{ transform: 'scale(1.06) translateY(-4%)' }, { transform: 'scale(0.98)', offset: 0.6 }, { transform: 'none' }], {
			duration: 320,
			easing: 'ease-out',
		});
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [landed]);

	// Each moved boat starts where it was (turned and sized to match), then glides
	// to its new spot. They land one after another, each with a soft bump.
	useLayoutEffect(() => {
		const from = flip.current;
		if (!from) return;
		flip.current = null;
		let k = 0;
		for (const s of FLEET) {
			const was = from.get(s.id);
			const el = boatEl(s.id);
			if (!was || !el) continue;
			const to = el.getBoundingClientRect();
			const dir = dirIn(fleet, s.id);
			const dx = was.rect.left + was.rect.width / 2 - (to.left + to.width / 2);
			const dy = was.rect.top + was.rect.height / 2 - (to.top + to.height / 2);
			const scale = Math.max(was.rect.width, was.rect.height) / Math.max(to.width, to.height);
			const turn = was.dir === dir ? 0 : dir === 'v' ? -90 : 90;
			if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && !turn && Math.abs(scale - 1) < 0.02) continue;
			const delay = k++ * 70;
			el.animate([{ transform: `translate(${dx}px, ${dy}px) rotate(${turn}deg) scale(${scale})` }, { transform: 'none' }], {
				duration: 560,
				delay,
				easing: 'cubic-bezier(.3,1.25,.5,1)',
				fill: 'backwards',
			});
			audio.play('place', { delay: (delay + 470) / 1000, gain: 0.5 });
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [fleet]);

	const targetOf = (d: Drag): Target | null => {
		const el = gridRef.current;
		if (!el || !d.moved) return null;
		const box = el.getBoundingClientRect();
		const size = box.width / N;
		const ax = d.x;
		const ay = d.y - d.lift;
		const col = Math.floor((ax - box.left) / size);
		const row = Math.floor((ay - box.top) / size);
		if (col < -1 || row < -1 || col > N || row > N) return null;
		const len = shipDef(d.id).len;
		const r0 = d.dir === 'v' ? row - d.grab : row;
		const c0 = d.dir === 'h' ? col - d.grab : col;
		const cells: number[] = [];
		for (let k = 0; k < len; k++) {
			const r = d.dir === 'v' ? r0 + k : r0;
			const c = d.dir === 'h' ? c0 + k : c0;
			if (r >= 0 && r < N && c >= 0 && c < N) cells.push(r * N + c);
		}
		const inside = r0 >= 0 && c0 >= 0 && r0 < N && c0 < N;
		const at = inside ? r0 * N + c0 : -1;
		const ok = inside && cells.length === len && canPlace(fleetRef.current, { id: d.id, at, dir: d.dir });
		return { at, cells, ok };
	};

	const wobble = (id: ShipId) => {
		audio.play('blocked');
		setShake(id);
		window.setTimeout(() => setShake(null), 420);
	};

	/** Turns a placed boat, sliding it back a little if it would run off the harbor. */
	const rotate = (b: Placed) => {
		const dir: Dir = b.dir === 'h' ? 'v' : 'h';
		const len = shipDef(b.id).len;
		const step = dir === 'h' ? 1 : N;
		for (let k = 0; k < len; k++) {
			const at = b.at - k * step;
			if (at < 0 || !cellsOf(len, at, dir)) continue;
			if (dir === 'h' && Math.floor(at / N) !== Math.floor(b.at / N)) continue;
			const next = { ...b, at, dir };
			if (canPlace(fleetRef.current, next)) {
				commit(fleetRef.current.map((o) => (o.id === b.id ? next : o)));
				audio.play('turn');
				return;
			}
		}
		wobble(b.id);
	};

	const finish = (d: Drag) => {
		if (!d.moved) {
			if (d.from) rotate(d.from);
			else {
				const spot = randomSpot(fleetRef.current, d.id);
				if (spot) {
					commit([...fleetRef.current, spot], true);
				} else wobble(d.id);
			}
			return;
		}
		const t = targetOf(d);
		if (t?.ok) {
			commit([...fleetRef.current.filter((o) => o.id !== d.id), { id: d.id, at: t.at, dir: d.dir }]);
			setLanded({ ship: d.id, id: Date.now() });
			audio.play('place');
			audio.buzz(8);
		} else if (t) audio.play('blocked');
	};

	const begin = (e: ReactPointerEvent<HTMLElement>, id: ShipId, from: Placed | null) => {
		if (e.button !== 0) return;
		e.preventDefault();
		const rect = e.currentTarget.getBoundingClientRect();
		const dir = from?.dir ?? 'h';
		const len = shipDef(id).len;
		const along = dir === 'h' ? (e.clientX - rect.left) / rect.width : (e.clientY - rect.top) / rect.height;
		const grab = Math.max(0, Math.min(len - 1, Math.floor(along * len)));
		const d: Drag = { id, dir, grab, from, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, lift: e.pointerType === 'touch' ? cell * 1.3 : 0 };
		dragRef.current = d;
		setDrag(d);
	};

	const dragging = drag !== null;
	useEffect(() => {
		if (!dragging) return;
		const move = (e: PointerEvent) => {
			const d = dragRef.current;
			if (!d) return;
			const moved = d.moved || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 7;
			if (moved && !d.moved) audio.play('lift');
			const next = { ...d, x: e.clientX, y: e.clientY, moved };
			dragRef.current = next;
			setDrag(next);
		};
		const up = () => {
			const d = dragRef.current;
			dragRef.current = null;
			setDrag(null);
			if (d) finish(d);
		};
		const cancel = () => {
			dragRef.current = null;
			setDrag(null);
		};
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', up);
		window.addEventListener('pointercancel', cancel);
		return () => {
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', up);
			window.removeEventListener('pointercancel', cancel);
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [dragging]);

	const target = drag ? targetOf(drag) : null;
	const lifted = drag?.moved ? drag.id : null;
	const placedIds = new Set(fleet.map((b) => b.id));
	const ready = isComplete(fleet);

	// The ghost snaps to the spot it would take, or else follows the pointer.
	let ghost = null;
	if (drag?.moved) {
		const len = shipDef(drag.id).len;
		const w = drag.dir === 'h' ? len * cell : cell;
		const h = drag.dir === 'v' ? len * cell : cell;
		let left = drag.x - (drag.dir === 'h' ? (drag.grab + 0.5) * cell : cell / 2);
		let top = drag.y - drag.lift - (drag.dir === 'v' ? (drag.grab + 0.5) * cell : cell / 2);
		const box = gridRef.current?.getBoundingClientRect();
		if (target?.ok && box) {
			left = box.left + (target.at % N) * cell;
			top = box.top + Math.floor(target.at / N) * cell;
		}
		// On <body>: the screen's fade-in animation makes its own box for fixed parts, which shifts them.
		ghost = createPortal(
			<div className={`ghost-boat${target?.ok ? ' snap' : ''}`} style={{ left, top, width: w, height: h }}>
				<Boat id={drag.id} dir={drag.dir} paint={p.paint} state={target && !target.ok ? 'bad' : 'lifted'} />
			</div>,
			document.body,
		);
	}

	return (
		<main ref={rootRef} className={`place${dragging ? ' is-dragging' : ''}`} data-layer="" style={{ ['--cell' as string]: `${cell}px` }}>
			<header className="bar">
				<button type="button" className="icon-btn" onClick={p.onBack} aria-label="Back">
					<Icon name="back" />
				</button>
				<div className="bar-title">
					<b>Place your fleet</b>
					<span>Vs {LEVEL_NAME[p.level]}</span>
				</div>
				<CoinChip coins={p.coins} />
			</header>
			<p className="lead center">
				Drag boats onto the water. Tap a boat or its <Icon name="turn" size={15} /> to turn it. <span className="muted">Boats may touch.</span>
			</p>

			<div className="place-board">
				<Harbor
					size="place"
					label="Your harbor"
					boats={fleet.map((b) => ({ p: b, state: shake === b.id ? 'bad' : 'afloat' }))}
					hidden={lifted}
					aim={target ? { cells: target.cells, tone: target.ok ? 'ok' : 'bad' } : undefined}
					paint={p.paint}
					gridRef={gridRef}
					calm={p.calm}
					onBoatDown={(e, b) => begin(e, b.id, b)}
					turnBadges
					landed={landed}
				/>
			</div>

			<ul className="tray" aria-label="Boats to place">
				{FLEET.map((s) => {
					const placed = placedIds.has(s.id) && lifted !== s.id;
					return (
						<li key={s.id} className={`tray-slot${placed ? ' empty' : ''}${shake === s.id ? ' shake' : ''}`} style={{ ['--len' as string]: s.len }}>
							{placed || lifted === s.id ? (
								<span className="tray-name">{s.name}</span>
							) : (
								<button type="button" className="tray-boat" data-boat={s.id} aria-label={`${s.name}, ${s.len} cells. Tap to place it.`} onPointerDown={(e) => begin(e, s.id, null)} onKeyDown={(e) => {
									if (e.key !== 'Enter' && e.key !== ' ') return;
									e.preventDefault();
									finish({ id: s.id, dir: 'h', grab: 0, from: null, x: 0, y: 0, sx: 0, sy: 0, moved: false, lift: 0 });
								}}>
									<Boat id={s.id} dir="h" paint={p.paint} />
								</button>
							)}
						</li>
					);
				})}
			</ul>

			<div className="row place-tools">
				<button
					type="button"
					className="btn"
					onClick={() => {
						commit(randomFleet(), true);
						audio.play('turn');
					}}
				>
					<Icon name="shuffle" size={18} /> Shuffle
				</button>
				<button
					type="button"
					className="btn"
					disabled={!fleet.length}
					onClick={() => {
						commit([], true);
						audio.play('ui');
					}}
				>
					<Icon name="clear" size={18} /> Clear
				</button>
			</div>

			<button type="button" className="btn primary wide start-btn" disabled={!ready} onClick={() => p.onReady(fleet)}>
				<RivalFace level={p.level} size={30} /> {ready ? 'Set sail' : `${FLEET.length - fleet.length} more to place`}
			</button>
			{ghost}
		</main>
	);
}
