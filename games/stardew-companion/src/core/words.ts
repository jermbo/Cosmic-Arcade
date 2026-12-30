// Compares names with what the player types.

/** For the search field of one page: true when a name has a word that starts like each word you typed. No words: everything is right. */
export function hasWords(typed: string, ...names: string[]): boolean {
	const parts = simplify(typed).split(' ').filter(Boolean);
	return parts.length === 0 || names.some((name) => {
		const words = simplify(name).split(' ');
		return parts.every((part) => words.some((word) => word.startsWith(part)));
	});
}

/** Lower case, with no accents or marks: "Piña Colada" is "pina colada". */
export function simplify(text: string): string {
	return text
		.normalize('NFD')
		.replace(/[\u0300-\u036f'’.:]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
}
