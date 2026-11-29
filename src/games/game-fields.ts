export const GAME_STATUSES = [
	"idea",
	"prototype",
	"playable",
	"released",
] as const;
export const GAME_KINDS = ["video", "tabletop"] as const;
export const PLATFORMS = ["desktop", "mobile"] as const;
export const INPUTS = ["keyboard", "mouse", "touch", "gamepad"] as const;

export type GameKind = (typeof GAME_KINDS)[number];

const KIND_LABELS: Record<GameKind, string> = {
	video: "Browser game",
	tabletop: "Tabletop game",
};

export function kindLabel(kind: GameKind): string {
	return KIND_LABELS[kind];
}

export type GameStatus = (typeof GAME_STATUSES)[number];

export function statusLabel(status: GameStatus): string {
	return status.replace(/^./, (character) => character.toUpperCase());
}

/** Normalize legacy build manifest values for display. No engine shows nothing. */
export function engineLabel(engine: string): string | undefined {
	if (engine === "none" || engine === "") return undefined;
	return engine === "three" ? "three.js" : engine;
}
