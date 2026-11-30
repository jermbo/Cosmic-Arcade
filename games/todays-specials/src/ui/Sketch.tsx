/** The sketchbook: one page that the whole crew draws on. */
import type { ReactNode } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getDrawing, putDrawing } from '../app/drawings.ts';
import type { Stroke, Tool } from '../core/strokes.ts';
import { MARKER_COLORS, PAGE_H, PAGE_W, PENCIL_COLOR, SIZES, TOOLS, drawStroke, drawStrokes } from '../core/strokes.ts';

/** The canvas holds more pixels than the page, so lines stay crisp. */
const SHARP = 1.5;

const sizeCanvas = (canvas: HTMLCanvasElement) => {
	canvas.width = PAGE_W * SHARP;
	canvas.height = PAGE_H * SHARP;
	const ctx = canvas.getContext('2d')!;
	ctx.setTransform(SHARP, 0, 0, SHARP, 0, 0);
	return ctx;
};

/** A stored drawing, and a way to change it. Null while it loads. */
export function useDrawing(id: string) {
	const [loaded, setLoaded] = useState<{ id: string; strokes: Stroke[] } | null>(null);
	useEffect(() => {
		let gone = false;
		void getDrawing(id).then((strokes) => !gone && setLoaded({ id, strokes }));
		return () => {
			gone = true;
		};
	}, [id]);
	const save = useCallback(
		(change: (strokes: Stroke[]) => Stroke[]) =>
			setLoaded((cur) => {
				if (!cur || cur.id !== id) return cur;
				const strokes = change(cur.strokes);
				void putDrawing(id, strokes);
				return { id, strokes };
			}),
		[id],
	);
	return [loaded?.id === id ? loaded.strokes : null, save] as const;
}

export function DrawingView({ strokes, label = 'The dish' }: { strokes: Stroke[]; label?: string }) {
	const ref = useRef<HTMLCanvasElement>(null);
	useEffect(() => drawStrokes(sizeCanvas(ref.current!), strokes), [strokes]);
	return <canvas ref={ref} className="paper" role="img" aria-label={label} />;
}

/** `over` lies on top of the page, such as the tape when time is up. */
export function Sketch({ strokes, onChange, locked, over }: { strokes: Stroke[]; onChange: (change: (s: Stroke[]) => Stroke[]) => void; locked: boolean; over?: ReactNode }) {
	const [tool, setTool] = useState<Tool>('pencil');
	const [color, setColor] = useState(MARKER_COLORS[0]);
	const [sizes, setSizes] = useState<Record<Tool, number>>({ pencil: 1, marker: 1, eraser: 1 });
	// Undo reaches back to the start of this turn only. Other cooks' lines stay.
	const start = useRef(strokes.length);
	const canvas = useRef<HTMLCanvasElement>(null);
	const base = useRef<HTMLCanvasElement | null>(null);
	const live = useRef<{ pointer: number; stroke: Stroke } | null>(null);

	const paint = useCallback(() => {
		const el = canvas.current;
		if (!el || !base.current) return;
		const ctx = el.getContext('2d')!;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, el.width, el.height);
		ctx.drawImage(base.current, 0, 0);
		ctx.setTransform(SHARP, 0, 0, SHARP, 0, 0);
		if (live.current) drawStroke(ctx, live.current.stroke);
	}, []);

	useEffect(() => void sizeCanvas(canvas.current!), []);
	// The finished strokes are drawn once, then copied under the stroke in progress.
	useEffect(() => {
		base.current ??= document.createElement('canvas');
		drawStrokes(sizeCanvas(base.current), strokes);
		paint();
	}, [strokes, paint]);

	const commit = useCallback(() => {
		const done = live.current;
		if (!done) return;
		live.current = null;
		// Painted into the base at once, so the line never blinks.
		const ctx = base.current?.getContext('2d');
		if (ctx) drawStroke(ctx, done.stroke);
		onChange((s) => [...s, done.stroke]);
	}, [onChange]);

	// When time is up, the line in progress counts and the page closes.
	useEffect(() => {
		if (locked) commit();
	}, [locked, commit]);

	const canUndo = strokes.length > start.current;
	const undo = useCallback(() => onChange((s) => (s.length > start.current ? s.slice(0, -1) : s)), [onChange]);
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (locked || e.key.toLowerCase() !== 'z' || !(e.ctrlKey || e.metaKey) || e.shiftKey) return;
			e.preventDefault();
			undo();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [locked, undo]);

	const point = (e: { clientX: number; clientY: number }) => {
		const r = canvas.current!.getBoundingClientRect();
		const to = (n: number) => Math.round(n * 10) / 10;
		return [to(((e.clientX - r.left) / r.width) * PAGE_W), to(((e.clientY - r.top) / r.height) * PAGE_H)];
	};

	return (
		<div className="sketch">
			<div className="sheet-area">
				<div className="sheet-page">
				<canvas
					ref={canvas}
					className={`paper${locked ? ' locked' : ''}`}
					aria-label="The sketchbook page. Draw with a finger, a pen or a mouse."
					onPointerDown={(e) => {
						// One line at a time: a second finger is ignored.
						if (locked || live.current || e.button !== 0) return;
						e.currentTarget.setPointerCapture(e.pointerId);
						live.current = { pointer: e.pointerId, stroke: { tool, color: tool === 'pencil' ? PENCIL_COLOR : color, size: SIZES[tool][sizes[tool]], pts: point(e) } };
						paint();
					}}
					onPointerMove={(e) => {
						const cur = live.current;
						if (!cur || cur.pointer !== e.pointerId) return;
						const [x, y] = point(e);
						const p = cur.stroke.pts;
						if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 2) return;
						p.push(x, y);
						paint();
					}}
					onPointerUp={(e) => live.current?.pointer === e.pointerId && commit()}
					onPointerCancel={(e) => live.current?.pointer === e.pointerId && commit()}
				/>
				{over}
				</div>
			</div>
			{!locked && (
				<div className="tools">
					<div className="row" role="group" aria-label="Tool">
						{TOOLS.map((t) => (
							<button type="button" key={t} className="btn small" aria-pressed={tool === t} onClick={() => setTool(t)}>
								{t[0].toUpperCase() + t.slice(1)}
							</button>
						))}
						<button type="button" className="btn small" disabled={!canUndo} onClick={undo}>
							Undo
						</button>
					</div>
					<div className="row">
						<div className="sizes" role="group" aria-label="Size">
							{SIZES[tool].map((_, i) => (
								<button type="button" key={i} className="dot" aria-pressed={sizes[tool] === i} aria-label={['Thin', 'Medium', 'Thick'][i]} onClick={() => setSizes({ ...sizes, [tool]: i })}>
									<span style={{ width: 6 + i * 6, height: 6 + i * 6 }} />
								</button>
							))}
						</div>
						{tool === 'marker' && (
							<div className="colors" role="group" aria-label="Color">
								{MARKER_COLORS.map((c, i) => (
									<button type="button" key={c} className="swatch" style={{ background: c }} aria-pressed={color === c} aria-label={`Color ${i + 1}`} onClick={() => setColor(c)} />
								))}
							</div>
						)}
					</div>
				</div>
			)}
		</div>
	);
}
