/** The portal: a flight through a round tunnel of stone, drawn on the graphics chip. See-through where the pages must show. */

type Color = [red: number, green: number, blue: number];

/** One picture of the flight. Sizes are in the shorter side of the screen; the center is in pixels of the page. */
export interface PortalView {
	x: number;
	y: number;
	/** How far the door is open, and how far the way out is. */
	open: number;
	exit: number;
	/** How far the flight has come, in rings of stone, and how much the tunnel has turned. */
	depth: number;
	turn: number;
	/** 0 is in the colors of the old room, 1 of the new one. */
	mix: number;
}

export interface PortalColors {
	fromStone: Color;
	fromLight: Color;
	toStone: Color;
	toLight: Color;
}

/** Fewer pixels than the screen has: the tunnel moves fast, so nobody sees it. */
const MOST_PIXEL_RATIO = 1.5;
const VIEW_UNIFORMS = ['uSize', 'uCenter', 'uOpen', 'uExit', 'uDepth', 'uTurn', 'uMix', 'uFromStone', 'uFromLight', 'uToStone', 'uToLight'] as const;

const VERTEX = `
attribute vec2 aCorner;
void main() { gl_Position = vec4(aCorner, 0.0, 1.0); }`;

const FRAGMENT = `
precision highp float;
uniform vec2 uSize, uCenter;
uniform float uOpen, uExit, uDepth, uTurn, uMix;
uniform vec3 uFromStone, uFromLight, uToStone, uToLight;

const float TAU = 6.2831853;
const float STONES = 12.0;

float hash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float noise(vec2 p) {
	vec2 cell = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(cell), hash(cell + vec2(1, 0)), f.x), mix(hash(cell + vec2(0, 1)), hash(cell + vec2(1, 1)), f.x), f.y);
}

/* A carved moon: a disc with a smaller or larger bite out of it. */
float moonSign(vec2 p, float phase) {
	float disc = smoothstep(0.17, 0.145, length(p));
	float bite = smoothstep(0.17, 0.145, length(p - vec2(phase * 0.34, 0.0)));
	return disc * (1.0 - bite);
}

vec3 tunnel(vec2 p, float r, vec3 stoneColor, vec3 light) {
	float z = 0.42 / max(r, 0.004);
	float depth = z + uDepth;
	float around = (atan(p.y, p.x) + uTurn + 0.12 * sin(depth * 0.35)) / TAU;
	float ring = floor(depth);
	float across = around * STONES + 0.5 * mod(ring, 2.0);
	vec2 cell = vec2(mod(floor(across), STONES), ring);
	vec2 f = vec2(fract(across), fract(depth));
	float toEdge = min(min(f.x, 1.0 - f.x) * 0.55, min(f.y, 1.0 - f.y));

	float shade = 0.5 + 0.65 * hash(cell);
	float grain = 0.8 + 0.4 * noise(vec2(floor(across) * 7.0 + f.x * 9.0, depth * 11.0));
	/* The light is ahead, so the far edge of each stone shines and the near one is dark. */
	float slope = smoothstep(0.84, 0.97, f.y) * 0.9 - smoothstep(0.14, 0.03, f.y) * 0.45;
	vec3 color = stoneColor * shade * grain * (1.0 + slope);
	color *= smoothstep(0.0, 0.05, toEdge);
	color += light * smoothstep(0.045, 0.0, toEdge) * 0.5;

	/* Every fourth ring is a ring of moons, from new to full and back. */
	float isSignRing = step(3.5, mod(ring, 4.0) + 0.5);
	float phase = 0.25 + 0.85 * abs(cell.x / STONES * 2.0 - 1.0);
	vec2 inStone = (f - 0.5) * vec2(0.55, 1.0);
	color += (light + 0.25) * isSignRing * moonSign(inStone, phase) * 1.5;
	color += light * isSignRing * exp(-length(inStone) * 9.0) * 0.55;

	/* Thin lines of speed. */
	float lane = floor(around * 90.0);
	float drawn = step(0.86, hash(vec2(mod(lane, 90.0), 3.0)));
	float dash = smoothstep(0.75, 1.0, fract(depth * 0.09 + hash(vec2(mod(lane, 90.0), 8.0))));
	float thin = smoothstep(0.5, 0.1, abs(fract(around * 90.0) - 0.5));
	color += (light * 0.7 + 0.3) * drawn * dash * thin * 0.8;

	/* Dark near the eye, and lost in light far ahead. */
	color *= 0.3 + 1.1 * (1.0 - exp(-z * 0.3));
	float far = 1.0 - exp(-max(0.0, z - 1.5) * 0.13);
	return mix(color, light * 1.15 + 0.12, far);
}

void main() {
	vec2 p = (gl_FragCoord.xy - uCenter) / min(uSize.x, uSize.y);
	float r = length(p);
	vec3 light = mix(uFromLight, uToLight, uMix);
	vec3 stoneColor = mix(uFromStone, uToStone, uMix);
	float rough = 1.0 + 0.09 * (noise(p / max(r, 0.001) * 3.0 + uDepth * 0.9) - 0.5);

	/* Before the door: only its glow on the room. */
	float toDoor = r - uOpen * rough;
	float rim = exp(-abs(toDoor) * 26.0) * smoothstep(0.0, 0.04, uOpen);
	if (toDoor > 0.0) {
		float glow = (exp(-toDoor * 6.0) * 0.55 + rim) * smoothstep(0.0, 0.05, uOpen);
		gl_FragColor = vec4(min(vec3(1.0), light * glow + rim * 0.5), min(1.0, glow * 0.6));
		return;
	}

	vec3 color = tunnel(p, r, stoneColor, light) + (light + 0.4) * rim;
	float alpha = 1.0;
	/* The way out: the new room shows through. */
	if (uExit > 0.0) {
		float toExit = r - uExit * rough;
		float edge = exp(-abs(toExit) * 14.0);
		alpha = smoothstep(-0.012, 0.0, toExit);
		color = color * alpha + (light + 0.35) * edge;
		alpha = max(alpha, min(1.0, edge * 0.7));
	}
	gl_FragColor = vec4(min(vec3(1.0), color), alpha);
}`;

function compile(gl: WebGLRenderingContext, kind: number, source: string): WebGLShader | null {
	const shader = gl.createShader(kind);
	if (!shader) return null;
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
	console.warn('The portal could not be drawn:', gl.getShaderInfoLog(shader));
	return null;
}

export class PortalGl {
	readonly canvas = document.createElement('canvas');
	private readonly gl: WebGLRenderingContext;
	private readonly places: Record<(typeof VIEW_UNIFORMS)[number], WebGLUniformLocation | null>;
	private ratio = 1;

	/** Null when this device cannot draw it. */
	static make(): PortalGl | null {
		try {
			return new PortalGl();
		} catch {
			return null;
		}
	}

	private constructor() {
		const gl = this.canvas.getContext('webgl', { alpha: true, antialias: false, depth: false });
		if (!gl) throw new Error('No WebGL');
		const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
		const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
		const program = gl.createProgram();
		if (!vertex || !fragment || !program) throw new Error('No shader');
		gl.attachShader(program, vertex);
		gl.attachShader(program, fragment);
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('No program');
		gl.useProgram(program);
		// One triangle that is larger than the screen.
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		const corner = gl.getAttribLocation(program, 'aCorner');
		gl.enableVertexAttribArray(corner);
		gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
		this.gl = gl;
		this.places = Object.fromEntries(VIEW_UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])) as typeof this.places;
	}

	get works() {
		return !this.gl.isContextLost();
	}

	/** Call at the start of each flight. */
	begin(colors: PortalColors) {
		const { gl, canvas, places } = this;
		this.ratio = Math.min(MOST_PIXEL_RATIO, devicePixelRatio);
		canvas.width = Math.round(innerWidth * this.ratio);
		canvas.height = Math.round(innerHeight * this.ratio);
		gl.viewport(0, 0, canvas.width, canvas.height);
		gl.uniform2f(places.uSize, canvas.width, canvas.height);
		gl.uniform3fv(places.uFromStone, colors.fromStone);
		gl.uniform3fv(places.uFromLight, colors.fromLight);
		gl.uniform3fv(places.uToStone, colors.toStone);
		gl.uniform3fv(places.uToLight, colors.toLight);
	}

	draw(view: PortalView) {
		const { gl, canvas, places, ratio } = this;
		gl.uniform2f(places.uCenter, view.x * ratio, canvas.height - view.y * ratio);
		gl.uniform1f(places.uOpen, view.open);
		gl.uniform1f(places.uExit, view.exit);
		gl.uniform1f(places.uDepth, view.depth);
		gl.uniform1f(places.uTurn, view.turn);
		gl.uniform1f(places.uMix, view.mix);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	}
}
