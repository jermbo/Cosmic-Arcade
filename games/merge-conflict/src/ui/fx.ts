// Particles and floating words, drawn over the screen. Each one removes itself.

export interface Point {
	x: number;
	y: number;
}

const MOST_PARTICLES = 110;

let layer: HTMLElement | null = null;
let calm = false;
let alive = 0;

export function mountFx(element: HTMLElement): () => void {
	layer = element;
	return () => {
		layer = null;
		alive = 0;
	};
}

export function setCalm(next: boolean): void {
	calm = next;
}

/** The middle of an element, or null when it is not on the screen. */
export function centreOf(selector: string): Point | null {
	const element = document.querySelector(selector);
	if (!element) return null;
	const box = element.getBoundingClientRect();
	if (box.width === 0) return null;
	return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

/** A word or a number that rises and fades. */
export function float(at: Point, text: string, kind: 'code' | 'money' | 'word' | 'big' = 'code'): void {
	const element = particle(at, `fx__float fx__float--${kind}`, text);
	if (!element) return;
	const drift = (Math.random() - 0.5) * 40;
	const rise = kind === 'big' ? 40 : 70;
	run(
		element,
		[
			{ transform: 'translate(-50%, -50%) scale(0.6)', opacity: 0 },
			{ transform: `translate(calc(-50% + ${drift / 3}px), calc(-50% - ${rise / 3}px)) scale(1.15)`, opacity: 1, offset: 0.2 },
			{ transform: `translate(calc(-50% + ${drift}px), calc(-50% - ${rise}px)) scale(1)`, opacity: 0 },
		],
		kind === 'big' ? 1300 : 850,
	);
}

/** Small things that fly out from a point and fall. */
export function burst(at: Point, shapes: string[], count: number, kind: 'code' | 'money' | 'bug' | 'spark'): void {
	if (calm) return;
	for (let i = 0; i < count; i++) {
		const element = particle(at, `fx__bit fx__bit--${kind}`, shapes[Math.floor(Math.random() * shapes.length)]);
		if (!element) return;
		const angle = Math.random() * Math.PI * 2;
		const reach = 28 + Math.random() * 56;
		const x = Math.cos(angle) * reach;
		const y = Math.sin(angle) * reach;
		const turn = (Math.random() - 0.5) * 360;
		run(
			element,
			[
				{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
				{ transform: `translate(${x}px, ${y - 20}px) rotate(${turn / 2}deg)`, opacity: 1, offset: 0.5 },
				{ transform: `translate(${x * 1.3}px, ${y + 34}px) rotate(${turn}deg) scale(0.5)`, opacity: 0 },
			],
			550 + Math.random() * 350,
		);
	}
}

/** A mark where a bug was. It stays a moment, and then it dries. */
export function splat(at: Point): void {
	const element = particle(at, 'fx__splat', '');
	if (!element) return;
	const turn = Math.random() * 360;
	run(
		element,
		[
			{ transform: `translate(-50%, -50%) rotate(${turn}deg) scale(0.2)`, opacity: 1 },
			{ transform: `translate(-50%, -50%) rotate(${turn}deg) scale(1.15)`, opacity: 0.95, offset: 0.08 },
			{ transform: `translate(-50%, -50%) rotate(${turn}deg) scale(1)`, opacity: 0.8, offset: 0.6 },
			{ transform: `translate(-50%, -50%) rotate(${turn}deg) scale(1)`, opacity: 0 },
		],
		calm ? 700 : 2200,
	);
}

/** Paper that falls from the top of the screen. */
export function confetti(count = 70): void {
	if (calm || !layer) return;
	const { width, height } = layer.getBoundingClientRect();
	for (let i = 0; i < count; i++) {
		const element = particle({ x: Math.random() * width, y: -12 }, `fx__paper fx__paper--${i % 5}`, '', true);
		if (!element) return;
		const sway = (Math.random() - 0.5) * 160;
		const turn = (Math.random() - 0.5) * 900;
		run(
			element,
			[
				{ transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
				{ transform: `translate(${sway}px, ${height * (0.5 + Math.random() * 0.5)}px) rotate(${turn}deg)`, opacity: 0 },
			],
			1400 + Math.random() * 1400,
			Math.random() * 400,
		);
	}
}

/** A short squeeze or jump of a thing that changed. */
export function bump(selector: string): void {
	if (calm) return;
	document.querySelector(selector)?.animate(
		[{ scale: '1' }, { scale: '1.12', offset: 0.35 }, { scale: '0.96', offset: 0.65 }, { scale: '1' }],
		{ duration: 360, easing: 'ease-out' },
	);
}

function particle(at: Point, className: string, text: string, local = false): HTMLElement | null {
	if (!layer || alive >= MOST_PARTICLES) return null;
	const box = layer.getBoundingClientRect();
	const element = document.createElement('span');
	element.className = className;
	element.textContent = text;
	element.style.left = `${at.x - (local ? 0 : box.left)}px`;
	element.style.top = `${at.y - (local ? 0 : box.top)}px`;
	layer.append(element);
	alive += 1;
	return element;
}

function run(element: HTMLElement, frames: Keyframe[], duration: number, delay = 0): void {
	const animation = element.animate(frames, { duration, delay, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)', fill: 'both' });
	animation.onfinish = () => {
		element.remove();
		alive = Math.max(0, alive - 1);
	};
}
