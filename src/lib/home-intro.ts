// Loaded at build time: the built page runs from another folder, so a path to the file would break.
import readme from "../../README.md?raw";

const SHARED_MARKER_START = "<!-- shared -->";
const SHARED_MARKER_END = "<!-- /shared -->";

/** Paragraphs between the shared markers in the repo README (single source for home + GitHub). */
export function loadSharedHomeIntro(): string[] {
	const start = readme.indexOf(SHARED_MARKER_START);
	const end = readme.indexOf(SHARED_MARKER_END);
	if (start === -1 || end === -1 || end <= start) {
		throw new Error(
			"README.md must contain <!-- shared --> … <!-- /shared --> for the home intro.",
		);
	}
	const block = readme.slice(start + SHARED_MARKER_START.length, end).trim();
	return block
		.split(/\n\s*\n/)
		.map((p) => p.trim())
		.filter(Boolean);
}