import { openDialog, type DialogHandle } from '../../ui/dialogs.ts';

// Small helpers the Klonk screens share: safe text in HTML, a timed wait, and a dialog of action buttons.

/** Text made safe to put in HTML. */
export const esc = (text: string) => text.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);

export const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** "1 Coin", "3 Coins". */
export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

export interface DialogAction {
	id: string;
	label: string;
	primary?: boolean;
	/** The dialog stays open after this action, for one that opens another dialog on top. */
	stay?: boolean;
	/** Has focus when the dialog opens. The primary action has it when none is set. */
	focus?: boolean;
}

export interface ActionDialogOptions {
	title: string;
	/** HTML above the buttons. */
	body: string;
	actions: DialogAction[];
	className?: string;
	/** Escape and the backdrop close it. On by default. */
	dismissable?: boolean;
	/** "menu": the buttons stack, full width. */
	layout?: 'row' | 'menu';
	/** HTML below the buttons. */
	footer?: string;
	onClose?: () => void;
}

/**
 * A dialog with a row of action buttons. A tap closes the dialog (unless the action stays open),
 * then runs the handler of that action.
 */
export function actionDialog(opts: ActionDialogOptions, handlers: Record<string, () => void>): DialogHandle {
	const focusId = (opts.actions.find((a) => a.focus) ?? opts.actions.find((a) => a.primary))?.id;
	const buttons = opts.actions
		.map((a) => `<button class="btn${a.primary ? ' btn--primary' : ''}" data-a="${a.id}"${a.id === focusId ? ' autofocus' : ''}>${a.label}</button>`)
		.join('');
	const dialog = openDialog({
		title: opts.title,
		className: opts.className ?? 'dialog--klonk',
		dismissable: opts.dismissable,
		onClose: opts.onClose,
		body: `${opts.body}<div class="${opts.layout === 'menu' ? 'menu-list' : 'dialog__actions'}">${buttons}</div>${opts.footer ?? ''}`,
	});
	dialog.el.addEventListener('click', (e) => {
		const id = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
		const action = opts.actions.find((a) => a.id === id);
		if (!action) return;
		if (!action.stay) dialog.close();
		handlers[action.id]?.();
	});
	return dialog;
}

/** A dialog that only tells: one OK button. */
export function infoDialog(title: string, body: string, className = 'dialog--klonk dialog--item'): DialogHandle {
	return actionDialog({ title, body, className, actions: [{ id: 'ok', label: 'OK', primary: true }] }, {});
}
