// The words of each merge conflict: who clashes, over which file, and what each side says.
// Write {code}, {seconds} and the like where a promise says a number (see shapes.ts).
import type { CONFLICT_NUMBERS } from '../progression/conflicts.ts';
import type { ConflictWords } from '../shapes.ts';

export const CONFLICT_WORDS: Record<keyof typeof CONFLICT_NUMBERS, ConflictWords> = {
	tabs: {
		a: 'pip',
		b: 'gus',
		file: 'style.guide',
		mine: {
			line: 'indent = "tabs"',
			promise: 'Code {code}× for {seconds}s',
			bonusName: 'Tab power',
			after: { from: 'pip', text: 'Tabs! I only know the one key anyway.' },
		},
		theirs: {
			line: 'indent = "  "',
			promise: 'Taps {tap}× for {seconds}s',
			bonusName: 'Space bar mania',
			after: { from: 'gus', text: 'Spaces. So many spaces. Press harder.' },
		},
	},
	variable: {
		a: 'gus',
		b: 'pip',
		file: 'app.js',
		mine: {
			line: 'const data2 = data',
			promise: '{codeSeconds}s of code, right now',
			after: { from: 'gus', text: 'Clear as mud. Shipping it.' },
		},
		theirs: {
			line: 'const theThingFromBefore = data',
			promise: 'Money {income}× for {seconds}s',
			bonusName: 'Descriptive',
			after: { from: 'pip', text: 'Customers love a long name.' },
		},
	},
	plant: {
		a: 'pip',
		b: 'gus',
		file: 'office/plant.txt',
		mine: {
			line: 'plant.name = "Gerald"',
			promise: 'A party. Code {code}× for {seconds}s',
			bonusName: 'Gerald!',
			after: { from: 'kettle', text: 'The office throws Gerald a naming party.' },
		},
		theirs: {
			line: 'plant.name = "TODO"',
			promise: '{cashSeconds}s of money, right now',
			after: { from: 'kettle', text: 'Gus sells the unnamed plant to a stranger.' },
		},
	},
	thermostat: {
		a: 'gus',
		b: 'pip',
		file: 'thermostat.cfg',
		mine: {
			line: 'temperature = 16',
			promise: 'Code {code}× in coats, {seconds}s',
			bonusName: 'Brisk',
			after: { from: 'kettle', text: 'Everyone types faster to stay warm.' },
		},
		theirs: {
			line: 'temperature = 29',
			promise: 'No new bugs for {seconds}s',
			bonusName: 'Too warm for bugs',
			after: { from: 'kettle', text: 'The bugs went to find shade.' },
		},
	},
	friday: {
		a: 'gus',
		b: 'noor',
		file: 'deploy.yml',
		mine: {
			line: 'deploy: friday_4pm',
			promise: 'Money {income}× for {seconds}s, plus bugs',
			bonusName: 'Friday deploy',
			after: { from: 'gus', text: 'It is fine. (It brought friends.)' },
		},
		theirs: {
			line: 'deploy: never',
			promise: 'Squash every bug now',
			after: { from: 'noor', text: 'Nothing can break if nothing moves.' },
		},
	},
	music: {
		a: 'noor',
		b: 'gus',
		file: 'speaker.m3u',
		mine: {
			line: 'playlist = "sea_shanties"',
			promise: 'Code {code}× for {seconds}s',
			bonusName: 'Heave ho',
			after: { from: 'kettle', text: 'The whole floor is rowing in time.' },
		},
		theirs: {
			line: 'playlist = "one_song_loop"',
			promise: 'Bounties {bounty}× for {seconds}s',
			bonusName: 'That song again',
			after: { from: 'gus', text: 'Rage is a great debugger.' },
		},
	},
	fridge: {
		a: 'noor',
		b: 'pip',
		file: 'fridge/README',
		mine: {
			line: 'label: "NOOR. I will know."',
			promise: 'A gold bug appears',
			after: { from: 'kettle', text: 'Noor sets a trap in the fridge. It works.' },
		},
		theirs: {
			line: 'label: "everyone :)"',
			promise: 'Money {income}× for {seconds}s',
			bonusName: 'Shared yoghurt',
			after: { from: 'kettle', text: 'Morale is high. The yoghurt is gone.' },
		},
	},
	comments: {
		a: 'mara',
		b: 'pip',
		file: 'engine.ts',
		mine: {
			line: '// no comments. read it.',
			promise: 'Code {code}× for {seconds}s',
			bonusName: 'Self-documenting',
			after: { from: 'mara', text: 'If you needed a comment, you were not ready.' },
		},
		theirs: {
			line: '// hi!! this adds numbers :D',
			promise: '{cashSeconds}s of money, right now',
			after: { from: 'kettle', text: 'A customer read the comment and tipped.' },
		},
	},
	darkmode: {
		a: 'bix',
		b: 'mara',
		file: 'theme.css',
		mine: {
			line: 'theme: sunshine_blast',
			promise: 'Money {income}× for {seconds}s',
			bonusName: 'Blinding',
			after: { from: 'bix', text: 'It is meant to hurt a little.' },
		},
		theirs: {
			line: 'theme: cave',
			promise: 'Lights out. Code {code}× for {seconds}s',
			bonusName: 'Cave mode',
			after: { from: 'mara', text: 'Finally.' },
		},
	},
	pixels: {
		a: 'bix',
		b: 'gus',
		file: 'button.css',
		mine: {
			line: 'margin-top: 14px',
			promise: 'Money {income}× for {seconds}s',
			bonusName: 'Pixel perfect',
			after: { from: 'kettle', text: 'Bix cried. It is perfect.' },
		},
		theirs: {
			line: 'margin-top: whatever',
			promise: '{codeSeconds}s of code, right now',
			after: { from: 'gus', text: 'Done is better than aligned.' },
		},
	},
	hats: {
		a: 'noor',
		b: 'mara',
		file: 'dress-code.md',
		mine: {
			line: '- bugs must wear hats',
			promise: 'Bounties {bounty}× for {seconds}s',
			bonusName: 'Formal bugs',
			after: { from: 'kettle', text: 'The bugs look very smart. And expensive.' },
		},
		theirs: {
			line: '- wizards must wear hats',
			promise: 'Code {code}× for {seconds}s',
			bonusName: 'Pointy focus',
			after: { from: 'kettle', text: 'Mara was already wearing one.' },
		},
	},
	standup: {
		a: 'gus',
		b: 'bix',
		file: 'calendar.ics',
		mine: {
			line: 'standup: 1 minute, sitting',
			promise: 'Code {code}× for {seconds}s',
			bonusName: 'Sit-down standup',
			after: { from: 'kettle', text: 'Shortest meeting ever recorded.' },
		},
		theirs: {
			line: 'standup: interpretive dance',
			promise: 'A party. Money {income}× for {seconds}s',
			bonusName: 'Dance sync',
			after: { from: 'kettle', text: 'Bix opens with a slow worm.' },
		},
	},
	rewrite: {
		a: 'bot',
		b: 'mara',
		file: 'everything/',
		mine: {
			line: 'rm -r src && regenerate',
			promise: '{codeSeconds}s of code, plus bugs',
			after: { from: 'bot', text: 'Great news! There is more of it now.' },
		},
		theirs: {
			line: 'git restore --my-beautiful-code',
			promise: 'Money {income}× for {seconds}s',
			bonusName: 'Hand-made',
			after: { from: 'mara', text: 'Hands off.' },
		},
	},
	please: {
		a: 'bot',
		b: 'noor',
		file: 'prompts.txt',
		mine: {
			line: 'say "please" to the bot',
			promise: 'Code {code}× for {seconds}s',
			bonusName: 'Good manners',
			after: { from: 'kettle', text: 'Botholomew is blushing in binary.' },
		},
		theirs: {
			line: 'tell the bot it is a duck',
			promise: 'Ducks. Bounties {bounty}× for {seconds}s',
			bonusName: 'Quack mode',
			after: { from: 'kettle', text: 'Quack, said Botholomew, with confidence.' },
		},
	},
	shrink: {
		a: 'bix',
		b: 'bot',
		file: 'brand.svg',
		mine: {
			line: 'logo: bigger',
			promise: 'Money {income}× for {seconds}s',
			bonusName: 'Huge logo',
			after: { from: 'bix', text: 'You can see it from the car park.' },
		},
		theirs: {
			line: 'everything: smaller',
			promise: 'Tiny office. Code {code}× for {seconds}s',
			bonusName: 'Compact',
			after: { from: 'kettle', text: 'We saved on desk space.' },
		},
	},
};
