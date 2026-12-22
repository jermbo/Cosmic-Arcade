export const HOME_PATH = "/";
export const GAMES_PATH = "/games/";
export const AI_PATH = "/how-i-use-ai/";
export const INSTALL_PATH = "/install/";

export function gamePath(slug: string): string {
	return `${GAMES_PATH}${slug}/`;
}

/** The rulebook of a tabletop game, or one of its chapters. */
export function rulesPath(slug: string, chapter?: string): string {
	return `${gamePath(slug)}rules/${chapter ? `${chapter}/` : ""}`;
}

// The build is copied here by scripts/publish-games.js, not made by an Astro page.
export function playPath(slug: string): string {
	return `${gamePath(slug)}play/`;
}
