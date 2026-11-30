/** How to play, settings and the backup file. */
import { useRef, useState } from 'react';
import { getDrawing, replaceDrawings } from '../app/drawings.ts';
import { download } from '../app/poster.ts';
import type { Backup, Settings as SettingsData } from '../core/book.ts';
import { freshSave, makeBackup, readBackup } from '../core/book.ts';
import type { Stroke } from '../core/strokes.ts';
import { useApp } from './app-context.ts';
import { Confirm, Page } from './bits.tsx';

export function Rules() {
	return (
		<Page title="How to play">
			<p>One device, passed around. Nobody is the game master.</p>
			<ol className="steps">
				<li>
					<strong>Job.</strong> Four flips: client, event, location and urgency. The urgency card sets your exploration flips.
				</li>
				<li>
					<strong>Explore.</strong> Each flip is a situation. The group decides what happens. When you find something you can cook, add an ingredient.
				</li>
				<li>
					<strong>Cook.</strong> One card for each ingredient, one cook at a time. 30 seconds to draw your piece, then pass it on.
				</li>
				<li>
					<strong>Present.</strong> Pitch the dish in character. Flip for the client's reaction and tell what happens. It is a punchline, not a score.
				</li>
			</ol>
			<p>Playing alone? Decide everything yourself and draw one ingredient at a time.</p>
			<p>Rather flip real cards? Turn on "My own deck" in Settings.</p>
			<p>
				<a className="link" href="../rules/">
					Read the full rules
				</a>{' '}
				(on the arcade site, needs a network)
			</p>
		</Page>
	);
}

function Toggle({ label, hint, on, onChange }: { label: string; hint: string; on: boolean; onChange: (on: boolean) => void }) {
	return (
		<label className="note toggle">
			<span>
				<strong>{label}</strong>
				<small>{hint}</small>
			</span>
			<input type="checkbox" role="switch" checked={on} onChange={(e) => onChange(e.target.checked)} />
		</label>
	);
}

export function Settings() {
	const { data, update } = useApp();
	const [message, setMessage] = useState('');
	const [loading, setLoading] = useState<Backup | null>(null);
	const [wiping, setWiping] = useState(false);
	const file = useRef<HTMLInputElement>(null);
	const set = (patch: Partial<SettingsData>) => update((d) => ({ ...d, settings: { ...d.settings, ...patch } }));

	const saveBackup = async () => {
		const ids = [...data.menu.map((d) => d.id), ...(data.session ? [data.session.id] : [])];
		const drawings: Record<string, Stroke[]> = {};
		for (const id of ids) drawings[id] = await getDrawing(id);
		const blob = new Blob([JSON.stringify(makeBackup(data, drawings))], { type: 'application/json' });
		download(blob, `todays-specials-backup-${new Date().toISOString().slice(0, 10)}.json`);
		setMessage('Backup saved. Keep the file somewhere safe.');
	};

	const pickBackup = async (picked: File | undefined) => {
		if (!picked) return;
		try {
			setLoading(readBackup(await picked.text()));
			setMessage('');
		} catch (err) {
			setMessage((err as Error).message);
		}
	};

	return (
		<Page title="Settings">
			<Toggle label="My own deck" hint="Flip real cards, then tap the one you got." on={data.settings.ownDeck} onChange={(ownDeck) => set({ ownDeck })} />
			<Toggle label="Calm motion" hint="Stops the floating and flipping." on={data.settings.calm} onChange={(calm) => set({ calm })} />

			<h2>Backup</h2>
			<p>The restaurant, crew, Menu and chalkboard live on this device only. A backup file keeps them safe.</p>
			<div className="row">
				<button type="button" className="btn" onClick={() => void saveBackup()}>
					Save a backup file
				</button>
				<button type="button" className="btn" onClick={() => file.current?.click()}>
					Load a backup file
				</button>
			</div>
			<input
				ref={file}
				type="file"
				accept="application/json,.json"
				hidden
				onChange={(e) => {
					void pickBackup(e.target.files?.[0]);
					e.target.value = '';
				}}
			/>
			<p role="status">{message}</p>

			<h2>Start over</h2>
			<button type="button" className="btn danger" onClick={() => setWiping(true)}>
				Erase everything
			</button>

			{loading && (
				<Confirm
					title="Load this backup?"
					text={`It replaces everything on this device with ${loading.save.restaurant.name || 'the restaurant in the file'}: ${loading.save.menu.length} dishes and ${loading.save.chalk.length} chalkboard lines.`}
					yes="Replace everything"
					onClose={() => setLoading(null)}
					onYes={() => {
						void replaceDrawings(loading.drawings).then(() => {
							update(() => loading.save);
							setMessage('Backup loaded.');
						});
					}}
				/>
			)}
			{wiping && (
				<Confirm
					title="Erase everything?"
					text="Your restaurant, crew, Menu, drawings and chalkboard will be gone for good."
					yes="Erase everything"
					onClose={() => setWiping(false)}
					onYes={() => {
						void replaceDrawings({});
						update(() => freshSave());
						setMessage('Everything is erased.');
					}}
				/>
			)}
		</Page>
	);
}
