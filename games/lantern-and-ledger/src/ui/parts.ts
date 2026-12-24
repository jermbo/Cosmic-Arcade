/** Small pieces of the pages. A `do` names a command in app/game.ts. */
import { itemOf, TAG_NAMES, type ItemId } from '../core/items.ts';

export type Pictures = Record<ItemId, string>;

interface ButtonOptions {
	arg?: string | number;
	isMain?: boolean;
	isOff?: boolean;
	className?: string;
	label?: string;
}

export function button(command: string, content: string, { arg, isMain, isOff, className = '', label }: ButtonOptions = {}): string {
	const extras = [
		arg === undefined ? '' : `data-arg="${arg}"`, isMain ? 'data-main' : '', isOff ? 'disabled' : '', label ? `aria-label="${label}"` : '',
	];
	return `<button type="button" class="button ${isMain ? 'button--main' : ''} ${className}" data-do="${command}" ${extras.join(' ')}>${content}</button>`;
}

const ICONS = {
	left: 'M26 25 V17 a7 7 0 0 0 -7 -7 H7 M13 4 L7 10 L13 16',
	right: 'M6 25 V17 a7 7 0 0 1 7 -7 H25 M19 4 L25 10 L19 16',
	back: 'M16 6 V25 M8 17 L16 25 L24 17',
	home: 'M5 16 L16 6 L27 16 M8 14 V26 H24 V14 M13 26 V19 H19 V26',
	menu: 'M6 9 H26 M6 16 H26 M6 23 H26',
	coin: 'M16 5 a11 11 0 1 0 0.01 0 M16 10 V22 M12.5 13 H19.5 M12.5 19 H19.5',
} as const;

export const icon = (name: keyof typeof ICONS) => `<svg class="icon" viewBox="0 0 32 32" aria-hidden="true"><path d="${ICONS[name]}" /></svg>`;

export function meter(name: string, value: number, full: number, kind: 'oil' | 'health' | 'foe'): string {
	const part = Math.max(0, Math.min(1, value / full));
	return `<div class="meter meter--${kind} ${part < 0.28 ? 'is-low' : ''}" role="meter" aria-label="${name}" aria-valuemin="0" aria-valuemax="${full}" aria-valuenow="${value}">
		<span class="meter__name">${name}</span><span class="meter__bar"><span style="transform: scaleX(${part})"></span></span><span class="meter__count">${value}</span>
	</div>`;
}

export const coins = (amount: number) => `<span class="coins">${icon('coin')}${amount}</span>`;

export const tagsOf = (id: ItemId) => itemOf(id).tags.map((tag) => TAG_NAMES[tag]).join(', ');

/** An item as a button with its picture. */
export function itemButton(command: string, id: ItemId, arg: number, pictures: Pictures): string {
	const { name, value } = itemOf(id);
	return `<button type="button" class="item" data-do="${command}" data-arg="${arg}"><img src="${pictures[id]}" alt="" width="56" height="56" />
		<span class="item__name">${name}</span><span class="item__tags">${tagsOf(id)}</span><span class="item__value">${value}</span></button>`;
}
