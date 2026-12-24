/** One small set of materials for the whole game, so every place looks like the same world. */
import * as THREE from 'three';

export type MaterialName = 'stone' | 'vault' | 'wood' | 'iron' | 'brass' | 'cloth' | 'plant' | 'skin' | 'glass' | 'unlit' | 'glow';
export type Materials = Record<MaterialName, THREE.Material>;

export function createMaterials(renderer: THREE.WebGLRenderer): Materials {
	const reflections = createReflections(renderer);
	const matte = (roughness: number, side: THREE.Side = THREE.FrontSide) =>
		new THREE.MeshStandardMaterial({ vertexColors: true, roughness, side });
	const metal = (roughness: number, metalness: number) =>
		new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness, envMap: reflections, envMapIntensity: 0.55 });
	return {
		stone: matte(0.9),
		vault: matte(0.95, THREE.DoubleSide),
		wood: matte(0.72),
		iron: metal(0.42, 0.7),
		brass: metal(0.44, 0.75),
		cloth: matte(0.98, THREE.DoubleSide),
		plant: matte(0.9, THREE.DoubleSide),
		skin: matte(0.68),
		glass: new THREE.MeshStandardMaterial({
			vertexColors: true, roughness: 0.12, metalness: 0.1, envMap: reflections, envMapIntensity: 0.9, transparent: true, opacity: 0.72,
		}),
		unlit: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }),
		glow: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }),
	};
}

/** What the metals mirror: a dark room with one warm lamp and one cold window. */
function createReflections(renderer: THREE.WebGLRenderer): THREE.Texture {
	const room = new THREE.Scene();
	room.background = new THREE.Color('#0b1113');
	const addPanel = (color: string, strength: number, position: [number, number, number], size: number) => {
		const panel = new THREE.Mesh(
			new THREE.PlaneGeometry(size, size),
			new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide }),
		);
		panel.position.set(...position);
		panel.lookAt(0, 0, 0);
		room.add(panel);
	};
	addPanel('#ffae5c', 7, [3, 1.5, 4], 2.4);
	addPanel('#7fb4c4', 2.4, [-4, 3, -2], 3.4);
	addPanel('#33281c', 1.2, [0, -4, 0], 8);
	const generator = new THREE.PMREMGenerator(renderer);
	const { texture } = generator.fromScene(room, 0.03);
	generator.dispose();
	return texture;
}
