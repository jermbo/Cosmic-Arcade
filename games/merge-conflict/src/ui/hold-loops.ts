import { onIdle } from '@arcade/app-life';

// The office is full of endless loops: people bob, bugs crawl, steam rises. Behind a dialog nobody
// watches them, so they pause until the dialog closes.
//
// This pauses through the Web Animations API, not the CSS play state: app-life pauses and plays
// the same loops when the player goes idle, and after that the browser ignores the CSS play state.

/** True for a running animation that never ends. */
function isRunningLoop(animation: Animation): boolean {
	return animation.playState === 'running' && animation.effect?.getTiming().iterations === Infinity;
}

/**
 * A Svelte attachment: pauses every endless loop inside the element while it is attached, and
 * plays them again when it comes off. Use it as `{@attach covered && holdLoops}`.
 */
export function holdLoops(element: Element): () => void {
	const held = new Set<Animation>();
	const pauseAll = () => {
		for (const animation of element.getAnimations({ subtree: true })) {
			if (!isRunningLoop(animation)) continue;
			animation.pause();
			held.add(animation);
		}
	};
	pauseAll();
	// A touch makes app-life play the loops that it paused for idle. These stay held.
	const offIdle = onIdle((idle) => {
		if (!idle) pauseAll();
	});
	return () => {
		offIdle();
		for (const animation of held) if (animation.playState === 'paused') animation.play();
	};
}
