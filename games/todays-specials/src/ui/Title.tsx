/** The front door: your restaurants. And the home screen of one restaurant. */
import type { ReactNode } from 'react';
import { useState } from 'react';
import { deleteDrawing } from '../app/drawings.ts';
import type { Place } from '../core/book.ts';
import { MAX_PLACES, openPlace, switchPlace } from '../core/book.ts';
import { newId, useApp } from './app-context.ts';
import { Diner } from './art.tsx';
import { Confirm } from './bits.tsx';

const STEP_NAME = { job: 'building the job', explore: 'exploring', prep: 'back in the kitchen', cook: 'cooking', present: 'presenting', name: 'naming the dish' };

interface InstallProps {
	installable: boolean;
	onInstall: () => void;
}

/** Opens a new restaurant and starts its Session 0. */
function useOpenNew() {
	const { setStore, go } = useApp();
	return () => {
		// By way of the front door, so Back leads there from the new restaurant.
		go({ name: 'title' });
		setStore((s) => openPlace(s, newId()));
		go({ name: 'restaurant' });
	};
}

function Front({ sign, tagline, top, installable, onInstall, children }: InstallProps & { sign: string; tagline?: string; top?: ReactNode; children: ReactNode }) {
	return (
		<div className="body">
			{top}
			<div className="title-art">
				<h1 className="logo">
					Today's <span>Specials</span>
				</h1>
				<Diner sign={sign} />
				{tagline && <p className="tagline">“{tagline}”</p>}
			</div>
			<div className="stack">
				{children}
				{installable && (
					<button type="button" className="btn" onClick={onInstall}>
						Install the app
					</button>
				)}
				<a className="link" href="../">
					Back to the game page
				</a>
			</div>
		</div>
	);
}

function Basics() {
	const { go } = useApp();
	return (
		<>
			<button type="button" className="btn" onClick={() => go({ name: 'rules' })}>
				Rules
			</button>
			<button type="button" className="btn" onClick={() => go({ name: 'settings' })}>
				Settings
			</button>
		</>
	);
}

/** Where a restaurant stands, in a line. */
function standing(place: Place) {
	const { session, history, menu } = place;
	if (session) return `Paused while ${STEP_NAME[session.step]}: ${session.players.join(', ')}`;
	if (history.length) return `Ready for a job. ${menu.length} on the Menu.`;
	return 'Ready for the first job.';
}

export function Lobby(install: InstallProps) {
	const { saved, setStore, go } = useApp();
	const openNew = useOpenNew();
	return (
		<main className="page title lobby">
			<Front sign="" {...install}>
				<h2>Your restaurants</h2>
				<ul className="places">
					{saved.places.map((place) => (
						<li key={place.id}>
							<button
								type="button"
								className={`note place${place.session ? ' paused' : ''}`}
								onClick={() => {
									setStore((s) => switchPlace(s, place.id));
									go({ name: 'home' });
								}}
							>
								<strong>{place.restaurant.name || 'A restaurant with no name'}</strong>
								<span>{standing(place)}</span>
							</button>
						</li>
					))}
				</ul>
				{saved.places.length < MAX_PLACES ? (
					<button type="button" className="btn" onClick={openNew}>
						Open a new restaurant
					</button>
				) : (
					<p className="hint">{MAX_PLACES} restaurants is the most this device keeps.</p>
				)}
				<div className="grid2">
					<Basics />
				</div>
			</Front>
		</main>
	);
}

export function Home(install: InstallProps) {
	const { data, saved, update, go } = useApp();
	const openNew = useOpenNew();
	const [dropping, setDropping] = useState(false);
	const { session, restaurant, crew, menu, chalk, history } = data;
	const only = saved.places.length === 1;
	// Nothing here yet: lead to Session 0, and keep the empty rooms out of the way.
	const isNew = !session && !restaurant.name && !crew.length && !history.length;

	return (
		<main className="page title">
			<Front
				sign={restaurant.name}
				tagline={restaurant.tagline}
				top={
					!only && (
						<div className="switcher">
							<button type="button" className="btn small" onClick={() => go({ name: 'title' })}>
								← All restaurants
							</button>
						</div>
					)
				}
				{...install}
			>
				{isNew ? (
					<>
						<button type="button" className="btn primary big" onClick={() => go({ name: 'restaurant' })}>
							Start with Session 0
						</button>
						<p className="hint">Name your restaurant and meet your crew. It takes a few minutes.</p>
						<button type="button" className="link" onClick={() => go({ name: 'start' })}>
							Skip and play now
						</button>
					</>
				) : session ? (
					<>
						<button type="button" className="btn primary big" onClick={() => go({ name: 'session' })}>
							Continue: {STEP_NAME[session.step]}
						</button>
						<button type="button" className="btn" onClick={() => setDropping(true)}>
							Throw this session away
						</button>
					</>
				) : (
					<button type="button" className="btn primary big" onClick={() => go({ name: 'start' })}>
						New session
					</button>
				)}
				<div className="grid2">
					{!isNew && (
						<>
							<button type="button" className="btn" onClick={() => go({ name: 'restaurant' })}>
								{restaurant.name ? 'Restaurant' : 'Session 0'}
							</button>
							<button type="button" className="btn" onClick={() => go({ name: 'crew' })}>
								Crew{crew.length ? ` (${crew.length})` : ''}
							</button>
							<button type="button" className="btn" onClick={() => go({ name: 'menu' })}>
								The Menu{menu.length ? ` (${menu.length})` : ''}
							</button>
							<button type="button" className="btn board-btn" onClick={() => go({ name: 'chalk' })}>
								Chalkboard{chalk.length ? ` (${chalk.length})` : ''}
							</button>
						</>
					)}
					<Basics />
				</div>
				{only && !isNew && (
					<button type="button" className="btn" onClick={openNew}>
						Open another restaurant
					</button>
				)}
			</Front>
			{dropping && session && (
				<Confirm
					title="Throw it away?"
					text="The session in progress and its drawing will be gone."
					yes="Throw it away"
					onClose={() => setDropping(false)}
					onYes={() => {
						void deleteDrawing(session.id);
						update((d) => ({ ...d, session: null }));
					}}
				/>
			)}
		</main>
	);
}
