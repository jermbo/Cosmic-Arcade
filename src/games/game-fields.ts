export const GAME_KINDS = ["video", "tabletop"] as const;
export const PLATFORMS = ["desktop", "mobile"] as const;
export const INPUTS = ["keyboard", "mouse", "touch", "gamepad"] as const;

/**
 * The fixed list of categories, in the order of the chips. The URL name of each one
 * (see categorySlug) is in shared links, so do not rename one after it is published.
 */
export const CATEGORIES = [
	"Puzzle",
	"Cozy",
	"Classic",
	"Strategy",
	"Idle",
	"Incremental",
	"Resource Management",
	"Action",
	"Driving",
	"Adventure",
	"Creepy",
	"Cards",
	"Daily",
	"TTRPG",
	"GM-less",
] as const;

export type GameKind = (typeof GAME_KINDS)[number];
export type Category = (typeof CATEGORIES)[number];

const KIND_LABELS: Record<GameKind, string> = {
	video: "Browser game",
	tabletop: "Tabletop game",
};

export function kindLabel(kind: GameKind): string {
	return KIND_LABELS[kind];
}

/** The name of a category in the URL query: "Resource Management" gives "resource-management". */
export function categorySlug(category: Category): string {
	return category.toLowerCase().replace(/\s+/g, "-");
}

/** Normalize legacy build manifest values for display. No engine shows nothing. */
export function engineLabel(engine: string): string | undefined {
	if (engine === "none" || engine === "") return undefined;
	return engine === "three" ? "three.js" : engine;
}
