/** Every page that can lie on the table. A page is a string of HTML, made from the state. */
import { ENDINGS } from '../app/words.ts';
import type { Settings } from '../app/save.ts';
import { customerOf } from '../core/customers.ts';
import { neighbour } from '../core/dungeon.ts';
import { itemOf, TAG_NAMES, type ItemId, type Tag } from '../core/items.ts';
import { DEBT, MOST_TONICS, TONIC_PRICE, type Ledger } from '../core/ledger.ts';
import { monsterOf } from '../core/monsters.ts';
import { BAG_SIZE, chanceHere, COST, feelsDraught, FULL_HEALTH, oilHome, stepsHome, type Ending, type Run } from '../core/run.ts';
import { highestPrice, moodAt, type Deal, type Mood } from '../core/trade.ts';
import { nextLevel, UPGRADE_IDS, upgradeOf } from '../core/upgrades.ts';
import { drawMap } from './map.ts';
import { button, coins, icon, itemButton, meter, tagsOf, type Pictures } from './parts.ts';

const paper = (content: string) => `<div class="scroll"><article class="paper">${content}</article></div>`;
const actions = (...buttons: string[]) => `<div class="actions">${buttons.join('')}</div>`;

// --- Title ------------------------------------------------------------------------

export function titlePage(ledger?: Ledger): string {
	const start = ledger
		? button('continue', `Continue, day ${ledger.day}`, { isMain: true }) + button('sheet', 'Start a new ledger', { arg: 'newGame' })
		: button('newGame', 'Open the ledger', { isMain: true });
	return `<div class="title">
		<h1 class="title__name">Lantern <span>&amp;</span> Ledger</h1>
		<p class="title__line">Go down by day. Sell what you find by night.</p>
		${actions(start, button('sheet', 'How to play', { arg: 'help' }), button('sheet', 'Settings', { arg: 'settings' }))}
		<p class="title__version" id="version" role="status"></p>
	</div>`;
}

// --- Morning ----------------------------------------------------------------------

export function morningPage(ledger: Ledger): string {
	const { day, gold, requests, lastNight, isDebtPaid } = ledger;
	const asks = requests.map(({ customer, tag }) => `<li><b>${customerOf(customer).name}</b> wants ${isThing(tag) ? '' : 'something '}<b>${TAG_NAMES[tag]}</b>.</li>`).join('');
	const debt = isDebtPaid ? '<p>The debt is paid. The shop is yours.</p>'
		: `<div class="buy"><div><b>The shop’s debt</b><small>Pay it once, and the shop is yours</small></div>${button('payDebt', coins(DEBT), { isOff: gold < DEBT, label: `Pay the debt of ${DEBT} coins` })}</div>`;
	return `${paper(`
		<header class="paper__head"><h1>Day ${day}</h1>${coins(gold)}</header>
		${lastNight ? `<p>Last night you sold ${lastNight.sold} of 4, for ${lastNight.earned} coins.${lastNight.ragman ? ` The ragman took what did not fit, for ${lastNight.ragman}.` : ''}</p>` : '<p>The shop is yours, and so is its debt. Under the cellar there is an old ruin, full of things that people want.</p>'}
		<h2>Who comes tonight</h2><ul class="asks">${asks}</ul>
		<h2>Before you go</h2>${UPGRADE_IDS.map((id) => upgradeRow(ledger, id)).join('')}${tonicRow(ledger)}${debt}`)}
		${actions(button('goDown', 'Take the lantern down', { isMain: true }), menuButton())}`;
}

/** Some wishes name a thing, the others tell what it must be like. */
const isThing = (tag: Tag) => tag === 'light' || tag === 'remedy';

function upgradeRow({ levels, gold }: Ledger, id: (typeof UPGRADE_IDS)[number]): string {
	const { name, tells } = upgradeOf(id);
	const next = nextLevel(levels, id);
	if (!next) return `<div class="buy"><div><b>${name}</b><small>There is no better one</small></div></div>`;
	return `<div class="buy"><div><b>${name}</b><small>${tells(next.value)}</small></div>${button('buyUpgrade', coins(next.price), { arg: id, isOff: gold < next.price, label: `Buy: ${name}, ${next.price} coins` })}</div>`;
}

function tonicRow({ tonics, gold }: Ledger): string {
	const isFull = tonics >= MOST_TONICS;
	return `<div class="buy"><div><b>A tonic</b><small>Heals you in a fight. You have ${tonics} of ${MOST_TONICS}</small></div>${button('buyTonic', coins(TONIC_PRICE), { isOff: isFull || gold < TONIC_PRICE, label: `Buy a tonic, ${TONIC_PRICE} coins` })}</div>`;
}

const menuButton = () => button('sheet', icon('menu'), { arg: 'pause', className: 'button--icon', label: 'Menu' });

// --- The ruin ---------------------------------------------------------------------

export function ruinPage(run: Run, pictures: Pictures): string {
	if (run.offered.length) return bagPage(run, pictures);
	return run.fight ? fightPage(run) : crawlPage(run, pictures);
}

const status = (run: Run) => `<div class="status">${meter('Oil', run.oil, run.fullOil, 'oil')}${meter('Health', run.health, FULL_HEALTH, 'health')}${menuButton()}</div>`;

function crawlPage(run: Run, pictures: Pictures): string {
	const slots = Array.from({ length: BAG_SIZE }, (_, place) => {
		const id = run.bag[place];
		return id ? `<li class="slot"><img src="${pictures[id]}" alt="${itemOf(id).name}" title="${itemOf(id).name}" /></li>` : '<li class="slot"></li>';
	});
	const isUrgent = run.oil <= oilHome(run) + COST.step * 2;
	return `<div class="crawl">
		${status(run)}
		<div class="map">${drawMap(run)}</div>
		<div class="pack"><ul class="bag" aria-label="Your bag">${slots.join('')}</ul>
			${button('sheet', `${icon('home')}<span>Home <small>${oilHome(run)} oil</small></span>`, { arg: 'goHome', className: `button--home ${isUrgent ? 'is-urgent' : ''}` })}</div>
		${button('turnLeft', icon('left'), { className: 'crawl__left', label: 'Turn left' })}
		${button('act', actLabel(run), { isMain: chanceHere(run) !== 'search' || feelsDraught(run), className: 'crawl__act' })}
		${button('turnRight', icon('right'), { className: 'crawl__right', label: 'Turn right' })}
		${button('stepBack', icon('back'), { className: 'crawl__back', label: 'Step back' })}
	</div>`;
}

function actLabel(run: Run): string {
	switch (chanceHere(run)) {
		case 'walk': {
			const foe = neighbour(run.dungeon, run.room, run.heading)?.foe;
			return foe ? `Face ${monsterOf(foe.kind).name.replace('The', 'the')}` : 'Forward';
		}
		case 'chest': return 'Open the chest';
		case 'shrine': return `Light the candles <small>${COST.shrine} oil</small>`;
		case 'home': return 'Go home';
		case 'search': return `Search the wall <small>${COST.search} oil</small>`;
	}
}

function fightPage(run: Run): string {
	const { foe, fullHealth, move, isStaggered } = run.fight!;
	const { name } = monsterOf(foe.kind);
	const danger = { hit: `Light blow, ${move.strength}`, heavy: `Heavy blow, ${move.strength}`, brace: 'Braced: strikes do half', douse: `Drinks ${move.strength} oil`, mend: `Heals ${move.strength}` }[move.kind];
	return `<div class="fight">
		${status(run)}
		<div class="paper foe"><h1>${name}</h1>${meter(name, foe.health, fullHealth, 'foe')}
			<p class="foe__sign">${move.sign}</p><p class="foe__danger is-${move.kind}">${danger}</p>${isStaggered ? '<p class="foe__open">Off balance: your next strike counts double.</p>' : ''}</div>
		<div class="fight__moves">
			${button('fight', `Strike <small>${run.power} damage</small>`, { arg: 'strike', isMain: true })}
			${button('fight', 'Guard <small>Blocks most of it</small>', { arg: 'guard' })}
			${button('fight', `Flare <small>${COST.flare} oil, stops its move</small>`, { arg: 'flare', isOff: run.oil <= COST.flare })}
			${button('fight', `Tonic <small>${run.tonics} left</small>`, { arg: 'tonic', isOff: run.tonics === 0 })}
			${button('retreat', 'Back out', { className: 'fight__retreat' })}
		</div>
	</div>`;
}

function bagPage(run: Run, pictures: Pictures): string {
	const [offer] = run.offered;
	const { name, value } = itemOf(offer);
	return `${paper(`<header class="paper__head"><h1>Your bag is full</h1></header>
		<div class="offer"><img src="${pictures[offer]}" alt="" width="64" height="64" /><p>You found <b>${name}</b>, worth ${value} (${tagsOf(offer)}). Take it, and leave which thing?</p></div>
		<div class="items">${run.bag.map((id, place) => itemButton('swap', id, place, pictures)).join('')}</div>`)}
		${actions(button('swap', `Leave ${name} here`, { arg: 'none' }))}`;
}

// --- Home, and the night --------------------------------------------------------------

export function homePage(ending: Ending, bag: ItemId[], pictures: Pictures): string {
	const brought = bag.length ? `<h2>What you brought</h2><ul class="bag bag--wide">${bag.map((id) => `<li class="slot"><img src="${pictures[id]}" alt="${itemOf(id).name}" /></li>`).join('')}</ul>` : '<p>Your bag is empty.</p>';
	return `${paper(`<header class="paper__head"><h1>Home</h1></header><p>${ENDINGS[ending]}</p>${brought}`)}
		${actions(button('openShop', 'Open the shop', { isMain: true }))}`;
}

export interface NightView {
	ledger: Ledger;
	deal: Deal;
	price: number;
	/** Set when the customer is done: what they said last. */
	farewell?: string;
	/** What the customer said to the last price. */
	reply?: string;
}

export function nightPage(view: NightView, pictures: Pictures): string {
	const { ledger, deal, farewell } = view;
	const { name, asks } = customerOf(deal.request.customer);
	const head = `<header class="paper__head"><h1>${name}</h1>${coins(ledger.gold)}</header>`;
	const isLast = ledger.night!.turn === ledger.requests.length - 1;
	if (farewell) return `${paper(`${head}<p class="speech">“${farewell}”</p>`)}${actions(button('nextCustomer', isLast ? 'Close the shop' : 'Next customer', { isMain: true }))}`;
	const request = `<p class="speech">“${asks[deal.request.tag]}”</p><p class="wish">Wants: ${TAG_NAMES[deal.request.tag]}</p>`;
	return deal.item ? pricePage(view, head, pictures) : `${paper(`${head}${request}${shelves(ledger, pictures)}`)}${actions(button('sendAway', 'Nothing for you tonight'), menuButton())}`;
}

const shelves = ({ stock }: Ledger, pictures: Pictures) =>
	stock.length ? `<div class="items">${stock.map((id, place) => itemButton('offer', id, place, pictures)).join('')}</div>` : '<p>Your shelves are empty.</p>';

function pricePage({ deal, price, reply }: NightView, head: string, pictures: Pictures): string {
	const item = deal.item!;
	const { name, value } = itemOf(item);
	const counter = deal.counter ? button('takeCounter', `Take ${deal.counter}`) : '';
	return `${paper(`${head}
		<div class="offer"><img src="${pictures[item]}" alt="" width="64" height="64" /><p><b>${name}</b>, worth about ${value}<br /><small>It is: ${tagsOf(item)}. They want: ${TAG_NAMES[deal.request.tag]}.</small></p></div>
		${reply ? `<p class="speech">“${reply}”</p>` : ''}
		<label class="price"><span>Your price: <b id="price-text">${price}</b></span><input id="price" class="slider" type="range" min="1" max="${highestPrice(item)}" value="${price}" data-main /></label>
		<p class="mood" id="mood" aria-live="polite">${moodText(deal, price)}</p>`)}
		${actions(button('ask', askLabel(price), { isMain: true }), counter, button('putBack', 'Show something else'))}`;
}

export const askLabel = (price: number) => `Ask for ${price}`;
export function moodText(deal: Deal, price: number): string {
	const mood: Mood = moodAt(deal, price);
	return customerOf(deal.request.customer).replies[mood];
}

// --- Sheets: they cover the page until they are closed ---------------------------------

export type SheetName = 'pause' | 'settings' | 'goHome' | 'help' | 'newGame' | 'debtPaid';

export interface SheetView {
	settings: Settings;
	/** What the phone says about its fold. */
	reading: string;
	pretend: string;
	ledger?: Ledger;
	run?: Run;
}

export const SHEETS: Record<SheetName, (view: SheetView) => string> = {
	pause: () => `${paper('<h1>Paused</h1><p>The shop saves itself each morning, and after each customer.</p>')}
		${actions(button('closeSheet', 'Go on', { isMain: true }), button('sheet', 'How to play', { arg: 'help' }), button('sheet', 'Settings', { arg: 'settings' }), button('toTitle', 'To the title'))}`,

	settings: ({ settings, reading, pretend }) => `${paper(`<h1>Settings</h1>
		<label class="price"><span>Sound</span><input class="slider" type="range" min="0" max="100" step="5" value="${settings.sound}" data-setting="sound" /></label>
		<label class="price"><span>Music</span><input class="slider" type="range" min="0" max="100" step="5" value="${settings.music}" data-setting="music" /></label>
		<label class="check"><input type="checkbox" data-setting="asksBeforeHome" ${settings.asksBeforeHome ? 'checked' : ''} /><span>Ask before opening the phone takes you home</span></label>
		<h2>Folding</h2><p>Your screen now: ${reading}.</p>`)}
		${actions(button('closeSheet', 'Done', { isMain: true }), button('pretendFold', `Fake fold: ${pretend}`))}`,

	help: () => `${paper(`<h1>How to play</h1>
		<p><b>By day,</b> explore the ruin. Steps, searches and fights all burn oil. Keep enough to get home, or you lose something on the way.</p>
		<p><b>In a fight,</b> read what the monster does next. Guard a heavy blow, and your next strike counts double. A flare stops any move.</p>
		<p><b>By night,</b> four people come to the shop. The ledger tells you in the morning what they want. The right thing sells for much more.</p>
		<p><b>On a folding phone,</b> bend it to go down, and open it flat to go home.</p>
		<p><b>Keys:</b> W or ↑ walks, A and D or ← and → turn, S or ↓ steps back, Space acts, H goes home, Tab changes between ruin and shop, F fakes a fold, Esc pauses. In a fight: 1 to 4. A gamepad works too.</p>`)}
		${actions(button('closeSheet', 'Close', { isMain: true }))}`,

	goHome: ({ run }) => {
		const isEnough = run!.oil > oilHome(run!) || oilHome(run!) === 0;
		const steps = stepsHome(run!);
		return `${paper(`<h1>Go home now?</h1><p>${steps ? `It is ${steps} ${steps === 1 ? 'room' : 'rooms'} back to the door, and ${oilHome(run!)} oil. You have ${run!.oil}.` : 'You are at the door.'}</p>
			${isEnough ? '<p>You keep all you found. The day ends.</p>' : '<p><b>That is not enough oil.</b> You will lose one thing in the dark.</p>'}`)}
			${actions(button('goHome', 'Go home', { isMain: true }), button('closeSheet', 'Stay'))}`;
	},

	newGame: ({ ledger }) => `${paper(`<h1>Start a new ledger?</h1><p>This removes your shop from day ${ledger?.day ?? 1}, with all its gold and goods. You cannot get it back.</p>`)}
		${actions(button('closeSheet', 'Keep my shop', { isMain: true }), button('newGame', 'Start again'))}`,

	debtPaid: ({ ledger }) => `${paper(`<h1>The debt is paid</h1><p>It took you ${ledger!.day - 1} nights. You draw one line through the last number, and close the book.</p><p>Then you fill the lantern. There is still so much down there.</p>`)}
		${actions(button('closeSheet', 'Keep the shop open', { isMain: true }), button('toTitle', 'To the title'))}`,
};
