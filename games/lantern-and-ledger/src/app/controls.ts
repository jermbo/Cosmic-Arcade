/** Joins fingers, keys and gamepad to the commands of the game. */
import type { Settings } from './save.ts';
import type { Game } from './game.ts';
import { createGamepad, type PadCommand } from './gamepad.ts';

type Order = [command: string, arg?: string];

const RUIN_KEYS: Record<string, Order> = {
	KeyW: ['forward'], ArrowUp: ['forward'], KeyS: ['stepBack'], ArrowDown: ['stepBack'],
	KeyA: ['turnLeft'], ArrowLeft: ['turnLeft'], KeyQ: ['turnLeft'], KeyD: ['turnRight'], ArrowRight: ['turnRight'], KeyE: ['turnRight'],
	Space: ['act'], KeyH: ['sheet', 'goHome'],
};
const FIGHT_KEYS: Record<string, Order> = { Digit1: ['fight', 'strike'], Digit2: ['fight', 'guard'], Digit3: ['fight', 'flare'], Digit4: ['fight', 'tonic'], Digit5: ['retreat'] };
const SHARED_KEYS: Record<string, Order> = { Escape: ['pause'], KeyP: ['pause'], KeyF: ['pretendFold'], Tab: ['changePlace'] };

const RUIN_PAD: Partial<Record<PadCommand, Order>> = {
	up: ['forward'], confirm: ['act'], down: ['stepBack'], back: ['stepBack'], left: ['turnLeft'], turnLeft: ['turnLeft'], right: ['turnRight'], turnRight: ['turnRight'], fourth: ['sheet', 'goHome'],
};
const FIGHT_PAD: Partial<Record<PadCommand, Order>> = { confirm: ['fight', 'strike'], back: ['fight', 'guard'], third: ['fight', 'flare'], fourth: ['fight', 'tonic'] };
const SHARED_PAD: Partial<Record<PadCommand, Order>> = { pause: ['pause'], fold: ['changePlace'] };

export function connectControls(game: Game, panel: HTMLElement) {
	const isWalking = () => game.mode === 'ruin' && !game.hasSheet && !game.isFighting;

	panel.addEventListener('click', (event) => {
		const pressed = (event.target as Element).closest<HTMLButtonElement>('[data-do]');
		if (pressed) game.command(pressed.dataset.do!, pressed.dataset.arg);
	});
	panel.addEventListener('input', (event) => {
		const input = event.target as HTMLInputElement;
		if (input.id === 'price') game.setPrice(Number(input.value));
		const name = input.dataset.setting as keyof Settings | undefined;
		if (name) game.changeSettings({ [name]: input.type === 'checkbox' ? input.checked : Number(input.value) });
	});

	addEventListener('keydown', (event) => {
		const { code, target } = event;
		// Shift+Tab still moves the focus, for people who use the page by keyboard.
		if (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;
		const isOnControl = target instanceof HTMLButtonElement || target instanceof HTMLInputElement;
		if (isOnControl && (code === 'Space' || code === 'Enter')) return;
		if (target instanceof HTMLInputElement && code.startsWith('Arrow')) return;
		// Tab changes the place only where there are two places. On other pages it moves the focus.
		if (code === 'Tab' && !(game.mode === 'morning' || isWalking())) return;
		const order = SHARED_KEYS[code] ?? (game.isFighting ? FIGHT_KEYS[code] : isWalking() ? RUIN_KEYS[code] : undefined);
		if (!order) return;
		event.preventDefault();
		if (!event.repeat) game.command(...order);
	});

	const pad = createGamepad((pressed) => {
		const order = SHARED_PAD[pressed] ?? (game.isFighting ? FIGHT_PAD[pressed] : isWalking() ? RUIN_PAD[pressed] : undefined);
		if (order) game.command(...order);
		else movePadFocus(panel, pressed);
	});
	return pad;
}

/** On a page, the pad moves a frame from control to control. */
function movePadFocus(panel: HTMLElement, pressed: PadCommand) {
	const controls = [...panel.querySelectorAll<HTMLElement>('button:not(:disabled), input')];
	const at = controls.indexOf(document.activeElement as HTMLElement);
	const focused = controls[at];
	if (!focused) return (panel.querySelector<HTMLElement>('[data-main]') ?? controls[0])?.focus();
	const side = { left: -1, right: 1 }[pressed as 'left' | 'right'];
	if (focused instanceof HTMLInputElement && focused.type === 'range' && side) {
		focused.valueAsNumber += side * Math.max(1, Math.round(Number(focused.max) / 40));
		focused.dispatchEvent(new Event('input', { bubbles: true }));
		return;
	}
	if (pressed === 'confirm') return focused.click();
	const move = { up: -1, left: -1, down: 1, right: 1 }[pressed as 'up' | 'down' | 'left' | 'right'];
	if (!move) return;
	const next = controls[(at + move + controls.length) % controls.length];
	next.focus();
	next.scrollIntoView({ block: 'nearest' });
}
