export type Readiness = "idea" | "prototype" | "ready";

type ParsedVersion = { parts: [number, number, number]; pre: string };

function parseVersion(version: string): ParsedVersion {
	const [core = "", pre = ""] = version.trim().replace(/^v/, "").split("-", 2);
	const [major = 0, minor = 0, patch = 0] = core.split(".").map((n) => Number.parseInt(n, 10) || 0);
	return { parts: [major, minor, patch], pre };
}

/**
 * Compares two versions the semver way: 2.1.1 > 2.0.0 > 1.0.0 > 0.9.0 > 0.9.0-beta.
 * No version (an idea) is less than any version.
 * Returns a negative number when a is less than b.
 */
export function compareVersions(a: string | undefined, b: string | undefined): number {
	if (a === undefined || b === undefined) {
		return (a === undefined ? 0 : 1) - (b === undefined ? 0 : 1);
	}
	const x = parseVersion(a);
	const y = parseVersion(b);
	for (let i = 0; i < 3; i++) {
		const difference = x.parts[i]! - y.parts[i]!;
		if (difference !== 0) return difference;
	}
	// A pre-release comes before its release.
	if (x.pre === y.pre) return 0;
	if (!x.pre) return 1;
	if (!y.pre) return -1;
	return x.pre < y.pre ? -1 : 1;
}

/** Below 1.0.0 is a prototype, pre-releases included. 1.0.0 and up is ready. No version is an idea. */
export function readinessOf(version: string | undefined): Readiness {
	if (version === undefined) return "idea";
	return compareVersions(version, "1.0.0") >= 0 ? "ready" : "prototype";
}

/** What a card shows: "v1.0.0" for a ready game, else "Prototype" or "Idea". */
export function readinessLabel(version: string | undefined): string {
	const readiness = readinessOf(version);
	if (readiness === "ready") return `v${version}`;
	return readiness === "idea" ? "Idea" : "Prototype";
}
