// The title screen: the logo, Kip, and a card per mode.
import { sfx } from '../audio.ts';
import { todayKey } from '../core/rng.ts';
import type { ModeId } from '../core/types.ts';
import { PUZZLE_MODES as MODES } from '../modes/meta.ts';
import { DIFFICULTIES, DIFFICULTY } from '../core/tuning.ts';
import { dailyResult, persist, save } from '../save.ts';
import { h, icon } from './dom.ts';
import { calm, pulse, toast } from './fx.ts';
import { Kip } from './kip.ts';
import { openBook } from './bookview.ts';
import { openShop } from './shopview.ts';
import { coins, onCoins } from '../shop/wallet.ts';
import { chainCard } from './chainview.ts';
import { openSettings, openStats } from './menus.ts';
import { wornHat } from '../book.ts';
import { bindVersionDoor } from '@arcade/app-life';
import { APP_VERSION } from '../version.ts';
import { canInstall, isStandalone, promptInstall } from './pwa.ts';

const LOGO_COLORS = ['l1', 'l2', 'l3', 'l4', 'l3', 'l2', 'l1'];

function mini(mode: ModeId): HTMLElement {
	const t = (text: string, cls = '') => h('span', { class: `mini__t ${cls}` }, text);
	if (mode === 'crack') return h('div', { class: 'mini mini--crack', 'aria-hidden': 'true' }, t('OAK'), t('', 'mini__t--lock'), t('ELM'), t('ASH'));
	if (mode === 'secret') return h('div', { class: 'mini mini--secret', 'aria-hidden': 'true' }, t('?'), t('A', 'mini__t--on'), t('?'), t('E', 'mini__t--on'), t('?'));
	return h('div', { class: 'mini mini--link', 'aria-hidden': 'true' }, t('B'), t('M'), t('S'), t('D'));
}

let introPlayed = false;

export interface TitleActions {
	play: (mode: ModeId, daily: boolean) => void;
	run: () => void;
}

export function titleScreen(actions: TitleActions): { el: HTMLElement; destroy: () => void } {
	const onPlay = actions.play;
	const kip = new Kip('big');
	const today = todayKey();
	let note = 0;

	const letters = [...'WORDKIN'].map((ch, i) => {
		const tile = h('button', { class: `logo__tile logo__tile--${LOGO_COLORS[i]}`, type: 'button', tabindex: '-1', 'aria-hidden': 'true', '--i': i }, ch);
		tile.addEventListener('click', () => {
			pulse(tile, 'logo__tile--hop');
			sfx.select((note++ % 6) + 1);
			if (i === 6) kip.react('happy');
		});
		return tile;
	});
	const logo = h(
		'h1',
		{ class: 'logo', 'aria-label': 'Wordkin' },
		h('span', { class: 'logo__row' }, ...letters.slice(0, 4)),
		h('span', { class: 'logo__row' }, ...letters.slice(4), kip.el),
	);

	const makeCards = () => MODES.map((m) => {
		const done = dailyResult(m.id, save.settings.difficulty, today);
		const streak = save.stats[m.id].streak;
		const daily = h(
			'button',
			{
				class: `btn ${done ? `btn--done${done.won ? '' : ' btn--done-lost'}` : 'btn--go'}`,
				type: 'button',
				on: {
					click: () => {
						if (done) {
							sfx.ui();
							toast(`${DIFFICULTY[save.settings.difficulty].name} daily done. Try another level!`, 2200);
							return;
						}
						onPlay(m.id, true);
					},
				},
			},
			done ? h('span', { class: 'btn__stars' }, done.won ? '★'.repeat(done.stars) + '☆'.repeat(3 - done.stars) : '✖') : 'Daily',
			done && h('span', { class: 'btn__small' }, 'Done'),
		);
		const practice = h('button', { class: 'btn btn--ghost', type: 'button', on: { click: () => onPlay(m.id, false) } }, 'Practice');
		return h(
			'article',
			{ class: `mode mode--${m.id}` },
			h('div', { class: 'mode__head' }, h('h2', { class: 'mode__name' }, m.name), streak > 0 && h('span', { class: 'chip chip--streak' }, `🔥 ${streak}`)),
			mini(m.id),
			h('p', { class: 'mode__blurb' }, m.blurb),
			h('div', { class: 'mode__actions' }, daily, practice),
		);
	});

	const modes = h('div', { class: 'modes' }, ...makeCards());
	let chainEl = chainCard(save.settings.difficulty, today, () => redrawChain());
	const redrawChain = () => {
		const next = chainCard(save.settings.difficulty, today, () => redrawChain());
		chainEl.replaceWith(next);
		chainEl = next;
	};
	const dockBtn = (name: 'book' | 'chart' | 'gear', label: string, open: () => void) =>
		h('button', { class: 'dock__btn', type: 'button', on: { click: () => { sfx.ui(); open(); } } }, icon(name), h('span', {}, label));
	const coinCount = h('span', {}, String(coins()));
	const shopBtn = h(
		'button',
		{ class: 'dock__btn dock__btn--shop', type: 'button', on: { click: () => { sfx.ui(); openShop(); } } },
		icon('shop'),
		h('span', { class: 'sr-only' }, 'Shop, '),
		h('span', { class: 'dock__coins' }, icon('coin', 'coin'), coinCount, h('span', { class: 'sr-only' }, ' coins')),
	);
	const stopCoins = onCoins(() => {
		coinCount.textContent = String(coins());
		pulse(shopBtn, 'pop-again');
	});

	/** Endless play: a Run of puzzles, or a Blitz against the clock. */
	function endlessCard(): HTMLElement {
		const best = save.best;
		const bests = best.runPuzzles || best.blitz ? `Best run ${best.runPuzzles} · Best blitz ${best.blitz}` : 'Play as long as you like.';
		return h(
			'article',
			{ class: 'mode mode--endless' },
			h('div', { class: 'mode__head' }, h('h2', { class: 'mode__name' }, 'Endless')),
			h('p', { class: 'mode__blurb' }, bests),
			h(
				'div',
				{ class: 'mode__actions' },
				h('button', { class: 'btn btn--go', type: 'button', on: { click: actions.run } }, 'Run'),
				h('button', { class: 'btn btn--ghost', type: 'button', on: { click: () => onPlay('blitz', false) } }, 'Blitz'),
			),
		);
	}

	const installBtn = h('button', { class: 'dock__btn dock__btn--install', type: 'button', hidden: true, on: { click: () => void promptInstall() } }, icon('share'), h('span', {}, 'Install'));
	const syncInstall = () => (installBtn.hidden = isStandalone() || !canInstall());
	syncInstall();
	addEventListener('pwa-change', syncInstall);
	const blurb = h('p', { class: 'diff__blurb' }, DIFFICULTY[save.settings.difficulty].blurb);

	function diffPicker(): HTMLElement {
		const buttons = DIFFICULTIES.map((d) => {
			const b = h('button', { class: `diff__btn diff__btn--${d}`, type: 'button', role: 'radio', 'aria-checked': String(d === save.settings.difficulty) }, DIFFICULTY[d].name);
			b.addEventListener('click', () => {
				if (save.settings.difficulty === d) return;
				save.settings.difficulty = d;
				persist();
				sfx.select(DIFFICULTIES.indexOf(d) + 2);
				buttons.forEach((x, i) => x.setAttribute('aria-checked', String(DIFFICULTIES[i] === d)));
				pulse(b, 'diff__btn--pop');
				blurb.textContent = DIFFICULTY[d].blurb;
				modes.replaceChildren(...makeCards());
				redrawChain();
				kip.react(d === 'hard' ? 'think' : 'happy', 800);
			});
			return b;
		});
		return h('div', { class: 'diff' }, h('div', { class: 'diff__group', role: 'radiogroup', 'aria-label': 'Difficulty' }, ...buttons), blurb);
	}

	const el = h(
		'div',
		{ class: `screen title${introPlayed ? ' title--again' : ''}` },
		logo,
		h('p', { class: 'title__tag' }, 'Find the kin. Crack the words.'),
		diffPicker(),
		modes,
		endlessCard(),
		chainEl,
		h(
			'footer',
			{ class: 'title-foot' },
			h(
				'nav',
				{ class: 'dock', 'aria-label': 'More' },
				dockBtn('book', 'Kin Book', () => openBook(() => kip.setHat(wornHat()?.hat ?? null))),
				dockBtn('chart', 'Stats', openStats),
				dockBtn('gear', 'Settings', openSettings),
				shopBtn,
				installBtn,
			),
			h('p', { class: 'arcade-version', role: 'status' }),
		),
	);
	const versionEl = el.querySelector<HTMLElement>('.arcade-version');
	const stopVersion = versionEl ? bindVersionDoor(versionEl, APP_VERSION) : () => {};

	introPlayed = true;
	// Kip's eyes follow the pointer. kip.look() draws at most once a frame, and a still
	// pointer sends no moves, so this costs nothing while idle.
	const onMove = (e: PointerEvent) => kip.look(e.clientX, e.clientY);
	addEventListener('pointermove', onMove, { passive: true });
	if (!calm()) setTimeout(() => kip.react('happy', 900), 700);

	return {
		el,
		destroy: () => {
			stopVersion();
			removeEventListener('pointermove', onMove);
			removeEventListener('pwa-change', syncInstall);
			stopCoins();
			kip.destroy();
		},
	};
}
