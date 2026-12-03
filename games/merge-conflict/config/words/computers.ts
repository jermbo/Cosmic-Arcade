// The computer and the office of each round, and of a public company. Colours are in look/computers.css.
import type { PlayedRoundId } from '../ids.ts';
import type { ComputerWords } from '../shapes.ts';

export const COMPUTER_WORDS: Record<PlayedRoundId | 'public', ComputerWords> = {
	bootstrapped: { model: 'Kettle One', system: 'KettleOS 1.0', office: 'The Garage', boot: 'Warming the tubes' },
	seed: { model: 'Kettle Colour', system: 'KettleOS 2.0', office: 'Above the Noodle Bar', boot: 'Loading all four colours' },
	seriesA: { model: 'Kettle Desk', system: 'KettleOS 3.0', office: 'A Real Office', boot: 'Installing window shadows' },
	seriesB: { model: 'Kettle Gloss', system: 'KettleOS 4.0', office: 'The Glass Floor', boot: 'Polishing every button' },
	seriesC: { model: 'Kettle Air', system: 'KettleOS 5.0', office: 'The Campus', boot: 'Removing the last screw' },
	public: { model: 'Kettle Gold', system: 'KettleOS Public', office: 'The Tower', boot: 'Engraving your name' },
};
