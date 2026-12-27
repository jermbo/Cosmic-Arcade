// One listener hears every tap. A button or a section sounds by itself. An element with data-sound="none" plays its own cue.
import { cue, tappedAt } from './cues.ts';

export function listenForTaps() {
	document.addEventListener('pointerdown', (event) => tappedAt(event.clientX), { capture: true, passive: true });
	document.addEventListener('click', (event) => {
		const target = event.target as Element;
		// A tap on a label also clicks its input. That second click makes the sound.
		if (target.tagName !== 'INPUT' && target.closest('label')) return;
		const control = target.closest('a[href], button, summary, input');
		if (!control || control.matches('[type="search"], [type="text"]') || control.closest('[data-sound="none"]')) return;
		// The section is still as it was before the tap.
		if (control.matches('summary')) return cue.unfold(!(control.parentElement as HTMLDetailsElement).open);
		if (control.matches('a')) cue.touch();
		else cue.tap();
	});
}
