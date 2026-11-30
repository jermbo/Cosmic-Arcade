/** The session in progress: its top bar, the job card, complications and each step. */
import { useEffect, useState } from 'react';
import type { Card } from '../core/deck.ts';
import type { JobKey, Session as SessionData } from '../core/session.ts';
import { JOB_KEYS, addMissed, cookIngredient, cookPlayer, cookTotal, dropIngredient, exploreLeft, exploreTotal, finishExplore, flipExplore, flipJob, isSolo, leaveIt, nextJobKey, noteJob, renameIngredient, startCooking, startExplore, takeIngredient } from '../core/session.ts';
import { clientName, complicationOf, encounterOf, ingredientName, locationOf, placeName } from '../core/tables.ts';
import { useApp } from './app-context.ts';
import { Flipper, Next, PlayingCard, Sheet, Tally } from './bits.tsx';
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
const NAMERS = { client: clientName, event: null, location: placeName };

function JobStep({ s }: { s: SessionData }) {
	const { updateSession } = useApp();
	const next = nextJobKey(s);
	const shown = JOB_KEYS.filter((k) => s.job.cards[k]);
	return (
		<>
			<div className="body">
				<p>The diner has landed. Order tickets are on the rail.</p>
				<div className="rail">
				{shown.map((key) => (
					<article key={key} className="ticket">
						<PlayingCard card={s.job.cards[key]!} small />
						<div>
							<h2>{JOB_TITLE[key]}</h2>
							<p>{jobText(key, s.job.cards[key]!)}</p>
						</div>
						{key !== 'urgency' && (
							<div className="namer">
								<input aria-label={NOTE_HINT[key]} placeholder={`${NOTE_HINT[key]} (optional)`} value={s.job.notes[key]} maxLength={60} onChange={(e) => updateSession((x) => noteJob(x, key, e.target.value))} />
								{NAMERS[key] && <Flipper reveal label="Flip a name" className="btn small" onCard={(c) => updateSession((x) => noteJob(x, key, NAMERS[key]!(c)))} />}
							</div>
						)}
					</article>
				))}
				</div>
				{/* Keeps the newest ticket in view. */}
				<div key={shown.length} ref={(el) => void (shown.length && el?.scrollIntoView({ block: 'end' }))} />
			</div>
			<footer className="foot">
				{next ? (
					<Flipper label={`Flip: ${JOB_TITLE[next]}`} className="btn primary big" onCard={(c) => updateSession((x) => flipJob(x, c))} />
				) : (
					<Next onClick={() => updateSession(startExplore)}>Step outside and explore →</Next>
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
	// Naming what you got: open only for the card on show.
	const [taking, setTaking] = useState(false);
	const [name, setName] = useState('');
	const answer = (change: (x: SessionData) => SessionData) => {
		setTaking(false);
		setName('');
		updateSession(change);
	};
	const keep = () => answer((x) => takeIngredient(x, name));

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
						<PlayingCard card={current} />
						<div className="encounter-text">
							<p className="kicker">
								{met.kind} · {met.mood}
							</p>
							<p className="big-text">{met.scene}</p>
							<p className="twist">{met.twist}</p>
						</div>
					</article>
				)}
				{current && met && taking && (
					<form
						className="take"
						onSubmit={(event) => {
							event.preventDefault();
							keep();
						}}
					>
						<p className="ask">{met.ask}</p>
						<label htmlFor="got">What did you get?</label>
						<div className="namer">
							<input id="got" value={name} maxLength={40} placeholder="Name it, or leave it blank" onChange={(event) => setName(event.target.value)} />
							<Flipper reveal label="Flip a name" className="btn small" onCard={(card) => setName(ingredientName(card))} />
						</div>
					</form>
				)}
				{!current && used === 0 && (
					<>
						<Landing rank={s.job.cards.location!.rank} sign={data.restaurant.name} caption={placeCaption(s)} />
						<p className="hint">Step out of the diner. Everything you meet lives here. Each flip is one situation.</p>
					</>
				)}
				{!current && used > 0 && (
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
						<Next onClick={() => setTaking(true)}>Got an ingredient</Next>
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
				{!current && left > 0 && <Flipper label={used ? 'Flip the next card' : 'Flip a card'} className="btn primary big" onCard={(card) => updateSession((x) => flipExplore(x, card))} />}
				{!current && left === 0 && <Next onClick={() => updateSession(finishExplore)}>Back to the kitchen →</Next>}
			</footer>
		</>
	);
}

function Prep({ s }: { s: SessionData }) {
	const { updateSession } = useApp();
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
							<button type="button" className="btn small" aria-label={`Take ingredient ${i + 1} out of the bag`} onClick={() => updateSession((x) => dropIngredient(x, i))}>
								✕
							</button>
						</li>
					))}
				</ol>
				<button type="button" className="btn" onClick={() => updateSession(addMissed)}>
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
	const [card, setCard] = useState<Card | null>(null);
	const result = card && complicationOf(card);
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
			<Flipper label={card ? 'Flip again' : 'Flip a card'} onCard={setCard} />
		</Sheet>
	);
}
