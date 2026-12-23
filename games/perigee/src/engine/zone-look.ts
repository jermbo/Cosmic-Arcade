/** The colors of a zone, and how one zone turns into the next. */
import * as THREE from 'three';
import { zoneAt } from '../core/track.ts';

export interface ZoneLook<Tint extends string> {
	fog: string;
	/** The main light, the light from above, and the light from below. */
	key: string;
	above: string;
	below: string;
	/** Colors that the shaders of the world read. */
	tints: Record<Tint, string>;
}

export type TintUniforms<Tint extends string> = Record<Tint, { value: THREE.Color }>;

export function createTints<Tint extends string>(look: ZoneLook<Tint>): TintUniforms<Tint> {
	const entries = Object.entries(look.tints) as [Tint, string][];
	return Object.fromEntries(entries.map(([name, color]) => [name, { value: new THREE.Color(color) }])) as TintUniforms<Tint>;
}

interface Targets<Tint extends string> {
	fog: THREE.FogExp2;
	key: THREE.DirectionalLight;
	around: THREE.HemisphereLight;
	tints: TintUniforms<Tint>;
}

export class ZoneMixer<Tint extends string> {
	private readonly pairs: { target: THREE.Color; colors: THREE.Color[] }[];

	constructor(looks: readonly ZoneLook<Tint>[], { fog, key, around, tints }: Targets<Tint>) {
		const pair = (target: THREE.Color, pick: (look: ZoneLook<Tint>) => string) => ({ target, colors: looks.map((look) => new THREE.Color(pick(look))) });
		this.pairs = [
			pair(fog.color, (look) => look.fog),
			pair(key.color, (look) => look.key),
			pair(around.color, (look) => look.above),
			pair(around.groundColor, (look) => look.below),
			...(Object.keys(tints) as Tint[]).map((name) => pair(tints[name].value, (look) => look.tints[name])),
		];
	}

	show(at: number) {
		const { zone, next, mix } = zoneAt(at);
		for (const { target, colors } of this.pairs) target.lerpColors(colors[zone], colors[next], mix);
	}
}
