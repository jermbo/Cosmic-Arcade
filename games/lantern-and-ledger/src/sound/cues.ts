/** One short sound for each thing that happens. */
import type { Synth } from './synth.ts';

const wobble = () => 0.92 + Math.random() * 0.16;

export const CUES = {
	step: (synth) => [0.04, 0.42].forEach((after, foot) => {
		synth.thud((foot ? 86 : 96) * wobble(), { level: 0.2, seconds: 0.14, after });
		synth.air(620 * wobble(), 260, { level: 0.022, seconds: 0.12, after });
	}),
	turn: (synth) => synth.air(420, 760, { level: 0.03, seconds: 0.26 }),
	bump: (synth) => synth.thud(120, { level: 0.16, seconds: 0.13 }),
	press: (synth) => synth.air(1500, 900, { level: 0.018, seconds: 0.06 }),
	page: (synth) => synth.air(1300, 3000, { level: 0.03, seconds: 0.24, focus: 0.6 }),
	search: (synth) => [0, 0.16, 0.34].forEach((after) => synth.thud(210 * wobble(), { level: 0.09, seconds: 0.08, after })),
	stoneDoor: (synth) => {
		synth.air(150, 90, { level: 0.24, seconds: 1.3, focus: 0.7 });
		synth.thud(62, { level: 0.4, seconds: 0.5, after: 1.05 });
		[62, 69, 74].forEach((midi, index) => synth.piano(midi, { level: 0.07, seconds: 1.6, after: 0.9 + index * 0.13, bus: 'effects' }));
	},
	chest: (synth) => {
		synth.air(330, 520, { level: 0.06, seconds: 0.4, focus: 5 });
		synth.thud(130, { level: 0.2, seconds: 0.18, after: 0.36 });
	},
	find: (synth) => [74, 79, 81].forEach((midi, index) => synth.piano(midi, { level: 0.08, seconds: 1.1, after: index * 0.09, bus: 'effects' })),
	pray: (synth) => [62, 69, 74, 77].forEach((midi, index) => synth.bell(midi, { level: 0.05, seconds: 2.6, after: index * 0.22 })),
	meet: (synth) => {
		synth.thud(54, { level: 0.42, seconds: 0.7 });
		synth.pad([38, 45, 51], { level: 0.11, seconds: 1.6, bus: 'effects' });
	},
	strike: (synth) => {
		synth.air(1900, 700, { level: 0.07, seconds: 0.13 });
		synth.bell(83 * wobble(), { level: 0.035, seconds: 0.5, after: 0.06 });
		synth.thud(150, { level: 0.24, seconds: 0.16, after: 0.06 });
	},
	bigStrike: (synth) => {
		synth.air(2400, 500, { level: 0.1, seconds: 0.2 });
		[79, 86].forEach((midi) => synth.bell(midi, { level: 0.045, seconds: 1.1, after: 0.07 }));
		synth.thud(105, { level: 0.42, seconds: 0.32, after: 0.07 });
	},
	guard: (synth) => synth.air(500, 340, { level: 0.05, seconds: 0.18 }),
	blocked: (synth) => {
		synth.bell(69, { level: 0.05, seconds: 0.7 });
		synth.thud(135, { level: 0.24, seconds: 0.16 });
	},
	hurt: (synth) => {
		synth.thud(88, { level: 0.42, seconds: 0.3 });
		synth.air(480, 170, { level: 0.08, seconds: 0.28 });
	},
	douse: (synth) => synth.air(1100, 170, { level: 0.13, seconds: 0.9, focus: 1.6 }),
	flare: (synth) => {
		synth.air(260, 1500, { level: 0.14, seconds: 0.55 });
		synth.piano(74, { level: 0.08, seconds: 1.2, bus: 'effects' });
	},
	drink: (synth) => [67, 71, 74].forEach((midi, index) => synth.piano(midi, { level: 0.06, seconds: 0.7, after: index * 0.12, bus: 'effects' })),
	mend: (synth) => synth.air(190, 330, { level: 0.11, seconds: 0.7, focus: 4 }),
	fall: (synth) => {
		synth.air(600, 110, { level: 0.14, seconds: 1.0 });
		[74, 69, 62].forEach((midi, index) => synth.piano(midi, { level: 0.07, seconds: 1.5, after: 0.25 + index * 0.16, bus: 'effects' }));
	},
	homeDoor: (synth) => {
		synth.air(240, 380, { level: 0.07, seconds: 0.5, focus: 6 });
		synth.thud(98, { level: 0.32, seconds: 0.26, after: 0.55 });
	},
	doorBell: (synth) => [86, 90].forEach((midi, index) => synth.bell(midi, { level: 0.03, seconds: 1.3, after: index * 0.13 })),
	putDown: (synth) => synth.thud(175, { level: 0.17, seconds: 0.12, after: 0.09 }),
	coins: (synth) => [0, 0.07, 0.12, 0.2, 0.31].forEach((after) => synth.bell(92 + Math.random() * 7, { level: 0.024, seconds: 0.5, after })),
	refuse: (synth) => [62, 58].forEach((midi, index) => synth.piano(midi, { level: 0.07, seconds: 0.8, after: index * 0.17, bus: 'effects' })),
	buy: (synth) => [65, 72, 77].forEach((midi, index) => synth.piano(midi, { level: 0.075, seconds: 1.2, after: index * 0.1, bus: 'effects' })),
	debtPaid: (synth) => [62, 65, 69, 74, 77, 81, 86].forEach((midi, index) => synth.piano(midi, { level: 0.08, seconds: 2.6, after: index * 0.17, bus: 'effects' })),
} as const satisfies Record<string, (synth: Synth) => void>;

export type CueName = keyof typeof CUES;
