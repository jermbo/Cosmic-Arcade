/** Settings and the backup file. */
import { useRef, useState } from 'react';
import { getDrawing, replaceDrawings } from '../app/drawings.ts';
import { download } from '../app/poster.ts';
import type { Backup, Settings as SettingsData } from '../core/book.ts';
import { drawingIds, freshStore, makeBackup, readBackup } from '../core/book.ts';
import type { Stroke } from '../core/strokes.ts';
import { useApp } from './app-context.ts';
import { Confirm, Page } from './bits.tsx';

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
	const { data, saved, setStore, update } = useApp();
	const [message, setMessage] = useState('');
	const [loading, setLoading] = useState<Backup | null>(null);
	const [wiping, setWiping] = useState(false);
	const file = useRef<HTMLInputElement>(null);
	const set = (patch: Partial<SettingsData>) => update((d) => ({ ...d, settings: { ...d.settings, ...patch } }));

	const saveBackup = async () => {
		const drawings: Record<string, Stroke[]> = {};
		for (const id of drawingIds(saved.places)) drawings[id] = await getDrawing(id);
		const blob = new Blob([JSON.stringify(makeBackup(saved, drawings))], { type: 'application/json' });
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
			<p>Your restaurants, with their crews, Menus and chalkboards, live on this device only. A backup file keeps them safe.</p>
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
					text={`It replaces everything on this device with the file's ${loading.save.places.length === 1 ? 'restaurant' : 'restaurants'}: ${loading.save.places.map((p) => p.restaurant.name || 'one with no name').join(', ')}.`}
					yes="Replace everything"
					onClose={() => setLoading(null)}
					onYes={() => {
						void replaceDrawings(loading.drawings).then(() => {
							setStore(() => loading.save);
							setMessage('Backup loaded.');
						});
					}}
				/>
			)}
			{wiping && (
				<Confirm
					title="Erase everything?"
					text="Every restaurant, with its crew, Menu, drawings and chalkboard, will be gone for good."
					yes="Erase everything"
					onClose={() => setWiping(false)}
					onYes={() => {
						void replaceDrawings({});
						setStore(() => freshStore());
						setMessage('Everything is erased.');
					}}
				/>
			)}
		</Page>
	);
}
