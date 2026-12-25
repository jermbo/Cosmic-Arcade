// Reads the festivals and the Joja projects.
import type { Festival, JojaData } from '../../src/core/types.ts';
import { SEASONS } from '../../src/core/types.ts';
import type { Gaps } from './gaps.ts';
import type { Pages } from './items.ts';
import { capital, findTables, plain, readTable, section, slug, toNumber } from './wikitext.ts';

export function readFestivals(pages: Pages, gaps: Gaps): Festival[] {
	return SEASONS.flatMap((season) => {
		const table = findTables(section(pages[capital(season)], 'Festivals'))[0];
		return readTable(table.source)
			.slice(1)
			.map(([dayCell, nameCell]) => {
				const [from, to = from] = (plain(dayCell.text) ?? '').split(/[–-]/).map(Number);
				const name = plain(nameCell.text) ?? '';
				const about = plain(section(pages.Festivals, name)) ?? '';
				const place = readPlace(about);
				const time = readTime(about);
				if (!place) gaps.add('Festivals with no place', name);
				if (!time) gaps.add('Festivals with no time', name);
				return { id: slug(name), name, season, from, to, place, time };
			});
	});
}

function readPlace(about: string): string | null {
	const known = ['Pelican Town', 'Cindersap Forest', 'The Beach', 'the Beach', 'the Desert'];
	const [place] = known.filter((name) => about.includes(name)).sort((a, b) => about.indexOf(a) - about.indexOf(b));
	return place ? capital(place) : null;
}

/** "between 9am and 2pm", "from 10am to 2am", "starts at 6:10am and ends at 2am". */
function readTime(about: string): string | null {
	const clock = '(\\d+(?::\\d+)?[ap]m)';
	const match = new RegExp(`(?:between|from|starts at) ${clock}(?: and ends at | and | to |-|–)${clock}`).exec(about);
	return match && `${match[1]} – ${match[2]}`;
}

export function readJoja(pages: Pages): JojaData {
	const membership = toNumber(/Membership for ([\d,]+)g/.exec(plain(pages.JojaMart) ?? '')?.[1]) ?? 0;
	const table = findTables(section(pages.JojaMart, 'Community Development Projects'))[0];
	const projects = readTable(table.source)
		.slice(1)
		.map(([name, description, price]) => ({
			id: slug(plain(name.text) ?? ''),
			name: plain(name.text) ?? '',
			description: (plain(description.text.split('<br')[0]) ?? '').replace(/\.?$/, '.'),
			price: toNumber(plain(price.text)) ?? 0,
		}));
	return { membership, projects };
}
