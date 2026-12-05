/** The pages of the book, in order. Each page is drawn by BookPage.svelte, by its key. */
import type { PartId } from './parts.ts';

export interface BookPage {
	key: string;
	group: 'book' | 'cut';
	part: PartId;
	/** The chapter that starts on this page, for the contents. */
	opens?: string;
}

export type Contents = { title: string; page: number }[];

export function bookPages(): BookPage[] {
	const book = (key: string, part: PartId, opens?: string): BookPage => ({ key, group: 'book', part, opens });
	const cut = (key: string, opens?: string): BookPage => ({ key, group: 'cut', part: 'cut', opens });

	return [
		book('cover', 'start'),
		book('inside', 'start'),
		book('map', 'start', 'A session at a glance'),
		book('welcome', 'world', 'Welcome'),
		book('diner', 'world'),
		book('seeds', 'world'),

		book('zero', 'crew', 'Session 0'),
		book('hang', 'crew'),
		book('crew', 'crew', 'Your crew'),
		book('personality', 'crew'),
		book('calling', 'crew'),

		book('job', 'job', 'The job'),
		book('client', 'job'),
		book('event', 'job'),
		book('location', 'job'),
		book('job-names', 'job'),

		book('explore', 'explore', 'Explore'),
		book('red-1', 'explore'),
		book('red-2', 'explore'),
		book('black-1', 'explore'),
		book('black-2', 'explore'),
		book('ingredients', 'explore'),

		book('cook', 'cook', 'Cook'),
		book('cook-red', 'cook'),
		book('cook-black', 'cook'),

		book('present', 'present', 'Present'),
		book('extras', 'extras', 'Extras'),
		book('sideways', 'extras'),
		book('worlds', 'extras'),

		cut('job-cards', 'Cards to cut out'),
		cut('cook-cards'),
		cut('house'),
		cut('dish'),
	];
}

/** The title of each chapter in the contents, with the page that it starts on. */
export function contentsOf(pages: BookPage[]): Contents {
	const named = pages.flatMap((p, i) => (p.opens ? [{ title: p.opens, page: i + 1 }] : []));
	return [...named, { title: 'Pocket guide, folds from one sheet', page: pages.length + 1 }];
}
