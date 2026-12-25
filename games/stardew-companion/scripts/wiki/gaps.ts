// Collects what the wiki does not say, for DATA_GAPS.md.

export type Gaps = { add(topic: string, detail: string): void; toMarkdown(readOn: string): string };

export function newGaps(): Gaps {
	const topics = new Map<string, Set<string>>();
	return {
		add(topic, detail) {
			topics.set(topic, (topics.get(topic) ?? new Set()).add(detail));
		},
		toMarkdown(readOn) {
			const parts = [...topics].map(([topic, details]) => `## ${topic} (${details.size})\n\n${[...details].map((detail) => `- ${detail}`).join('\n')}`);
			return `# Data gaps\n\nWhat the Stardew Valley Wiki did not say when the pages were read on ${readOn}. The app shows these as unknown. \`scripts/wiki/build-data.ts\` writes this file, so do not edit it by hand.\n\n${parts.join('\n\n') || 'No gaps.'}\n`;
		},
	};
}
