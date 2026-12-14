import type { SortName } from "../games/catalog";
import {
	NO_FILTERS,
	TOGGLES,
	categoryCounts,
	hasFilters,
	matches,
	readFilters,
	writeFilters,
	type FilterableGame,
	type Filters,
} from "../games/game-filters";
import { initSurprise } from "./surprise";

type Card = FilterableGame & { element: HTMLElement; slug: string; places: Record<SortName, number> };

function readCard(element: HTMLElement): Card {
	const data = element.dataset;
	return {
		element,
		slug: data.game ?? "",
		ready: data.ready !== undefined,
		mobile: data.mobile !== undefined,
		installable: data.installable !== undefined,
		categories: (data.categories ?? "").split(" ").filter(Boolean),
		places: {
			az: Number(data.placeAz),
			newest: Number(data.placeNewest),
			"most-ready": Number(data.placeMostReady),
		},
	};
}

/**
 * The filters, the sort and "Surprise me" of the list of games. The state lives in the URL
 * query, so a link holds it and the back button goes back to the previous filters.
 * With no script, the list shows every game A to Z and the controls stay hidden.
 */
export function initGameList(root: HTMLElement) {
	const list = root.querySelector<HTMLElement>("[data-game-list]");
	const controls = root.querySelector<HTMLElement>("[data-finder]");
	if (!list || !controls) return;

	const cards = [...list.querySelectorAll<HTMLElement>("[data-game]")].map(readCard);
	const toggles = [...controls.querySelectorAll<HTMLButtonElement>("[data-toggle]")];
	const chips = [...controls.querySelectorAll<HTMLButtonElement>("[data-category]")];
	const categories = chips.map((chip) => chip.dataset.category!);
	const sort = controls.querySelector<HTMLSelectElement>("[data-sort]");
	const surprise = controls.querySelector<HTMLButtonElement>("[data-surprise]");
	const empty = root.querySelector<HTMLElement>("[data-empty]");
	const clear = root.querySelector<HTMLButtonElement>("[data-clear]");
	const status = root.querySelector<HTMLElement>("[data-status]");

	let filters: Filters = readFilters(new URLSearchParams(location.search), categories);

	const render = () => {
		const shown = cards.filter((card) => matches(card, filters));
		for (const card of cards) card.element.hidden = !shown.includes(card);

		const order = [...cards].sort((a, b) => a.places[filters.sort] - b.places[filters.sort]);
		for (const card of order) list.append(card.element);

		for (const toggle of toggles) {
			const name = toggle.dataset.toggle as (typeof TOGGLES)[number];
			toggle.setAttribute("aria-pressed", String(filters[name]));
		}

		const counts = categoryCounts(cards, filters, categories);
		for (const chip of chips) {
			const category = chip.dataset.category!;
			const count = counts.get(category) ?? 0;
			chip.setAttribute("aria-pressed", String(filters.category === category));
			chip.classList.toggle("game-finder__chip--none", count === 0);
			const countLabel = chip.querySelector<HTMLElement>("[data-count]");
			if (countLabel) countLabel.textContent = String(count);
		}

		if (sort) sort.value = filters.sort;
		if (surprise) surprise.disabled = shown.length === 0;
		if (empty) empty.hidden = shown.length > 0;
		list.hidden = shown.length === 0;
		if (status) {
			status.textContent = hasFilters(filters)
				? `Showing ${shown.length} of ${cards.length} games.`
				: `Showing all ${cards.length} games.`;
		}
	};

	const commit = (next: Filters) => {
		filters = next;
		history.pushState(null, "", `${location.pathname}${writeFilters(filters)}${location.hash}`);
		render();
	};

	for (const toggle of toggles) {
		toggle.addEventListener("click", () => {
			const name = toggle.dataset.toggle as (typeof TOGGLES)[number];
			commit({ ...filters, [name]: !filters[name] });
		});
	}

	for (const chip of chips) {
		chip.addEventListener("click", () => {
			const category = chip.dataset.category;
			commit({ ...filters, category: filters.category === category ? undefined : category });
		});
	}

	sort?.addEventListener("change", () => commit({ ...filters, sort: sort.value as SortName }));
	clear?.addEventListener("click", () => commit({ ...NO_FILTERS, sort: filters.sort }));

	addEventListener("popstate", () => {
		filters = readFilters(new URLSearchParams(location.search), categories);
		render();
	});

	if (surprise) {
		initSurprise(surprise, () => cards.filter((card) => !card.element.hidden).map((card) => card.slug));
	}

	render();
	controls.hidden = false;
}
