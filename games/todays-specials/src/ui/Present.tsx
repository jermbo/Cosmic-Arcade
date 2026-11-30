/** The pitch, the client's reaction, the name of the dish and what comes after. */
import { useEffect, useState } from 'react';
import { deleteDrawing } from '../app/drawings.ts';
import type { Dish } from '../core/book.ts';
import { finishSession } from '../core/book.ts';
import type { ChalkEntry } from '../core/chalk.ts';
import type { Session } from '../core/session.ts';
import { flipReaction, isSolo, noteReaction, redoReaction, toNaming } from '../core/session.ts';
import { dishName, reactionOf } from '../core/tables.ts';
import { useApp } from './app-context.ts';
import { Flipper, Next, PlayingCard, useSpark } from './bits.tsx';
import { Board } from './Chalkboard.tsx';
import { Unveil } from './motion.tsx';
import { PosterButton } from './Menu.tsx';
import { DrawingView, useDrawing } from './Sketch.tsx';

/** The finished dish. With `unveil`, a cloche lifts off it first. */
function Dishware({ s, unveil }: { s: Session; unveil?: boolean }) {
	const [strokes] = useDrawing(s.id);
	// Only on arrival, and not when the crew comes back to a reaction they have already seen.
	const [covered] = useState(() => !!unveil && !s.reaction);
	const dish = s.canvas === 'paper' ? <p className="paper-note">Hold up the sketchbook.</p> : strokes && <DrawingView strokes={strokes} />;
	return <div className="dish-art">{covered ? <Unveil>{dish}</Unveil> : dish}</div>;
}

export function Present({ s }: { s: Session }) {
	const { data, updateSession } = useApp();
	const spark = useSpark();
	const client = s.job.notes.client || 'your client';
	return (
		<>
			<div className="body">
				<h2>Sell it</h2>
				{!s.reaction && (
					<p>
						{isSolo(s) ? 'Hold up the dish and pitch it' : 'Hold up the dish and pitch it together'} to {client}, in character. Justify every strange thing on the plate.
					</p>
				)}
				{/* The reaction lands before the dish, where everyone can see it at once. */}
				<div className="split">
				{s.reaction && (
					<article className="encounter">
						<div className="card-slot">
							<PlayingCard card={s.reaction} />
							<Flipper label="Flip again" className="btn small" onCard={(c) => updateSession((x) => redoReaction(x, c))} />
						</div>
						<div className="encounter-text">
							<p className="big-text">{reactionOf(s.reaction)}</p>
							<label htmlFor="after">What happened next?</label>
							<textarea id="after" rows={3} maxLength={280} placeholder="Optional. Tell it first, then write it down." value={s.reactionNote} onChange={(e) => updateSession((x) => noteReaction(x, e.target.value))} />
						</div>
					</article>
				)}
				<Dishware s={s} unveil />
				</div>
			</div>
			<footer className="foot">
				{s.reaction ? (
					<Next onClick={() => updateSession(toNaming)}>Name the dish →</Next>
				) : data.settings.ownDeck ? (
					<Flipper label="Flip the client's reaction" className="btn primary big" onCard={(c) => updateSession((x) => flipReaction(x, c))} />
				) : (
					// The pitch comes first: the reaction waits until the crew says it is done.
					<Next
						onClick={() => {
							const card = spark();
							updateSession((x) => flipReaction(x, card));
						}}
					>
						{isSolo(s) ? "That's my pitch →" : "That's our pitch →"}
					</Next>
				)}
			</footer>
		</>
	);
}

export function Naming({ s }: { s: Session }) {
	const { data, update, go } = useApp();
	const [name, setName] = useState('');
	const spark = useSpark();
	// A name is ready on arrival, to keep, flip again or replace.
	useEffect(() => setName(dishName(spark())), []);
	const finish = (keep: boolean) => {
		const result = finishSession(data, name, keep);
		if (!result) return;
		update(() => result.data);
		go({ name: 'done', dish: result.dish, entry: result.entry, kept: keep });
	};
	return (
		<>
			<div className="body">
				<h2>What's it called?</h2>
				{s.reaction && <p className="twist">{reactionOf(s.reaction)}</p>}
				<div className="split">
					<Dishware s={s} />
					<div className="stack">
						<section className="note">
							<label htmlFor="dish-name">Dish name</label>
							<input id="dish-name" value={name} maxLength={48} placeholder="The Unnamed Dish" onChange={(e) => setName(e.target.value)} />
							<Flipper reveal label="Flip again" className="btn" onCard={(c) => setName(dishName(c))} />
						</section>
						<p>Did the group love it? Then it goes on the Menu.</p>
					</div>
				</div>
			</div>
			<footer className="foot">
				<button type="button" className="btn primary big" onClick={() => finish(true)}>
					Add it to the Menu
				</button>
				<button type="button" className="btn" onClick={() => finish(false)}>
					Leave it off the Menu
				</button>
			</footer>
		</>
	);
}

export function Done({ dish, entry, kept }: { dish: Dish; entry: ChalkEntry; kept: boolean }) {
	const { data, go } = useApp();
	const leave = (to: 'home' | 'chalk') => {
		// A dish that stays off the Menu leaves no drawing behind.
		if (!kept) void deleteDrawing(dish.id);
		go({ name: to });
	};
	return (
		<main className="page">
			<div className="body">
				<h1>{dish.name}</h1>
				<p>{kept ? 'It is on the Menu now.' : 'It stays off the Menu. Make a poster now if you want to keep it.'}</p>
				<PosterButton dish={dish} />
				<h2>The diner moves on</h2>
				<p>Something new is on the chalkboard.</p>
				<Board entries={[entry]} sessions={data.history.length} />
			</div>
			<footer className="foot">
				<button type="button" className="btn primary big" onClick={() => leave('home')}>
					Back to the diner
				</button>
				<button type="button" className="btn" onClick={() => leave('chalk')}>
					See the whole chalkboard
				</button>
			</footer>
		</main>
	);
}
