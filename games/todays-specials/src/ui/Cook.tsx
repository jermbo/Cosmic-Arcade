/** Cooking: pass the device, flip, draw for 30 seconds, pass it on. */
import { useEffect, useRef, useState } from 'react';
import type { Session } from '../core/session.ts';
import { COOK_SECONDS, cookIngredient, cookPlayer, cookTotal, endTurn, flipCook, isSolo } from '../core/session.ts';
import { cookingOf } from '../core/tables.ts';
import { useApp } from './app-context.ts';
import { Flipper, Next, PlayingCard } from './bits.tsx';
import { TapedDown } from './motion.tsx';
import { DrawingView, Sketch, useDrawing } from './Sketch.tsx';

type Phase = 'ready' | 'drawing' | 'time';

export function Cook({ s, paused }: { s: Session; paused: boolean }) {
	const { updateSession } = useApp();
	const [strokes, setStrokes] = useDrawing(s.id);
	// A turn that was cut off (the page closed) starts again from "ready".
	const [phase, setPhase] = useState<Phase>('ready');
	const [left, setLeft] = useState(COOK_SECONDS * 1000);
	const leftRef = useRef(left);
	leftRef.current = left;
	const turn = s.cook.done;
	const total = cookTotal(s);
	const card = s.cook.current;
	const screen = s.canvas === 'screen';

	useEffect(() => {
		setPhase('ready');
		setLeft(COOK_SECONDS * 1000);
	}, [turn]);

	// The clock stops while a sheet covers the page.
	useEffect(() => {
		if (phase !== 'drawing' || paused) return;
		const end = performance.now() + leftRef.current;
		const tick = setInterval(() => {
			const now = Math.max(0, end - performance.now());
			setLeft(now);
			if (now > 0) return;
			setPhase('time');
			navigator.vibrate?.([180, 80, 180]);
		}, 100);
		return () => clearInterval(tick);
	}, [phase, paused]);

	const who = isSolo(s) ? `Ingredient ${turn + 1} of ${total}` : cookPlayer(s);
	const info = card && cookingOf(card);
	const item = cookIngredient(s);
	const seconds = Math.ceil(left / 1000);

	if (!card || !info) {
		return (
			<>
				<div className="body pass">
					<p className="kicker">
						Turn {turn + 1} of {total}
					</p>
					<h2>{isSolo(s) ? who : `Pass it to ${who}`}</h2>
					{item && <p className="ingredient">{item}</p>}
					{screen && strokes && <DrawingView strokes={strokes} label="The dish so far" />}
					{!screen && <p>Hand over the sketchbook.</p>}
				</div>
				<footer className="foot">
					<Flipper key={turn} label="Flip your card" className="btn primary big" onCard={(c) => updateSession((x) => flipCook(x, c))} />
				</footer>
			</>
		);
	}

	const prompt = (
		<div className="prompt">
			<PlayingCard card={card} small />
			<div>
				<p className="kicker">
					{info.kind} · {info.amount}
				</p>
				<p className="big-text">{info.prompt}</p>
				<p className="twist">{info.how}</p>
			</div>
		</div>
	);

	if (phase === 'ready') {
		return (
			<>
				<div className="body">
					<p className="kicker">{who}</p>
					{item && <p className="ingredient">{item}</p>}
					{prompt}
					<p className="hint">The clock starts when you are ready.</p>
				</div>
				<footer className="foot">
					<Next onClick={() => setPhase('drawing')}>Start {COOK_SECONDS} seconds</Next>
				</footer>
			</>
		);
	}

	const clock = (
		<div className={`clock${seconds <= 5 ? ' hurry' : ''}`} role="timer" aria-label={`${seconds} seconds left`}>
			<svg viewBox="0 0 100 100" aria-hidden="true">
				<circle cx="50" cy="50" r="44" />
				<circle className="rest" cx="50" cy="50" r="44" pathLength="100" style={{ strokeDashoffset: 100 - (left / (COOK_SECONDS * 1000)) * 100 }} />
			</svg>
			<strong>{seconds}</strong>
		</div>
	);
	const lastTurn = turn + 1 >= total;
	const next = () => updateSession(endTurn);
	const tape = phase === 'time' && <TapedDown note={lastTurn ? 'All done!' : isSolo(s) ? 'Next one!' : 'Pass it on →'} />;

	return (
		<>
			<div className="body cooking">
				<div className="cook-grid">
				<div className="cook-head">
					{clock}
					<div>
						<p className="kicker">{phase !== 'time' ? `${who} · ${info.amount}` : left > 0 ? 'Done!' : "Time's up"}</p>
						<p>
							{item && <strong className="ingredient">{item}</strong>} <strong>{info.prompt}</strong> {info.how}
						</p>
					</div>
					{phase === 'drawing' && (
						<button type="button" className="btn small" onClick={() => setPhase('time')}>
							Done
						</button>
					)}
				</div>
				{screen && strokes && <Sketch key={turn} strokes={strokes} onChange={setStrokes} locked={phase === 'time'} over={tape} />}
				{!screen && (
					<div className="paper-box">
						<p className="paper-note">{phase === 'time' ? 'Pencils down.' : 'Draw your piece in the sketchbook.'}</p>
						{tape}
					</div>
				)}
				</div>
			</div>
			{phase === 'time' && (
				<footer className="foot">
					<Next onClick={next}>{lastTurn ? 'The dish is done →' : isSolo(s) ? 'Next ingredient →' : `Pass it to ${cookPlayer(s, turn + 1)} →`}</Next>
				</footer>
			)}
		</>
	);
}
