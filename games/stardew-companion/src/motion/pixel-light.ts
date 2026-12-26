// Day and night: the new light grows out of the sun or the moon. Its edge is made of big pixels.

const PIXEL = 18;
const FRAMES = 26;
const TIME = 820;

let center = { x: 0, y: 0 };

export function lightFrom(element: Element) {
	const { left, top, width, height } = element.getBoundingClientRect();
	center = { x: left + width / 2, y: top + height / 2 };
}

export function spreadLight() {
	const { innerWidth: width, innerHeight: height } = window;
	const reach = Math.hypot(Math.max(center.x, width - center.x), Math.max(center.y, height - center.y)) + 2 * PIXEL;
	// It starts slowly, as a sunrise does, and each frame is one step.
	const frames = Array.from({ length: FRAMES + 1 }, (_, at) => stairs(reach * (at / FRAMES) ** 1.7));
	document.documentElement.animate({ clipPath: frames }, { duration: TIME, fill: 'both', pseudoElement: '::view-transition-new(root)' });
}

/** A circle as stairs, down the right side and up the left side. */
function stairs(radius: number): string {
	const rows = Math.ceil(radius / PIXEL);
	const right: string[] = [];
	const left: string[] = [];
	for (let row = -rows; row < rows; row++) {
		const middle = (row + 0.5) * PIXEL;
		const half = Math.round(Math.sqrt(Math.max(0, radius ** 2 - middle ** 2)) / PIXEL) * PIXEL;
		const [top, bottom] = [center.y + row * PIXEL, center.y + (row + 1) * PIXEL];
		right.push(`${center.x + half}px ${top}px`, `${center.x + half}px ${bottom}px`);
		left.push(`${center.x - half}px ${top}px`, `${center.x - half}px ${bottom}px`);
	}
	return `polygon(${[...right, ...left.reverse()].join(',') || '0 0'})`;
}
