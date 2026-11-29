/**
 * A toy boat seen from above, drawn in SVG. One cell is 100 units. The boat is drawn
 * lying across (bow to the right) and turned for up-and-down boats.
 * The colors come from the paint set, through CSS variables, so Harbor follows the theme.
 */
import type { CSSProperties } from 'react';
import type { Dir, ShipId } from '../core/rules.ts';
import { FLEET, shipDef } from '../core/rules.ts';
import type { Paint } from '../app/shop.ts';

/** The hull outline: a round stern on the left and a soft point at the bow. */
function hullPath(w: number, inset: number) {
	const t = 11 + inset;
	const b = 89 - inset;
	const s = 8 + inset;
	const bow = w - 6 - inset * 1.4;
	const r = 22 - inset * 0.4;
	return `M ${s + r} ${t} H ${w - 62} C ${w - 30} ${t}, ${bow - 2} ${34 + inset * 0.3}, ${bow} 50 C ${bow - 2} ${66 - inset * 0.3}, ${w - 30} ${b}, ${w - 62} ${b} H ${s + r} Q ${s} ${b} ${s} ${b - r} V ${t + r} Q ${s} ${t} ${s + r} ${t} Z`;
}

/** The things on deck, different for each boat. */
function Deck({ id }: { id: ShipId }) {
	switch (id) {
		case 'dinghy':
			return (
				<>
					<line x1="96" y1="30" x2="128" y2="4" className="oar" />
					<line x1="96" y1="70" x2="128" y2="96" className="oar" />
					<rect x="52" y="30" width="16" height="40" rx="5" className="seat" />
					<rect x="112" y="30" width="16" height="40" rx="5" className="seat" />
				</>
			);
		case 'sailboat':
			return (
				<>
					<path d="M 172 46 Q 120 22 62 34 Q 74 50 62 66 Q 120 78 172 54 Z" className="sail" />
					<path d="M 172 50 L 62 50" className="boom" />
					<circle cx="176" cy="50" r="9" className="mast" />
					<path d="M 180 46 L 206 40 L 196 50 L 206 60 L 180 54 Z" className="flag" />
				</>
			);
		case 'tug':
			return (
				<>
					<rect x="56" y="31" width="110" height="38" rx="11" className="cabin" />
					<rect x="68" y="39" width="86" height="22" rx="7" className="roof" />
					<circle cx="200" cy="50" r="13" className="funnel" />
					<circle cx="200" cy="50" r="6" className="funnel-top" />
					<circle cx="252" cy="27" r="7" className="tire" />
					<circle cx="252" cy="73" r="7" className="tire" />
				</>
			);
		case 'trawler':
			return (
				<>
					<rect x="44" y="31" width="110" height="38" rx="11" className="cabin" />
					<rect x="56" y="39" width="86" height="22" rx="7" className="roof" />
					<path d="M 200 50 L 316 32 M 200 50 L 316 68" className="rig" />
					<rect x="270" y="36" width="44" height="28" rx="6" className="crate" />
					<path d="M 276 43 H 308 M 276 50 H 308 M 276 57 H 308" className="net" />
					<circle cx="200" cy="50" r="10" className="mast" />
				</>
			);
		case 'ferry':
			return (
				<>
					<rect x="44" y="28" width="150" height="44" rx="13" className="cabin" />
					<rect x="262" y="28" width="118" height="44" rx="13" className="cabin" />
					{[78, 118, 158, 296, 340].map((x) => (
						<circle key={x} cx={x} cy="50" r="7" className="window" />
					))}
					<circle cx="228" cy="50" r="16" className="funnel" />
					<circle cx="228" cy="50" r="7" className="funnel-top" />
					<circle cx="424" cy="50" r="11" className="ring" />
				</>
			);
	}
	return null;
}

export type BoatState = 'afloat' | 'sunk' | 'ghost' | 'lifted' | 'bad';

interface BoatProps {
	id: ShipId;
	dir: Dir;
	paint: Paint;
	state?: BoatState;
	className?: string;
	style?: CSSProperties;
}

export function Boat({ id, dir, paint, state = 'afloat', className = '', style }: BoatProps) {
	const len = shipDef(id).len;
	const w = len * 100;
	const idx = FLEET.findIndex((s) => s.id === id);
	const vars = {
		'--hull': paint.hull[idx] ?? paint.hull[0],
		'--trim': paint.trim,
		'--deck': paint.deck,
		'--cabin': paint.cabin,
		...style,
	} as CSSProperties;
	const turn = dir === 'v' ? 'translate(100 0) rotate(90)' : undefined;
	return (
		<svg
			viewBox={dir === 'h' ? `0 0 ${w} 100` : `0 0 100 ${w}`}
			className={`boat boat-${id} ${state} ${className}`}
			style={vars}
			aria-hidden="true"
		>
			<g transform={`translate(${dir === 'h' ? 0 : -5} ${dir === 'h' ? 6 : 0})`}>
				<g transform={turn}>
					<path d={hullPath(w, 0)} className="hull-shadow" />
				</g>
			</g>
			<g className="bob">
				<g transform={turn}>
					<path d={hullPath(w, 0)} className="hull" />
					<path d={hullPath(w, 11)} className="deck" />
					<path d={hullPath(w, 11)} className="trim" />
					<path d={`M 30 17 H ${w - 66}`} className="shine" />
					<Deck id={id} />
				</g>
			</g>
		</svg>
	);
}
