// The moves of a check-off: a stamp on the box, the item that hops into the bag, and the party when a bundle is done.
import { wantsLessMotion } from './less-motion.ts';
import { addToSky, flyAway } from './sky.ts';

/** How long an item is in the air (milliseconds). ITEM_LANDS in src/sound/cues.ts and --lands in moves.css are the same time. */
export const FLIGHT = 420;

export function stamp(box: Element) {
	if (wantsLessMotion()) return;
	box.animate([{ transform: 'scale(1.75) rotate(-14deg)' }, { transform: 'scale(0.82) rotate(4deg)', offset: 0.45 }, { transform: 'scale(1.08) rotate(0)', offset: 0.72 }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
}

/** A copy of the picture makes a jump, up and over. With `isOut` it comes back the same way. */
export function hop(picture: Element, target: Element, isOut = false) {
	if (wantsLessMotion()) return;
	const [here, there] = [picture.getBoundingClientRect(), target.getBoundingClientRect()];
	const [x, y] = [there.left + there.width / 2 - here.left - here.width / 2, there.top + there.height / 2 - here.top - here.height / 2];
	const top = Math.min(0, y) - 46;
	// Two boxes: one goes sideways at an even speed, the other goes up and falls. Together that is a real jump.
	const across = document.createElement('div');
	const upAndDown = picture.cloneNode(true) as HTMLElement;
	upAndDown.style.cssText = 'display:block;width:100%;height:100%';
	across.append(upAndDown);
	addToSky(across, here);
	const direction = isOut ? 'reverse' : 'normal';
	upAndDown.animate(
		[
			{ transform: 'translateY(0) scale(1)', easing: 'cubic-bezier(0.2, 0.7, 0.5, 1)' },
			{ transform: `translateY(${top}px) scale(1.35) rotate(${x < 0 ? -90 : 90}deg)`, offset: 0.48, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' },
			{ transform: `translateY(${y}px) scale(0.45) rotate(${x < 0 ? -200 : 200}deg)` },
		],
		{ duration: FLIGHT, fill: 'both', direction },
	);
	flyAway(across, [{ transform: 'none' }, { transform: `translateX(${x}px)` }], { duration: FLIGHT, fill: 'both', direction });
}

/** The bag swallows it. */
export function gulp(target: Element, delay = FLIGHT) {
	if (wantsLessMotion()) return;
	target.animate([{ transform: 'none' }, { transform: 'scale(1.35, 0.62)', offset: 0.22 }, { transform: 'scale(0.82, 1.28)', offset: 0.5 }, { transform: 'scale(1.08, 0.94)', offset: 0.76 }, { transform: 'none' }], { duration: 380, delay, easing: 'ease-out' });
}

/** The bag stays until the last item is in it. Then the star jumps out. */
export function turnIntoStar(bag: Element, findStar: () => Element | null) {
	if (wantsLessMotion()) return;
	const copy = bag.cloneNode(true) as SVGElement;
	addToSky(copy, bag.getBoundingClientRect());
	flyAway(copy, [{ transform: 'none' }, { transform: 'none', offset: 0.68 }, { transform: 'scale(1.5, 0.5)', offset: 0.84 }, { transform: 'scale(0)' }], { duration: FLIGHT + 200 });
	requestAnimationFrame(() =>
		findStar()?.animate([{ transform: 'scale(0) rotate(-200deg)' }, { transform: 'scale(1.7) rotate(15deg)', offset: 0.55 }, { transform: 'scale(0.9)', offset: 0.8 }, { transform: 'none' }], { duration: 560, delay: FLIGHT + 150, fill: 'backwards', easing: 'ease-out' }),
	);
}

/** The word "Done" is stamped on the card when the star is there. */
export function stampTag(tag: Element) {
	if (wantsLessMotion()) return;
	tag.animate([{ transform: 'scale(2.2) rotate(12deg)', opacity: 0 }, { transform: 'scale(0.9) rotate(-3deg)', opacity: 1, offset: 0.6 }, { transform: 'none' }], { duration: 260, delay: FLIGHT + 330, fill: 'backwards', easing: 'ease-in' });
}

/** The row you jumped to lights up for a moment, so you see which one it is. */
export function glow(row: Element) {
	if (wantsLessMotion()) return;
	row.animate([{ backgroundColor: 'color-mix(in srgb, var(--gold) 55%, transparent)' }, { backgroundColor: 'transparent' }], { duration: 750, easing: 'ease-out' });
}
