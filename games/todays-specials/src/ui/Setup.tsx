/** Session 0: the restaurant and the crew. Then the roll call before a session. */
import { useEffect, useState } from 'react';
import type { Member } from '../core/book.ts';
import { activePlace, closePlace, drawingIds, isBlankMember, isBlankPlace } from '../core/book.ts';
import { deleteDrawing } from '../app/drawings.ts';
import { MAX_PLAYERS, newSession } from '../core/session.ts';
import { callingOf, classOf, cookName, personalityOf, restaurantName, tagline } from '../core/tables.ts';
import { newId, useApp } from './app-context.ts';
import { Confirm, Flipper, Page, PlayingCard, Sheet, useSpark } from './bits.tsx';

export function Restaurant() {
	const { data, saved, setStore, update, go } = useApp();
	const [closing, setClosing] = useState(false);
	const place = activePlace(saved);
	// An empty field arrives with an idea. It is saved only when the crew changes it or moves
	// on, so a restaurant that is opened and left alone still goes away.
	const spark = useSpark();
	const [idea, setIdea] = useState({ name: '', tagline: '' });
	const [touched, setTouched] = useState({ name: false, tagline: false });
	useEffect(() => {
		setIdea({
			name: data.restaurant.name ? '' : restaurantName(spark()),
			tagline: data.restaurant.tagline ? '' : tagline(spark()),
		});
	}, []);
	const shown = (key: 'name' | 'tagline') => (touched[key] || data.restaurant[key] ? data.restaurant[key] : idea[key]);
	const set = (key: 'name' | 'tagline', value: string) => {
		setTouched((t) => ({ ...t, [key]: true }));
		update((d) => ({ ...d, restaurant: { ...d.restaurant, [key]: value } }));
	};
	const onward = () => {
		const restaurant = { name: shown('name'), tagline: shown('tagline') };
		update((d) => ({ ...d, restaurant }));
		go({ name: 'crew' });
	};
	return (
		<Page
			title="Session 0"
			wide
			footer={
				<button type="button" className="btn primary big" onClick={onward}>
					Meet the crew →
				</button>
			}
		>
			<p>Your diner doesn't exist yet. Name it, draw it and hang the sign.</p>
			<div className="cards-grid">
			<section className="note">
				<label htmlFor="r-name">Restaurant name</label>
				<input id="r-name" value={shown('name')} maxLength={40} placeholder="Write your own" onChange={(e) => set('name', e.target.value)} />
				<Flipper reveal label="Flip again" describe="Flip another restaurant name" className="btn" onCard={(c) => set('name', restaurantName(c))} />
			</section>
			<section className="note">
				<label htmlFor="r-tag">Tagline</label>
				<textarea id="r-tag" rows={2} value={shown('tagline')} maxLength={90} placeholder="Write your own" onChange={(e) => set('tagline', e.target.value)} />
				<Flipper reveal label="Flip again" describe="Flip another tagline" className="btn" onCard={(c) => set('tagline', tagline(c))} />
			</section>
			</div>
			<p className="hint">On paper: sketch the front of your restaurant. A sign, a door, a window.</p>
			{!isBlankPlace(place) && (
				<button type="button" className="link close-place" onClick={() => setClosing(true)}>
					Close this restaurant for good
				</button>
			)}
			{closing && (
				<Confirm
					title="Close it for good?"
					text={`${data.restaurant.name || 'This restaurant'} goes, with its crew, Menu, drawings, chalkboard and any session in progress.`}
					yes="Close it"
					onClose={() => setClosing(false)}
					onYes={() => {
						for (const id of drawingIds([place])) void deleteDrawing(id);
						setStore((s) => closePlace(s, place.id));
						go({ name: 'title' });
					}}
				/>
			)}
		</Page>
	);
}

export function Crew() {
	const { data, update, go } = useApp();
	const [editing, setEditing] = useState<string | null>(null);
	const [removing, setRemoving] = useState<Member | null>(null);
	const member = data.crew.find((m) => m.id === editing);
	const patch = (id: string, change: Partial<Member>) => update((d) => ({ ...d, crew: d.crew.map((m) => (m.id === id ? { ...m, ...change } : m)) }));

	const count = data.crew.length;
	const full = count >= MAX_PLAYERS;

	const spark = useSpark();
	// A new cook walks in already dealt: a name and three cards. A crew with its own deck
	// flips the three cards itself.
	const add = () => {
		if (full) return;
		const card = () => (data.settings.ownDeck ? null : spark());
		const m: Member = { id: newId(), name: cookName(spark()), cls: card(), personality: card(), calling: card(), backstory: '' };
		update((d) => ({ ...d, crew: [...d.crew, m] }));
		setEditing(m.id);
	};
	// A card left empty is thrown away, so the crew never fills up with nobodies.
	const close = () => {
		update((d) => ({ ...d, crew: d.crew.filter((m) => m.id !== editing || !isBlankMember(m)) }));
		setEditing(null);
	};

	return (
		<Page
			title="The crew"
			wide
			footer={
				count === 0 ? (
					<button type="button" className="btn primary big" onClick={add}>
						Add the first cook
					</button>
				) : (
					<>
						<button type="button" className="btn primary big" onClick={() => go({ name: data.session ? 'session' : 'start' })}>
							{data.session ? 'Back to your session →' : "Next: who's cooking? →"}
						</button>
						{!full && (
							<button type="button" className="btn big" onClick={add}>
								Add another cook
							</button>
						)}
					</>
				)
			}
		>
			{count === 0 ? (
				<p>Nobody works here yet. Each cook arrives with a name, a class, a personality and a calling. Change whatever you like.</p>
			) : (
				<p role="status">
					<strong>
						{count} of {MAX_PLAYERS} cooks.
					</strong>{' '}
					{full ? 'The kitchen is full.' : 'One is enough to start.'}
				</p>
			)}
			<div className="cards-grid">
				{data.crew.map((m) => (
					<button type="button" key={m.id} className="note member" onClick={() => setEditing(m.id)}>
						<strong>{m.name || 'A cook with no name'}</strong>
						<span>{[m.cls && classOf(m.cls).name, m.personality && personalityOf(m.personality).name, m.calling && callingOf(m.calling).name].filter(Boolean).join(' · ') || 'No cards yet'}</span>
						{m.backstory && <em>{m.backstory}</em>}
					</button>
				))}
			</div>

			{member && (
				<Sheet title="Character card" onClose={close}>
					<label htmlFor="m-name">Name</label>
					<div className="namer">
						<input id="m-name" value={member.name} maxLength={24} placeholder="Flip, or write your own" onChange={(e) => patch(member.id, { name: e.target.value })} />
						<Flipper reveal label="Flip name" className="btn small" onCard={(c) => patch(member.id, { name: cookName(c) })} />
					</div>
					<Trait label="Class" card={member.cls} info={member.cls && classOf(member.cls)} onCard={(c) => patch(member.id, { cls: c })} />
					<Trait label="Personality" card={member.personality} info={member.personality && personalityOf(member.personality)} onCard={(c) => patch(member.id, { personality: c })} />
					<Trait label="Calling" card={member.calling} info={member.calling && callingOf(member.calling)} onCard={(c) => patch(member.id, { calling: c })} />
					<label htmlFor="m-why">Why do you cook? One sentence is enough.</label>
					<textarea id="m-why" rows={3} value={member.backstory} maxLength={220} onChange={(e) => patch(member.id, { backstory: e.target.value })} />
					<p className="hint">On paper: draw yourself.</p>
					<div className="row">
						<button type="button" className="btn primary" onClick={close}>
							Done
						</button>
						<button type="button" className="btn danger" onClick={() => setRemoving(member)}>
							Remove
						</button>
					</div>
				</Sheet>
			)}
			{removing && (
				<Confirm
					title="Remove this cook?"
					text={`${removing.name || 'This cook'} leaves the crew. Dishes on the Menu keep their name.`}
					yes="Remove"
					onClose={() => setRemoving(null)}
					onYes={() => {
						setEditing(null);
						update((d) => ({ ...d, crew: d.crew.filter((m) => m.id !== removing.id) }));
					}}
				/>
			)}
		</Page>
	);
}

function Trait({ label, card, info, onCard }: { label: string; card: Member['cls']; info: { name: string; line: string } | null; onCard: (c: NonNullable<Member['cls']>) => void }) {
	return (
		<section className="trait">
			{card ? <PlayingCard card={card} small /> : <div className="pcard small blank" aria-hidden="true" />}
			<div>
				<h3>
					{label}
					{info && `: ${info.name}`}
				</h3>
				{info && <p>{info.line}</p>}
				<Flipper label={card ? 'Flip again' : 'Flip'} className="btn small" onCard={onCard} />
			</div>
		</section>
	);
}

export function Start() {
	const { data, update, go } = useApp();
	const [names, setNames] = useState<string[]>(() => (data.crew.length ? data.crew.map((m) => m.name) : ['']));
	const rename = (at: number, name: string) => setNames((all) => all.map((n, i) => (i === at ? name : n)));
	const spark = useSpark();
	// Nobody stays nameless: an empty line gets a name to keep or change.
	useEffect(() => setNames(names.map((n) => n || cookName(spark()))), []);
	const another = () => {
		const name = cookName(spark());
		setNames((all) => [...all, name]);
	};
	const begin = () => {
		update((d) => ({ ...d, session: newSession(newId(), names) }));
		go({ name: 'session' });
	};
	return (
		<Page
			title="Who's cooking?"
			footer={
				<button type="button" className="btn primary big" onClick={begin}>
					{names.length === 1 ? 'Cook solo' : `Open the kitchen (${names.length} cooks)`}
				</button>
			}
		>
			<p>One to six cooks. You take turns in this order.</p>
			<ol className="roll">
				{names.map((name, i) => (
					<li key={i}>
						<input aria-label={`Cook ${i + 1}`} value={name} maxLength={24} placeholder={`Cook ${i + 1}`} onChange={(e) => rename(i, e.target.value)} />
						<Flipper reveal label="Flip" describe={`Flip a name for cook ${i + 1}`} className="btn small" onCard={(c) => rename(i, cookName(c))} />
						{names.length > 1 && (
							<button type="button" className="btn small" aria-label={`Remove cook ${i + 1}`} onClick={() => setNames(names.filter((_, j) => j !== i))}>
								✕
							</button>
						)}
					</li>
				))}
			</ol>
			{names.length < MAX_PLAYERS && (
				<button type="button" className="btn" onClick={another}>
					+ Another cook
				</button>
			)}
			{!data.restaurant.name && (
				<p className="hint">
					Your restaurant has no name yet.{' '}
					<button type="button" className="link" onClick={() => go({ name: 'restaurant' })}>
						Do Session 0 first
					</button>
				</p>
			)}
		</Page>
	);
}
