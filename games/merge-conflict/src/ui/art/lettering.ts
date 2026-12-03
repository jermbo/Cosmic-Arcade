// The letters of the logo, drawn for this game. Each row of a letter is a row of square pixels.

const LETTERS: Record<string, string[]> = {
	C: ['.1111.', '11..11', '11....', '11....', '11....', '11..11', '.1111.'],
	E: ['111111', '111111', '11....', '11111.', '11....', '111111', '111111'],
	F: ['111111', '111111', '11....', '11111.', '11....', '11....', '11....'],
	G: ['.1111.', '11..11', '11....', '11.111', '11..11', '11..11', '.11111'],
	I: ['1111', '1111', '.11.', '.11.', '.11.', '1111', '1111'],
	L: ['11....', '11....', '11....', '11....', '11....', '111111', '111111'],
	M: ['11...11', '111.111', '1111111', '11.1.11', '11...11', '11...11', '11...11'],
	N: ['11..11', '111.11', '111.11', '111111', '11.111', '11.111', '11..11'],
	O: ['.1111.', '11..11', '11..11', '11..11', '11..11', '11..11', '.1111.'],
	R: ['11111.', '11..11', '11..11', '11111.', '1111..', '11.11.', '11..11'],
	T: ['111111', '111111', '..11..', '..11..', '..11..', '..11..', '..11..'],
};

export const LETTER_ROWS = 7;

/** One SVG path for a word, and its width in pixels. A letter with no drawing is left out. */
export function pixelWord(word: string): { path: string; width: number } {
	let left = 0;
	let path = '';
	for (const letter of word) {
		const rows = LETTERS[letter];
		if (!rows) continue;
		rows.forEach((row, y) => {
			[...row].forEach((pixel, x) => {
				// A hair larger than one, so no seam shows between two pixels.
				if (pixel === '1') path += `M${left + x} ${y}h1.03v1.03h-1.03z`;
			});
		});
		left += rows[0].length + 1;
	}
	return { path, width: Math.max(1, left - 1) };
}
