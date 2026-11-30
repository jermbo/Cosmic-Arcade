/** The session in progress: its top bar, the job card, complications and each step. */
import { useEffect, useState } from 'react';
import type { Card } from '../core/deck.ts';
import type { JobKey, Session as SessionData } from '../core/session.ts';
import { JOB_KEYS, addMissed, cookIngredient, cookPlayer, cookTotal, dropIngredient, exploreLeft, exploreTotal, finishExplore, flipExplore, flipJob, isSolo, leaveIt, nextJobKey, noteJob, redoExplore, redoJob, renameIngredient, startCooking, startExplore, takeIngredient } from '../core/session.ts';
import { clientName, complicationOf, encounterOf, ingredientName, locationOf, placeName } from '../core/tables.ts';
import { useApp } from './app-context.ts';
import { Flipper, Next, PlayingCard, Sheet, Tally, useAutoFlip, useSpark } from './bits.tsx';
import { Cook } from './Cook.tsx';
import { JobCard, jobText } from './JobCard.tsx';
import { Landing } from './motion.tsx';
import { Naming, Present } from './Present.tsx';

const TABS = [
	{ label: 'Job', steps: ['job'] },
	{ label: 'Explore', steps: ['explore'] },
	{ label: 'Cook', steps: ['prep', 'cook'] },
	{ label: 'Present', steps: ['present', 'name'] },
];

/** Keeps the screen awake while the device sits on the table. */
function useAwake() {
	useEffect(() => {
		let lock: WakeLockSentinel | null = null;
		let gone = false;
		const ask = async () => {
			if (document.visibilityState !== 'visible') return;
			try {
				lock = (await navigator.wakeLock?.request('screen')) ?? null;
				if (gone) void lock?.release();
			} catch {
				// Not allowed here. The screen sleeps as usual.
			}
		};
		void ask();
		document.addEventListener('visibilitychange', ask);
		return () => {
			gone = true;
			document.removeEventListener('visibilitychange', ask);
			void lock?.release().catch(() => {});
		};
	}, []);
}

export function Session() {
	const { data, back } = useApp();
	const [open, setOpen] = useState<'job' | 'oops' | null>(null);
	useAwake();
	const s = data.session;
	if (!s) return null;

	return (
		<main className={`page session step-${s.step}`}>
			<header className="top">
				<button type="button" className="btn small" onClick={back} aria-label="Back to the diner. The session is saved.">
					←
				</button>
				<ol className="tabs">
					{TABS.map((t) => (
						<li key={t.label} aria-current={t.steps.includes(s.step) ? 'step' : undefined}>
							{t.label}
						</li>
					))}
				</ol>
			</header>
			<div className="helpers">
				{s.step !== 'job' && (
					<button type="button" className="btn small job-btn" onClick={() => setOpen('job')}>
						Job card
					</button>
				)}
				<button type="button" className="btn small" onClick={() => setOpen('oops')}>
					Something went sideways
				</button>
			</div>
			{s.step === 'job' && <JobStep s={s} />}
			{s.step === 'explore' && <Explore s={s} />}
			{s.step === 'prep' && <Prep s={s} />}
			{s.step === 'cook' && <Cook s={s} paused={open !== null} />}
			{s.step === 'present' && <Present s={s} />}
			{s.step === 'name' && <Naming s={s} />}
			{/* With room to spare, the job card stays on the table. */}
			{s.step !== 'job' && (
				<aside className="side" aria-label="Job card">
					<h2>Job card</h2>
					<JobCard job={s.job} />
				</aside>
			)}

			{open === 'job' && (
				<Sheet title="Job card" onClose={() => setOpen(null)}>
					<JobCard job={s.job} />
				</Sheet>
			)}
			{open === 'oops' && <Complication onClose={() => setOpen(null)} />}
		</main>
	);
}

const JOB_TITLE: Record<JobKey, string> = { client: "Who's hiring?", event: "What's the occasion?", location: 'Where are you?', urgency: 'How much time?' };
const NOTE_HINT = { client: 'Give the client a name', event: 'The occasion, in your words', location: 'Give the place a name' };

/** The job lines that take a name, and the table that gives one. */
const NAMERS: Partial<Record<JobKey, (card: Card) => string>> = { client: clientName, location: placeName };

/** The four job cards are dealt by themselves, one after another. */
function JobStep({ s }: { s: SessionData }) {
	const { data, updateSession } = useApp();
	const spark = useSpark();
	const next = nextJobKey(s);
	const shown = JOB_KEYS.filter((k) => s.job.cards[k]);
	// A new client or place arrives with a name, ready to keep or change.
	const deal = (card: Card) => {
		const key = next!;
		updateSession((x) => flipJob(x, card));
		const namer = NAMERS[key];
		if (!namer || key === 'urgency' || s.job.notes[key]) return;
		const name = namer(spark());
		updateSession((x) => noteJob(x, key, name));
	};
	useAutoFlip(next && `job:${next}`, deal, shown.length ? 750 : 250);

	return (
		<>
			<div className="body">
				<p>The diner has landed. Order tickets are on the rail. Flip any card again, or change a name.</p>
				<div className="rail">
					{shown.map((key) => (
						<article key={key} className="ticket">
							<div className="card-slot">
								<PlayingCard card={s.job.cards[key]!} small />
								<Flipper label="Flip again" describe={`Flip another card for: ${JOB_TITLE[key]}`} className="btn small" onCard={(c) => updateSession((x) => redoJob(x, key, c))} />
							</div>
							<div>
								<h2>{JOB_TITLE[key]}</h2>
								<p>{jobText(key, s.job.cards[key]!)}</p>
							</div>
							{key !== 'urgency' && (
								<div className="namer">
									<input aria-label={NOTE_HINT[key]} placeholder={`${NOTE_HINT[key]} (optional)`} value={s.job.notes[key]} maxLength={60} onChange={(e) => updateSession((x) => noteJob(x, key, e.target.value))} />
									{NAMERS[key] && <Flipper reveal label="Flip name" className="btn small" onCard={(c) => updateSession((x) => noteJob(x, key, NAMERS[key]!(c)))} />}
								</div>
							)}
						</article>
					))}
				</div>
				{/* Keeps the newest ticket in view. */}
				<div key={shown.length} ref={(el) => void (shown.length && el?.scrollIntoView({ block: 'end' }))} />
			</div>
			<footer className="foot">
				{!next ? (
					<Next onClick={() => updateSession(startExplore)}>Step outside and explore →</Next>
				) : data.settings.ownDeck ? (
					<Flipper label={`Flip: ${JOB_TITLE[next]}`} className="btn primary big" onCard={deal} />
				) : (
					<p className="dealing" role="status">
						Dealing the job…
					</p>
				)}
			</footer>
		</>
	);
}

/** The place on the job card: the name the crew gave it, or the card's first words. */
function placeCaption(s: SessionData) {
	const name = s.job.notes.location.trim();
	if (name) return `${name.charAt(0).toUpperCase()}${name.slice(1)}.`;
	return `${locationOf(s.job.cards.location!).split('.')[0]}.`;
}

/** What the crew has gathered so far. */
function Bag({ found }: { found: string[] }) {
	if (!found.length) return <p className="hint">Your bag is empty so far.</p>;
	return (
		<ul className="bag" aria-label="In your bag">
			{found.map((name, i) => (
				<li key={i}>{name || `Ingredient ${i + 1}`}</li>
			))}
		</ul>
	);
}

/** One card at a time: see what is there, then say whether you got something to cook. */
function Explore({ s }: { s: SessionData }) {
	const { data, updateSession } = useApp();
	const left = exploreLeft(s);
	const { current, found, used } = s.explore;
	const met = current && encounterOf(current);
	// Naming what you got: open only for the card on show. A name is ready before anyone asks.
	const [taking, setTaking] = useState(false);
	const [idea, setIdea] = useState<{ name: string; card: Card } | null>(null);
	const spark = useSpark();
	const suggest = (card: Card) => setIdea({ card, name: ingredientName(card) });
	const take = () => {
		// Coming back from the card keeps the name that was there.
		if (!idea) suggest(spark());
		setTaking(true);
	};
	const answer = (change: (x: SessionData) => SessionData) => {
		setTaking(false);
		setIdea(null);
		updateSession(change);
	};
	const keep = () => answer((x) => takeIngredient(x, idea?.name ?? ''));

	// The first flip waits for the crew to take in the place. After that, cards follow answers.
	const [looking, setLooking] = useState(false);
	const waiting = !current && left > 0;
	const begun = used > 0 || looking;
	const own = data.settings.ownDeck;
	useAutoFlip(waiting && begun ? `explore:${used}` : null, (card) => updateSession((x) => flipExplore(x, card)));

	return (
		<>
			<div className="body">
				<div className="status">
					<Tally total={exploreTotal(s)} used={used} />
					<p>
						<strong>{left}</strong> {left === 1 ? 'flip' : 'flips'} left
						{used > 0 && <small>{found.length} in the bag</small>}
					</p>
				</div>
				{current && met && !taking && (
					<article className="encounter" key={used}>
						<div className="card-slot">
							<PlayingCard card={current} />
							<Flipper
								label="Flip again"
								className="btn small"
								onCard={(card) => {
									// A new card, so a new idea for what it gave.
									setIdea(null);
									updateSession((x) => redoExplore(x, card));
								}}
							/>
						</div>
						<div className="encounter-text">
							<p className="kicker">
								{met.kind} · {met.mood}
							</p>
							<p className="big-text">{met.scene}</p>
							<p className="twist">{met.twist}</p>
						</div>
					</article>
				)}
				{current && met && taking && idea && (
					<form
						className="take"
						onSubmit={(event) => {
							event.preventDefault();
							keep();
						}}
					>
						<p className="ask">{met.ask}</p>
						<label htmlFor="got">You got</label>
						{/* The card that gave the name, until the crew writes their own. */}
						{idea.name === ingredientName(idea.card) && <PlayingCard card={idea.card} small />}
						<div className="namer">
							<input id="got" value={idea.name} maxLength={40} placeholder="Name it, or leave it blank" onChange={(event) => setIdea({ ...idea, name: event.target.value })} />
							<Flipper label="Flip again" className="btn small" onCard={suggest} />
						</div>
						<p className="hint">Keep it, flip again or write your own.</p>
					</form>
				)}
				{!current && used === 0 && (
					<>
						<Landing rank={s.job.cards.location!.rank} sign={data.restaurant.name} caption={placeCaption(s)} />
						<p className="hint">Step out of the diner. Everything you meet lives here. Each flip is one situation.</p>
					</>
				)}
				{!current && used > 0 && (left === 0 || own) && (
					<section className="bag-view">
						<h2>In your bag</h2>
						<Bag found={found} />
						<p className="hint">{left ? 'Flip when you are ready for what comes next.' : 'That was the last flip.'}</p>
					</section>
				)}
			</div>
			<footer className={current ? 'foot choice' : 'foot'}>
				{current && met && !taking && (
					<>
						{/* The question sits with its two answers, always in view. */}
						<p className="ask" key={used}>
							{met.ask}
						</p>
						<Next onClick={take}>Got an ingredient</Next>
						<Next className="btn big" onClick={() => answer(leaveIt)}>
							Nothing here
						</Next>
					</>
				)}
				{current && taking && (
					<>
						<Next onClick={keep}>Put it in the bag</Next>
						<button type="button" className="btn big" onClick={() => setTaking(false)}>
							Back to the card
						</button>
					</>
				)}
				{waiting && own && <Flipper label={used ? 'Flip the next card' : 'Flip a card'} className="btn primary big" onCard={(card) => updateSession((x) => flipExplore(x, card))} />}
				{waiting && !own && !begun && <Next onClick={() => setLooking(true)}>Look around →</Next>}
				{waiting && !own && begun && (
					<p className="dealing" role="status">
						Dealing the next card…
					</p>
				)}
				{!current && left === 0 && <Next onClick={() => updateSession(finishExplore)}>Back to the kitchen →</Next>}
			</footer>
		</>
	);
}

function Prep({ s }: { s: SessionData }) {
	const { updateSession } = useApp();
	const spark = useSpark();
	const total = cookTotal(s);
	const { found } = s.explore;
	return (
		<>
			<div className="body">
				<h2>Time to cook</h2>
				<p>
					{found.length === 0 ? 'You found nothing. You still get one cooking card, so there is a dish.' : `${found.length} ${found.length === 1 ? 'ingredient' : 'ingredients'}, so ${total} cooking ${total === 1 ? 'card' : 'cards'}.`}{' '}
					Each card is 30 seconds of drawing.
				</p>
				<ol className="roll">
					{found.map((name, i) => (
						<li key={i}>
							<input aria-label={`Ingredient ${i + 1}`} value={name} maxLength={40} placeholder={`Ingredient ${i + 1}`} onChange={(event) => updateSession((x) => renameIngredient(x, i, event.target.value))} />
							<Flipper label="Flip" describe={`Flip another name for ingredient ${i + 1}`} className="btn small" onCard={(card) => updateSession((x) => renameIngredient(x, i, ingredientName(card)))} />
							<button type="button" className="btn small" aria-label={`Take ingredient ${i + 1} out of the bag`} onClick={() => updateSession((x) => dropIngredient(x, i))}>
								✕
							</button>
						</li>
					))}
				</ol>
				<button
					type="button"
					className="btn"
					onClick={() => {
						const name = ingredientName(spark());
						updateSession((x) => addMissed(x, name));
					}}
				>
					+ One we missed
				</button>
				{!isSolo(s) && (
					<>
						<h3>Turn order</h3>
						<ol className="order">
							{Array.from({ length: total }, (_, i) => (
								<li key={i}>
									{cookPlayer(s, i)}
									{cookIngredient(s, i) && `: ${cookIngredient(s, i)}`}
								</li>
							))}
						</ol>
					</>
				)}
				<h3>Where do you draw?</h3>
			</div>
			<footer className="foot">
				<button type="button" className="btn primary big" onClick={() => updateSession((x) => startCooking(x, 'screen'))}>
					Draw on this screen
				</button>
				<button type="button" className="btn big" onClick={() => updateSession((x) => startCooking(x, 'paper'))}>
					Draw on paper
				</button>
			</footer>
		</>
	);
}

function Complication({ onClose }: { onClose: () => void }) {
	const { data } = useApp();
	const spark = useSpark();
	const [card, setCard] = useState<Card | null>(null);
	const result = card && complicationOf(card);
	useEffect(() => {
		if (!data.settings.ownDeck) setCard(spark());
		// Once, when the sheet opens.
	}, []);
	return (
		<Sheet title="Something went sideways" onClose={onClose}>
			{card && result ? (
				<div className="encounter">
					<PlayingCard card={card} />
					<div className="encounter-text">
						<p className="kicker">{result.kind}</p>
						<p className="big-text">{result.text}</p>
					</div>
				</div>
			) : (
				<p>Let the universe decide what goes wrong.</p>
			)}
			<div className="row">
				{card && <Next onClick={onClose}>This happens</Next>}
				<Flipper label={card ? 'Flip again' : 'Flip a card'} className={card ? 'btn big' : 'btn primary big'} onCard={setCard} />
			</div>
		</Sheet>
	);
}
