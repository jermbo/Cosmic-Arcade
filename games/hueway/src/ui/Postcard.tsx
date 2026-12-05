/**
 * Postcards from the road trip: a little painted scene, a stamp, and the name.
 * The red road runs through every scene. Scene colors are fixed (like a
 * printed card), so a postcard looks the same in every theme.
 * Add a scene: add a case to SCENES (and to Scene in core/places.ts).
 */
import type { CSSProperties, ReactNode } from 'react';
import { useId } from 'react';
import type { Place, Scene, SkyTime } from '../core/places.ts';

/** The art box: 148 by 74. */
const W = 148;
const H = 74;

const ROAD = 'M 52 74 C 58 64 76 62 74 54 C 72 48 82 46 86 44';

function Road({ d = ROAD }: { d?: string }) {
	return (
		<g fill="none" strokeLinecap="round">
			<path d={d} stroke="#b8433b" strokeWidth={7.4} transform="translate(0 0.8)" />
			<path d={d} stroke="#e4574c" strokeWidth={6.4} />
			<path d={d} stroke="#fff6e8" strokeWidth={0.8} strokeDasharray="2.4 2.6" opacity={0.85} />
		</g>
	);
}

/** Sky colors for the times of day. A scene without one keeps its own sky. */
const SKIES: Record<SkyTime, [string, string]> = {
	dawn: ['#f4b6b8', '#fde6c8'],
	dusk: ['#8a78c4', '#f7b48c'],
	night: ['#262b63', '#5b5aa3'],
};

/** Per card: the sky to use, and the accent color. */
interface Look {
	sky?: [string, string];
	accent?: string;
}

function Sky({ id, top, bottom, look }: { id: string; top: string; bottom: string; look: Look }) {
	if (look.sky) [top, bottom] = look.sky;
	return (
		<>
			<defs>
				<linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
					<stop offset="0" stopColor={top} />
					<stop offset="1" stopColor={bottom} />
				</linearGradient>
			</defs>
			<rect width={W} height={H} fill={`url(#${id})`} />
		</>
	);
}

const Cloud = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
	<g fill="#fff" opacity={0.9} transform={`translate(${x} ${y}) scale(${s})`}>
		<ellipse cx={0} cy={0} rx={9} ry={3.6} />
		<ellipse cx={-3} cy={-2.4} rx={4.6} ry={3.6} />
		<ellipse cx={3} cy={-3} rx={4} ry={3.4} />
	</g>
);

const Pine = ({ x, y, h, fill, snow }: { x: number; y: number; h: number; fill: string; snow?: boolean }) => (
	<g>
		<rect x={x - 0.8} y={y - 2} width={1.6} height={2.6} fill="#6b4a36" />
		<polygon points={`${x},${y - h} ${x - h * 0.36},${y - 1} ${x + h * 0.36},${y - 1}`} fill={fill} />
		<polygon points={`${x},${y - h * 1.12} ${x - h * 0.26},${y - h * 0.45} ${x + h * 0.26},${y - h * 0.45}`} fill={fill} />
		{snow && <polygon points={`${x},${y - h * 1.12} ${x - h * 0.13},${y - h * 0.8} ${x + h * 0.13},${y - h * 0.8}`} fill="#fff" />}
	</g>
);

type SceneArt = (id: string, look: Look) => ReactNode;

/** Every scene. Each draws in a 148 by 74 box. */
const SCENES: Record<Scene, SceneArt> = {
	meadow: (id, look) => (
		<>
			<Sky id={id} look={look} top="#9fd6f2" bottom="#f2f8e4" />
			<circle cx={118} cy={18} r={9} fill="#ffd36b" />
			<circle cx={118} cy={18} r={13} fill="#ffd36b" opacity={0.25} />
			<Cloud x={34} y={16} />
			<Cloud x={80} y={10} s={0.7} />
			<path d="M0 44 C 30 34 60 40 80 38 C 110 34 130 40 148 36 V74 H0Z" fill="#a8dc8c" />
			<path d="M0 54 C 40 46 80 56 148 48 V74 H0Z" fill="#7cc36a" />
			{[
				[12, 60, look.accent ?? '#ff8fb1'],
				[22, 66, '#ffe066'],
				[30, 58, '#fff'],
				[96, 60, look.accent ?? '#ff8fb1'],
				[108, 66, '#ffe066'],
				[120, 58, '#fff'],
				[134, 64, look.accent ?? '#ff8fb1'],
				[16, 70, '#fff'],
				[140, 54, '#ffe066'],
			].map(([x, y, c], i) => (
				<circle key={i} cx={x as number} cy={y as number} r={1.6} fill={c as string} />
			))}
			<Road />
		</>
	),
	forest: (id, look) => (
		<>
			<Sky id={id} look={look} top="#c4e4cc" bottom="#f7f0d8" />
			<circle cx={30} cy={20} r={8} fill="#ffe08a" />
			{[8, 22, 36, 100, 114, 128, 142].map((x, i) => (
				<Pine key={`b${i}`} x={x} y={48} h={18 + (i % 2) * 5} fill="#6aa77c" />
			))}
			<path d="M0 50 C 40 44 100 48 148 44 V74 H0Z" fill="#6aae6a" />
			{[6, 24, 108, 126, 144].map((x, i) => (
				<Pine key={`f${i}`} x={x} y={70} h={28 + (i % 2) * 6} fill="#3d7a55" />
			))}
			<Road />
		</>
	),
	coast: (id, look) => (
		<>
			<Sky id={id} look={look} top="#8fd0ef" bottom="#ffe2c2" />
			<circle cx={40} cy={38} r={11} fill="#ffb36b" />
			<rect y={38} width={W} height={36} fill={look.accent ? '#2f86b0' : '#3e9fc7'} />
			<rect y={38} width={W} height={4} fill="#7cc6e4" />
			{[
				[10, 48],
				[30, 56],
				[14, 64],
				[44, 46],
				[88, 50],
			].map(([x, y], i) => (
				<path key={i} d={`M${x} ${y} q 3 -2 6 0 q 3 2 6 0`} stroke="#d8f1fb" strokeWidth={1} fill="none" strokeLinecap="round" />
			))}
			<path d="M48 74 C 70 56 110 50 148 48 V74Z" fill="#f1d39c" />
			<g transform="translate(128 22)">
				<rect x={-3.4} y={4} width={6.8} height={22} fill="#fff6e8" />
				<rect x={-3.4} y={9} width={6.8} height={4} fill="#e4574c" />
				<rect x={-3.4} y={18} width={6.8} height={4} fill="#e4574c" />
				<rect x={-2.6} y={0} width={5.2} height={4.6} fill="#ffd36b" />
				<path d="M-4 0 L 0 -4 L 4 0Z" fill="#e4574c" />
			</g>
			<Road d="M 60 74 C 70 66 88 62 98 56 C 106 52 118 50 124 48" />
		</>
	),
	hills: (id, look) => (
		<>
			<Sky id={id} look={look} top="#cfe6f7" bottom="#fdf3dc" />
			<circle cx={124} cy={16} r={7} fill="#ffd36b" />
			<Cloud x={50} y={14} s={0.8} />
			<path d="M0 40 C 24 26 50 28 70 38 C 92 24 124 26 148 36 V74 H0Z" fill="#bfe09a" />
			<path d="M0 52 C 30 40 60 42 84 50 C 108 40 130 42 148 48 V74 H0Z" fill="#94c878" />
			<path d="M0 64 C 40 56 90 60 148 58 V74 H0Z" fill="#74b162" />
			<g transform="translate(104 40)">
				<rect x={-6} y={-6} width={12} height={8} fill="#fff6e8" />
				<path d="M-8 -6 L 0 -12 L 8 -6Z" fill={look.accent ?? '#e4574c'} />
				<rect x={-1.6} y={-3} width={3.2} height={5} fill="#8a5a3c" />
			</g>
			<circle cx={22} cy={50} r={4} fill="#5f9e5a" />
			<circle cx={30} cy={52} r={3} fill="#5f9e5a" />
			<Road />
		</>
	),
	desert: (id, look) => (
		<>
			<Sky id={id} look={look} top="#ffc896" bottom="#fff0dc" />
			<circle cx={74} cy={30} r={14} fill="#ff9a5c" />
			<circle cx={74} cy={30} r={20} fill="#ff9a5c" opacity={0.2} />
			<path d="M0 46 L 6 32 L 30 32 L 36 46Z" fill="#d9774f" />
			<path d="M100 46 L 106 28 L 120 28 L 124 36 L 140 36 L 146 46Z" fill="#c4623f" />
			<path d="M0 46 C 40 42 100 48 148 44 V74 H0Z" fill="#f0c28a" />
			<path d="M0 60 C 30 54 70 62 148 56 V74 H0Z" fill="#e6ad6e" />
			{[
				[22, 60, 1],
				[124, 58, 1.2],
			].map(([x, y, s], i) => (
				<g key={i} transform={`translate(${x} ${y}) scale(${s})`} fill="#5f9a5a">
					<rect x={-2} y={-14} width={4} height={14} rx={2} />
					<rect x={-7} y={-10} width={3} height={7} rx={1.5} />
					<rect x={-7} y={-5} width={6} height={3} rx={1.5} />
					<rect x={4} y={-12} width={3} height={6} rx={1.5} />
					<rect x={1} y={-8} width={6} height={3} rx={1.5} />
				</g>
			))}
			<Road />
		</>
	),
	mountains: (id, look) => (
		<>
			<Sky id={id} look={look} top="#b0d0ee" bottom="#eef5fb" />
			<Cloud x={120} y={14} s={0.8} />
			<path d="M-4 50 L 34 12 L 64 44 L 92 18 L 130 50Z" fill="#7d8fb3" />
			<path d="M34 12 L 25 21 L 31 20 L 36 24 L 42 19Z" fill="#fff" />
			<path d="M92 18 L 83 27 L 89 26 L 94 30 L 100 25Z" fill="#fff" />
			<path d="M70 50 L 112 22 L 152 50Z" fill="#6a7aa3" />
			<path d="M112 22 L 103 28 L 109 28 L 114 32 L 120 27Z" fill="#fff" />
			<path d="M0 50 C 40 46 100 50 148 46 V74 H0Z" fill="#8cc47a" />
			{[10, 22, 118, 132, 144].map((x, i) => (
				<Pine key={i} x={x} y={66 + (i % 2) * 4} h={20 + (i % 3) * 4} fill="#3d7a55" />
			))}
			<Road />
		</>
	),
	lake: (id, look) => (
		<>
			<Sky id={id} look={look} top="#c2e4f4" bottom="#f2f7e8" />
			<circle cx={28} cy={16} r={7} fill="#ffe08a" />
			<path d="M0 38 C 30 26 60 30 80 36 C 104 26 130 28 148 34 V74 H0Z" fill="#8cc7a0" />
			<path d="M0 46 C 40 42 100 44 148 42 V74 H0Z" fill="#9fd18b" />
			<ellipse cx={40} cy={56} rx={40} ry={9} fill="#5cb3d4" />
			<path d="M14 54 h 12 M 34 58 h 18 M 22 61 h 8" stroke="#bfe6f5" strokeWidth={1} strokeLinecap="round" />
			{[78, 82, 86].map((x, i) => (
				<path key={i} d={`M${x} 64 q 1 -6 ${i - 1} -10`} stroke="#5f8f4a" strokeWidth={1.2} fill="none" strokeLinecap="round" />
			))}
			<ellipse cx={82} cy={54} rx={1.2} ry={2.6} fill="#8a5a3c" />
			<Road d="M 100 74 C 104 66 118 62 116 56 C 114 50 124 48 130 46" />
		</>
	),
	snow: (id, look) => (
		<>
			<Sky id={id} look={look} top="#b2c4e6" bottom="#eef3fb" />
			{[
				[14, 10],
				[40, 18],
				[66, 8],
				[96, 16],
				[122, 10],
				[138, 22],
				[24, 28],
			].map(([x, y], i) => (
				<circle key={i} cx={x} cy={y} r={1.2} fill="#fff" />
			))}
			<path d="M0 40 C 30 28 70 30 90 38 C 110 28 130 30 148 36 V74 H0Z" fill="#dfe8f6" />
			<path d="M0 50 C 40 42 100 48 148 44 V74 H0Z" fill="#f6f9fd" />
			<path d="M0 66 C 40 60 90 64 148 60 V74 H0Z" fill="#e3ebf7" />
			{[14, 26, 128, 140].map((x, i) => (
				<Pine key={i} x={x} y={62 + (i % 2) * 4} h={20 + (i % 2) * 5} fill="#4f7f73" snow />
			))}
			<g transform="translate(108 46)">
				<rect x={-8} y={-6} width={16} height={9} fill="#a8654a" />
				<path d="M-10 -6 L 0 -13 L 10 -6Z" fill="#fff" />
				<rect x={-5} y={-3} width={4} height={3.4} fill="#ffd36b" />
				<rect x={4} y={-14} width={3} height={6} fill="#8a4f3a" />
				<circle cx={7} cy={-18} r={2} fill="#fff" opacity={0.8} />
				<circle cx={9} cy={-22} r={2.6} fill="#fff" opacity={0.6} />
			</g>
			<Road />
		</>
	),
	town: (id, look) => (
		<>
			<Sky id={id} look={look} top="#5a5ea6" bottom="#f2a88a" />
			{[
				[12, 8],
				[30, 16],
				[58, 6],
				[90, 12],
				[136, 18],
			].map(([x, y], i) => (
				<circle key={i} cx={x} cy={y} r={0.9} fill="#fff6e8" />
			))}
			<circle cx={116} cy={14} r={6} fill="#fff1c4" />
			<circle cx={119} cy={12} r={5} fill="#5d62a8" />
			{[
				[0, 30, 16],
				[16, 22, 14],
				[30, 34, 12],
				[96, 26, 14],
				[110, 18, 16],
				[126, 30, 22],
			].map(([x, y, w], i) => (
				<g key={i}>
					<rect x={x} y={y} width={w} height={50 - y} fill={i % 2 ? '#3e3f6e' : '#4a4b7e'} />
					{Array.from({ length: Math.floor((46 - y) / 6) }, (_, r) =>
						Array.from({ length: Math.floor(w / 5) }, (_, c) => ((r + c + i) % 3 ? <rect key={`${r}-${c}`} x={x + 2 + c * 5} y={y + 3 + r * 6} width={2.2} height={2.6} fill="#ffd36b" /> : null)),
					)}
				</g>
			))}
			<path d="M0 50 C 40 46 100 50 148 46 V74 H0Z" fill="#46477a" />
			{[40, 100].map((x, i) => (
				<g key={i}>
					<rect x={x - 0.5} y={52 + i * 2} width={1} height={10} fill="#2f3058" />
					<circle cx={x} cy={52 + i * 2} r={2.2} fill="#ffd36b" />
					<circle cx={x} cy={52 + i * 2} r={5} fill="#ffd36b" opacity={0.25} />
				</g>
			))}
			<Road />
		</>
	),
};

/** A little stamp icon per scene. */
const STAMP: Record<Scene, string> = {
	meadow: '#7cc36a',
	forest: '#3d7a55',
	coast: '#3e9fc7',
	hills: '#94c878',
	desert: '#ff9a5c',
	mountains: '#7d8fb3',
	lake: '#5cb3d4',
	snow: '#b2c4e6',
	town: '#5a5ea6',
};

interface PostcardProps {
	place: Place;
	/** The stop where this place is reached. */
	at: number;
	locked?: boolean;
	className?: string;
	style?: CSSProperties;
}

/** A postcard. Locked: a blank card that says where it waits. */
export function Postcard({ place, at, locked, className = '', style }: PostcardProps) {
	const uid = useId().replace(/:/g, '');
	const clip = `pc-clip-${uid}`;
	if (locked) {
		return (
			<svg className={`postcard locked ${className}`} viewBox="0 0 160 104" style={style} role="img" aria-label={`A postcard still on the road, at stop ${at}`}>
				<rect x={1} y={1} width={158} height={102} rx={5} className="pc-paper" />
				<rect x={7} y={7} width={146} height={72} rx={3} className="pc-blank" />
				<text x={80} y={50} className="pc-q" textAnchor="middle">
					?
				</text>
				<text x={8} y={95} className="pc-from">
					Stop {at}
				</text>
			</svg>
		);
	}
	return (
		<svg className={`postcard ${className}`} viewBox="0 0 160 104" style={style} role="img" aria-label={`Postcard from ${place.name}`}>
			<defs>
				<clipPath id={clip}>
					<rect x={6} y={6} width={W} height={H} rx={3} />
				</clipPath>
			</defs>
			<rect x={1} y={1.8} width={158} height={102} rx={5} className="pc-shadow" />
			<rect x={1} y={1} width={158} height={102} rx={5} className="pc-paper" />
			<g clipPath={`url(#${clip})`}>
				<g transform="translate(6 6)">
					<g transform={place.flip ? `translate(${W} 0) scale(-1 1)` : undefined}>{SCENES[place.scene](`pc-sky-${uid}`, { sky: place.sky && SKIES[place.sky], accent: place.accent })}</g>
				</g>
			</g>
			<text x={8} y={88} className="pc-from">
				Greetings from
			</text>
			<text x={8} y={98.5} className="pc-name">
				{place.name}
			</text>
			<g transform="translate(134 83)">
				<rect x={-10} y={-1} width={20} height={17} className="pc-stamp-edge" />
				<rect x={-8} y={1} width={16} height={13} fill={STAMP[place.scene]} />
				<path d="M-8 11 C -4 7 0 9 2 6 C 4 4 6 6 8 4" stroke="#e4574c" strokeWidth={1.6} fill="none" strokeLinecap="round" />
				<circle cx={-7} cy={8} r={9} className="pc-postmark" />
				<path d="M-22 4 q 3 -2 6 0 q 3 2 6 0 M -22 8 q 3 -2 6 0 q 3 2 6 0" className="pc-postmark" />
			</g>
		</svg>
	);
}
