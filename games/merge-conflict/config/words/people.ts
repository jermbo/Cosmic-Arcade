// The name and job of each person in the story.
import type { CastId } from '../ids.ts';
import type { PersonWords } from '../shapes.ts';

export const PEOPLE_WORDS: Record<CastId, PersonWords> = {
	boss: { name: 'You', role: 'Founder' },
	pip: { name: 'Pip Larkin', role: 'Intern' },
	gus: { name: 'Gus Odum', role: 'Developer' },
	noor: { name: 'Noor Sallis', role: 'QA Tester' },
	mara: { name: 'Mara Vint', role: 'Senior Wizard' },
	bix: { name: 'Bix Alder', role: 'Designer' },
	bot: { name: 'Botholomew', role: 'Code Bot' },
	priya: { name: 'Priya Mott', role: 'Product Lead' },
	otto: { name: 'Otto Fennel', role: 'People Lead' },
	mudge: { name: 'Inspector Mudge', role: 'Bug Inspector' },
	juno: { name: 'Juno Pell', role: 'Office Manager' },
	rhonda: { name: 'Rhonda Stakes', role: 'Heap Capital' },
	mum: { name: 'Mum', role: 'Your mum' },
	kettle: { name: 'KettleOS', role: 'Your computer' },
};
