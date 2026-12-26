// One listener gives every link and button its sound. An element can ask for another one with data-sound, or "none".
import { play } from './player.ts';
import { SCORE } from './score.ts';
import type { SoundName } from './score.ts';

export function listenForTaps() {
	document.addEventListener('click', (event) => {
		const target = event.target as Element;
		// A tap on a label also clicks its input. That second click makes the sound.
		if (target.tagName !== 'INPUT' && target.closest('label')) return;
		const control = target.closest('a[href], button, summary, input');
		if (!control) return;
		const asked = control.closest<HTMLElement>('[data-sound]')?.dataset.sound;
		if (asked === 'none') return;
		if (asked && asked in SCORE) play(asked as SoundName);
		else if (!control.matches('[type="search"], [type="text"]')) play(control.matches('a[href^="#/"]') ? 'open' : 'tap');
	});
}

const LETTERS: SoundName[] = ['letter0', 'letter1', 'letter2', 'letter3', 'letter4', 'letter5'];

/** Typing climbs the scale, and deleting walks back down. */
export function playLetter(length: number) {
	const place = length % 10;
	play(LETTERS[place < 6 ? place : 10 - place]);
}
