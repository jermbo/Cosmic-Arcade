/** Reads a gamepad and turns its buttons into the same commands as the keys. */
export type PadCommand = 'up' | 'down' | 'left' | 'right' | 'turnLeft' | 'turnRight' | 'confirm' | 'back' | 'third' | 'fourth' | 'pause' | 'fold';

/** Places in the standard button list. */
const BUTTONS: Record<number, PadCommand> = {
	0: 'confirm', 1: 'back', 2: 'third', 3: 'fourth', 4: 'turnLeft', 5: 'turnRight', 8: 'fold', 9: 'pause', 12: 'up', 13: 'down', 14: 'left', 15: 'right',
};
const STICK_PUSH = 0.6;
const REPEAT_MS = 330;

export function createGamepad(onCommand: (command: PadCommand) => void) {
	const heldSince = new Map<PadCommand, number>();
	const read = (): Set<PadCommand> => {
		const held = new Set<PadCommand>();
		for (const pad of navigator.getGamepads()) {
			if (!pad) continue;
			for (const [place, command] of Object.entries(BUTTONS)) if (pad.buttons[Number(place)]?.pressed) held.add(command);
			const [x = 0, y = 0] = pad.axes;
			if (x < -STICK_PUSH) held.add('left');
			if (x > STICK_PUSH) held.add('right');
			if (y < -STICK_PUSH) held.add('up');
			if (y > STICK_PUSH) held.add('down');
		}
		return held;
	};
	return {
		get isConnected() { return navigator.getGamepads().some(Boolean); },
		/** Call once each frame. A direction repeats while it is held. */
		poll(now: number) {
			const held = read();
			for (const command of heldSince.keys()) if (!held.has(command)) heldSince.delete(command);
			for (const command of held) {
				const since = heldSince.get(command);
				const canRepeat = command === 'up' || command === 'down' || command === 'left' || command === 'right';
				if (since !== undefined && !(canRepeat && now - since > REPEAT_MS)) continue;
				heldSince.set(command, now);
				onCommand(command);
			}
		},
	};
}
