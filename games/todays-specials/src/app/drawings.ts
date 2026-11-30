/**
 * Screen drawings, in IndexedDB, one list of strokes for each session id.
 * They are too big for localStorage. Where IndexedDB is blocked, they last until the page closes.
 */
import type { Stroke } from '../core/strokes.ts';

const NAME = 'todays-specials';
const STORE = 'drawings';

const memory = new Map<string, Stroke[]>();
let opening: Promise<IDBDatabase | null> | null = null;

function open() {
	opening ??= new Promise<IDBDatabase | null>((resolve) => {
		try {
			const request = indexedDB.open(NAME, 1);
			request.onupgradeneeded = () => request.result.createObjectStore(STORE);
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => resolve(null);
		} catch {
			resolve(null);
		}
	});
	return opening;
}

/** Runs one request. Resolves to undefined when storage is blocked or fails. */
async function run<T>(mode: IDBTransactionMode, make: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
	const db = await open();
	if (!db) return undefined;
	return new Promise((resolve) => {
		try {
			const tx = db.transaction(STORE, mode);
			const request = make(tx.objectStore(STORE));
			tx.oncomplete = () => resolve(request.result);
			tx.onabort = tx.onerror = () => resolve(undefined);
		} catch {
			resolve(undefined);
		}
	});
}

export async function getDrawing(id: string): Promise<Stroke[]> {
	return memory.get(id) ?? ((await run('readonly', (s) => s.get(id))) as Stroke[] | undefined) ?? [];
}

export async function putDrawing(id: string, strokes: Stroke[]) {
	memory.set(id, strokes);
	await run('readwrite', (s) => s.put(strokes, id));
}

export async function deleteDrawing(id: string) {
	memory.delete(id);
	await run('readwrite', (s) => s.delete(id));
}

/** Throws away every drawing and keeps these. */
export async function replaceDrawings(drawings: Record<string, Stroke[]>) {
	memory.clear();
	await run('readwrite', (s) => s.clear());
	for (const [id, strokes] of Object.entries(drawings)) await putDrawing(id, strokes);
}
