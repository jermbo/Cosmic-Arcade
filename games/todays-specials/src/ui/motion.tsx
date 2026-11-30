/** The big moments: the diner lands, time is up and the cloche lifts. Their motion is in motion.css. */
import type { CSSProperties, ReactNode } from 'react';
import { WORLDS } from '../data/worlds.ts';
import { Diner } from './bits.tsx';

/** The diner drops into the world of its location card, and a pencil sketches the place. */
export function Landing({ rank, sign, caption }: { rank: number; sign: string; caption: string }) {
	return (
		<figure className="landing">
			<div className="world">
				<svg viewBox="0 0 400 300" aria-hidden="true">
					{WORLDS[rank].map((d, i) => (
						<path key={d} d={d} pathLength="1" style={{ '--i': i } as CSSProperties} />
					))}
				</svg>
				<div className="ship">
					<Diner sign={sign} />
				</div>
				<span className="puff left" aria-hidden="true" />
				<span className="puff right" aria-hidden="true" />
			</div>
			<figcaption>{caption}</figcaption>
		</figure>
	);
}

/** Tape slaps over the top corners and a note swings in. */
export function TapedDown({ note }: { note: string }) {
	return (
		<div className="taped" aria-hidden="true">
			<span className="strip one" />
			<span className="strip two" />
			<p className="slip">{note}</p>
		</div>
	);
}

/** A cloche rattles, flies off and leaves the dish in a puff of steam. */
export function Unveil({ children }: { children: ReactNode }) {
	return (
		<div className="unveil">
			<div className="served">{children}</div>
			<div className="unveil-over" aria-hidden="true">
				<span className="glow" />
				<svg className="steam" viewBox="0 0 200 120">
					<path d="M62 112q-22-24 0-48t0-48" />
					<path d="M102 116q24-26 0-52t4-54" />
					<path d="M142 112q-20-22 0-44t-2-42" />
				</svg>
				<span className="sparkles">
					<i />
					<i />
					<i />
					<i />
				</span>
				<svg className="lid" viewBox="0 0 220 150">
					<circle cx="110" cy="22" r="14" />
					<path d="M14 132C16 70 58 36 110 36s94 34 96 96Z" />
					<path className="shine" d="M40 108c6-30 26-48 52-54" />
					<path d="M6 132h208v10H6Z" />
				</svg>
			</div>
		</div>
	);
}
