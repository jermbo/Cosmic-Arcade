import { freshBadge, localDay } from "../games/fresh";

const LABELS = { new: "New", updated: "Updated" } as const;

/** Shows "New" or "Updated" on each game that has one on the day of the visit. */
export function showFreshBadges(root: ParentNode) {
	const today = localDay();
	for (const badge of root.querySelectorAll<HTMLElement>("[data-fresh]")) {
		const { added, updated } = badge.dataset;
		if (!added) continue;
		const kind = freshBadge(added, updated, today);
		if (!kind) continue;
		badge.textContent = LABELS[kind];
		badge.hidden = false;
	}
}
