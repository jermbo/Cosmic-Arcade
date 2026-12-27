// The row, chip or button that a page is opened from. The page grows out of it, and later it becomes that row again.

const FRESH = 1000;
let last: { link: HTMLAnchorElement; time: number } | null = null;

/** Enough to find the same row again when the page closes. */
export type Origin = { href: string; top: number };

export function watchTaps() {
	document.addEventListener(
		'click',
		(event) => {
			const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#/"]');
			if (link) last = { link, time: performance.now() };
		},
		{ capture: true },
	);
	// An iPhone shows the pressed look of a button only when somebody listens for touches.
	document.addEventListener('touchstart', () => {}, { passive: true });
}

/** The link that was tapped just now, or nothing when the page opens in another way. */
export function takeTap(): HTMLAnchorElement | undefined {
	const tap = last;
	last = null;
	return tap && tap.link.isConnected && performance.now() - tap.time < FRESH ? tap.link : undefined;
}

export const rowOf = (link: HTMLElement): HTMLElement => link.closest<HTMLElement>('li') ?? link;

export const originOf = (link: HTMLAnchorElement): Origin => ({ href: link.getAttribute('href')!, top: link.getBoundingClientRect().top });

/** The same link can be on a page twice, so this takes the one closest to where it was. */
export function findRow({ href, top }: Origin): HTMLElement | undefined {
	const distance = (link: Element) => Math.abs(link.getBoundingClientRect().top - top);
	const links = [...document.querySelectorAll<HTMLAnchorElement>(`a[href="${href}"]`)].filter(isOnScreen);
	const [link] = links.sort((a, b) => distance(a) - distance(b));
	return link && rowOf(link);
}

export function isOnScreen(element: Element): boolean {
	const box = element.getBoundingClientRect();
	return box.height > 0 && box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth;
}
