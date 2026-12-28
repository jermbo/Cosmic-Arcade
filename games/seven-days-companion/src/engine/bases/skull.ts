// A skull with an open mouth. They walk in over the tongue, and you look out through the eyes.
import { BACK, BARS, CONCRETE, cornersOf, FRONT, grow, ON_LEFT_SIDE, PYRAMID, RAILING, slope, stack, STEEL, UPSIDE_DOWN, WOOD } from '../sample-kit.ts';
import type { Place, Sample } from '../sample-kit.ts';
import { RAMP } from '../../config/blocks.ts';
import type { Site } from '../site.ts';

/** The front of the skull, from the top down. `#` is bone, `o` is an eye, and a dot is open. */
const FACE = [
	'#############',
	'#############',
	'##ooo###ooo##',
	'##ooo###ooo##',
	'##ooo###ooo##',
	'######.######',
	'#####...#####',
	'.###########.',
];
const FACE_TOP = 11;
const HEAD = { x0: -6, y0: -8, x1: 6, y1: 2 };
const JAW = { x: 4, back: 0, front: 2 };
/** The layer of the feet behind the eyes. */
const EYES = 7;
/** Behind this row it is open down to the stairs. */
const FLOOR_BACK = -4;

function face(site: Site) {
	FACE.forEach((row, down) => [...row].forEach((bone, at) => {
		const point = [HEAD.x0 + at, HEAD.y1, FACE_TOP - down] as const;
		if (bone === '#') site.put(point);
		else site.clear(point);
		// The bars are one block deeper, so the eyes look hollow.
		if (bone === 'o') site.put([point[0], point[1] - 1, point[2]], site.block(BARS, FRONT));
	}));
}

/** A ramp on its side makes the corner of a wall round. */
function roundCorners(site: Site) {
	const { x0, y0, x1, y1 } = HEAD;
	const corners: Place[] = [[x0, y1], [x0, y0], [x1, y0], [x1, y1]];
	corners.forEach((place, turn) => stack(site, [place], 4, FACE_TOP, () => site.block(RAMP, turn, ON_LEFT_SIDE)));
}

/** The jaw, with teeth that stand and teeth that hang. */
function jaw(site: Site) {
	const { x, back, front } = JAW;
	site.fill([-x, back, 0], [x, front, 0]);
	for (const side of [-x, x]) site.fill([side, back, 1], [side, front, 3]);
	for (let tooth = 1 - x; tooth < x; tooth++) {
		site.put([tooth, front, 3], site.block(PYRAMID, 0, UPSIDE_DOWN));
		if (Math.abs(tooth) > 1) site.put([tooth, front, 1], site.block(PYRAMID));
	}
}

export const skull: Sample = {
	id: 'skull',
	name: 'The Skull',
	group: 'Late',
	about: 'They walk into the mouth. The stairs go up along the back of the head, and you stand behind the eyes. Look out to shoot at the field, or turn around and look down at the stairs.',
	riff: 'Give it horns with turrets. Or draw your own face: a robot, a pumpkin, a tiger.',
	size: 41,
	days: [
		{
			day: 35,
			note: 'A concrete skull with a wood tongue as the ramp, bars in the eyes, and stairs at the back.',
			build(site) {
				site.material = CONCRETE;
				site.walls([HEAD.x0, HEAD.y0, 0], [HEAD.x1, JAW.back - 1, 3]);
				site.walls([HEAD.x0, HEAD.y0, 4], [HEAD.x1, HEAD.y1, FACE_TOP]);
				jaw(site);
				face(site);
				roundCorners(site);
				site.fill([HEAD.x0 + 1, FLOOR_BACK, EYES - 1], [HEAD.x1 - 1, HEAD.y1 - 1, EYES - 1]);
				site.fill([HEAD.x0 + 1, FLOOR_BACK, EYES], [HEAD.x1 - 1, FLOOR_BACK, EYES], site.block(RAILING, BACK));
				const roof = grow(HEAD, -1);
				for (const [area, z] of [[HEAD, FACE_TOP + 1], [roof, FACE_TOP + 2]] as const) {
					slope(site, area, z);
					site.fill([area.x0 + 1, area.y0 + 1, z], [area.x1 - 1, area.y1 - 1, z]);
				}
				// Without its corners, the roof follows the round walls.
				for (const place of cornersOf(HEAD)) site.clear([...place, FACE_TOP + 1]);
				const [right, last] = [4, HEAD.y0 + 1];
				site.material = WOOD;
				site.path([[0, 12, 0], [0, JAW.front + 1, 1], [0, JAW.back, 1]]);
				site.fill([0, JAW.back, 0], [0, JAW.front, 0]);
				site.material = CONCRETE;
				site.path([[0, JAW.back, 1], [0, -3, 1], [right, -3, 1], [right, last, 4], [-right, last, EYES], [-right, FLOOR_BACK + 1, EYES]]);
				site.fit('light', [-3, 0, EYES]);
				site.fit('light', [4, 0, EYES]);
				site.fit('storage', [5, 0, EYES]);
				site.fit('bed', [5, -2, EYES]);
			},
			spots: [{ name: 'Behind the eye', at: [2, 0, EYES] }, { name: 'Above the stairs', at: [1, -3, EYES] }],
		},
		{
			day: 42,
			note: 'A steel jaw, blade traps in the cheeks, and a turret behind each eye.',
			build(site) {
				site.upgrade(STEEL, ([, y, z]) => z < 4 && y >= JAW.back - 1 && y < JAW.front);
				for (const x of [-2, 2]) site.fit('blade-trap', [x, JAW.back, 1]);
				for (const x of [-4, 4]) site.fit('turret', [x, -1, EYES], [x, -1, EYES], FRONT);
				site.fit('electric-fence', [2, -3, 1]);
				site.fit('dart-trap', [-5, -6, 0], [-5, -6, 0], 1);
				site.fit('generator', [-5, 0, EYES]);
				site.fit('spikes', [-5, 5, 0], [-1, 8, 0]);
				site.fit('spikes', [1, 5, 0], [5, 8, 0]);
			},
			spots: [{ name: 'Behind the eye', at: [2, 0, EYES] }, { name: 'Above the stairs', at: [1, -3, EYES] }],
		},
	],
};
