import { gamePath } from "../games/game-urls";

/**
 * Shows a "Surprise me" button. A tap opens the page of a random game from `slugs()`,
 * never the page the visitor is on. The button is hidden in the HTML, so with no script
 * it does not show.
 */
export function initSurprise(button: HTMLButtonElement, slugs: () => string[]) {
	const candidates = () => slugs().filter((slug) => gamePath(slug) !== location.pathname);

	button.hidden = false;
	button.addEventListener("click", () => {
		const options = candidates();
		if (options.length === 0) return;
		const slug = options[Math.floor(Math.random() * options.length)]!;
		location.assign(gamePath(slug));
	});
}
