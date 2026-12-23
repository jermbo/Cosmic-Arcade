/** The light board and the wake behind it. */
import * as THREE from 'three';
import type { Board } from '../../core/gear.ts';

export class LightBoard {
	readonly root = new THREE.Group();
	private readonly deck = new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.4 });
	private readonly light = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
	private readonly wake: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

	constructor() {
		const outline = new THREE.Shape().moveTo(0, 1.25).quadraticCurveTo(0.36, 0.95, 0.34, 0.2)
			.quadraticCurveTo(0.34, -0.8, 0.2, -1.1).lineTo(-0.2, -1.1).quadraticCurveTo(-0.34, -0.8, -0.34, 0.2).quadraticCurveTo(-0.36, 0.95, 0, 1.25);
		const deck = new THREE.Mesh(
			new THREE.ExtrudeGeometry(outline, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 2 }).rotateX(-Math.PI / 2).translate(0, 0.2, 0),
			this.deck,
		);
		deck.castShadow = true;
		const light = new THREE.Mesh(new THREE.ShapeGeometry(outline).rotateX(-Math.PI / 2).scale(1.12, 1, 1.05).translate(0, 0.13, 0), this.light);
		this.wake = createWake();
		this.root.add(deck, light, this.wake);
	}

	wear(board: Board) {
		this.deck.color.set(board.deck);
		this.light.color.set(board.glow).multiplyScalar(1.6);
		this.wake.material.uniforms.uColor.value.set(board.glow);
	}

	showWake(isVisible: boolean) {
		this.wake.visible = isVisible;
	}
}

function createWake() {
	const material = new THREE.ShaderMaterial({
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
		side: THREE.DoubleSide,
		uniforms: { uColor: { value: new THREE.Color() } },
		vertexShader: 'varying vec2 vSpot; void main() { vSpot = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
		fragmentShader: /* glsl */ `varying vec2 vSpot; uniform vec3 uColor;
			void main() {
				float side = abs(vSpot.x - 0.5) * 2.0;
				float power = pow(vSpot.y, 1.6) * (smoothstep(1.0, 0.0, side) * 0.35 + smoothstep(0.14, 0.0, abs(side - 0.75)) * 0.5);
				gl_FragColor = vec4(uColor * power, 1.0);
			}`,
	});
	const wake = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 5).rotateX(-Math.PI / 2).translate(0, 0, 2.5), material);
	wake.position.set(0, 0.12, 0.9);
	return wake;
}
