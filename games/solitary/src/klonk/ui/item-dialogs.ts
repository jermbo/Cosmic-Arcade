import { CHARMS } from '../data/charms.ts';
import { TRICKS } from '../data/tricks.ts';
import { charmSellValue } from '../shop.ts';
import { actionDialog, esc, infoDialog, plural } from './html.ts';

// Dialogs about one Charm or Trick, used on the table and in the shop.

const itemTag = (rarity: string, label: string) => `<p class="item__tag item__tag--${rarity}">${label}</p>`;

/** What a Charm does. `note` adds a line, such as "Muzzle turned this off". */
export function showCharmInfo(id: string, note = '') {
	const charm = CHARMS[id];
	if (!charm) return;
	infoDialog(
		charm.name,
		`${itemTag(charm.rarity, `Charm · ${charm.rarity}`)}
		<p class="dialog__lead">${esc(charm.text)}</p>
		${note ? `<p class="dialog__note">${esc(note)}</p>` : ''}`,
	);
}

/** What a Trick does, and a choice to use it now. */
export function confirmUseTrick(id: string, onUse: () => void) {
	const trick = TRICKS[id];
	if (!trick) return;
	actionDialog(
		{
			title: trick.name,
			className: 'dialog--klonk dialog--item',
			body: `${itemTag(trick.rarity, 'Trick · one use')}<p class="dialog__lead">${esc(trick.text)}</p>`,
			actions: [
				{ id: 'keep', label: 'Keep it' },
				{ id: 'use', label: 'Use it', primary: true },
			],
		},
		{ use: onUse },
	);
}

export function confirmSellCharm(id: string, onSell: () => void) {
	const charm = CHARMS[id];
	if (!charm) return;
	actionDialog(
		{
			title: `Sell ${charm.name}?`,
			body: `<p class="dialog__lead">${esc(charm.text)}</p><p class="dialog__note">It sells for ${plural(charmSellValue(id), 'Coin')}.</p>`,
			actions: [
				{ id: 'keep', label: 'Keep it', focus: true },
				{ id: 'sell', label: 'Sell', primary: true },
			],
		},
		{ sell: onSell },
	);
}
