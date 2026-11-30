import { useState } from 'react';
import { deleteDrawing } from '../app/drawings.ts';
import { useApp } from './app-context.ts';
import { Diner } from './art.tsx';
import { Confirm } from './bits.tsx';

const STEP_NAME = { job: 'building the job', explore: 'exploring', prep: 'back in the kitchen', cook: 'cooking', present: 'presenting', name: 'naming the dish' };

export function Title({ installable, onInstall }: { installable: boolean; onInstall: () => void }) {
	const { data, update, go } = useApp();
	const [dropping, setDropping] = useState(false);
	const { session, restaurant, crew, menu, chalk } = data;

	return (
		<main className="page title">
			<div className="body">
				<div className="title-art">
					<h1 className="logo">
						Today's <span>Specials</span>
					</h1>
					<Diner sign={restaurant.name} />
					{restaurant.tagline && <p className="tagline">“{restaurant.tagline}”</p>}
				</div>

				<div className="stack">
					{session ? (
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
						<button type="button" className="btn" onClick={() => go({ name: 'rules' })}>
							Rules
						</button>
						<button type="button" className="btn" onClick={() => go({ name: 'settings' })}>
							Settings
						</button>
					</div>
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
