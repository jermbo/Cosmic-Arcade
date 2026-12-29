// The two kinds of handles, for the plan and for the 3D view.
// White and round with four arrows: it moves what is there. Green and square with a plus: it adds something.
export const HANDLE_COLORS = { change: '#ffffff', add: '#c8f03c', edge: '#14180f' };
const { change: WHITE, add: GREEN, edge: DARK } = HANDLE_COLORS;

export function paintMove(context: CanvasRenderingContext2D, x: number, y: number, radius: number, ring: string | null = null) {
	context.beginPath();
	context.arc(x, y, radius, 0, Math.PI * 2);
	context.fillStyle = WHITE;
	context.fill();
	context.lineWidth = radius * 0.16;
	context.strokeStyle = DARK;
	context.stroke();
	if (ring) {
		context.beginPath();
		context.arc(x, y, radius * 1.16, 0, Math.PI * 2);
		context.lineWidth = radius * 0.24;
		context.strokeStyle = ring;
		context.stroke();
	}
	context.beginPath();
	const [arm, head] = [radius * 0.68, radius * 0.24];
	for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
		const [endX, endY] = [x + dx * arm, y + dy * arm];
		context.moveTo(x, y);
		context.lineTo(endX, endY);
		for (const side of [-1, 1]) {
			context.moveTo(endX, endY);
			context.lineTo(endX - dx * head + dy * head * side, endY - dy * head + dx * head * side);
		}
	}
	context.lineWidth = radius * 0.15;
	context.lineCap = context.lineJoin = 'round';
	context.strokeStyle = DARK;
	context.stroke();
}

export function paintPlus(context: CanvasRenderingContext2D, x: number, y: number, radius: number) {
	context.beginPath();
	context.roundRect(x - radius, y - radius, radius * 2, radius * 2, radius * 0.4);
	context.fillStyle = GREEN;
	context.fill();
	context.lineWidth = radius * 0.16;
	context.strokeStyle = DARK;
	context.stroke();
	context.beginPath();
	const arm = radius * 0.55;
	context.moveTo(x - arm, y);
	context.lineTo(x + arm, y);
	context.moveTo(x, y - arm);
	context.lineTo(x, y + arm);
	context.lineWidth = radius * 0.3;
	context.lineCap = 'round';
	context.stroke();
}
