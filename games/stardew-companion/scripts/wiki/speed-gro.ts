// Reads the growth stages of a crop and the facts of each Speed-Gro. It also checks the rule of the app with the growth calendars of the wiki.
import { daysToGrow } from '../../src/core/growth-stages.ts';
import type { Item, SeedSale, SpeedGro } from '../../src/core/types.ts';
import type { Gaps } from './gaps.ts';
import { cropSection } from './crops.ts';
import { findTables, readTable, slug } from './wikitext.ts';

type Pages = Record<string, string>;

/** The days of each stage, from the table of the crop: "1 day", "2 days". For a crop with two times, it is the one away from water. */
export function readStages(cropsPage: string, name: string): number[] | undefined {
	const [table] = findTables(cropSection(cropsPage, name));
	const days = table && readTable(table.source).map((row) => row.flatMap(({ text }) => /^\s*(\d+) days?\b/.exec(text)?.[1] ?? []).map(Number));
	return days?.find((row) => row.length > 1);
}

/** "speeds crop growth by 10%", and the price of each shop in the table of the page "Fertilizer". */
export function readSpeedGro(name: string, pages: Pages): SpeedGro | undefined {
	const percent = /speeds (?:\[\[Crops\|crop\]\]|crop) growth by (\d+)%/.exec(pages[name] ?? '')?.[1];
	if (!percent) return undefined;
	const row = findTables(pages.Fertilizer).flatMap(({ source }) => readTable(source)).find((cells) => cells[1]?.text.trim() === `[[${name}]]`);
	const sales = [readShop('pierre', row?.[4]?.text), readShop('oasis', row?.[5]?.text)].filter((sale) => sale !== undefined);
	return { percent: Number(percent), sales };
}

function readShop(shop: SeedSale['shop'], text = ''): SeedSale | undefined {
	const price = /\{\{Price\|(\d+)\}\}/.exec(text)?.[1];
	const year = Number(/Year (\d)\+/.exec(text)?.[1] ?? 1);
	const springDay = /Spring (\d+)/.exec(text)?.[1];
	return price ? { shop, price: Number(price), ...(year > 1 ? { fromYear: year } : {}), ...(springDay ? { fromSpringDay: Number(springDay) } : {}) } : undefined;
}

/** With 10%, 20%, 25%, 33%, 35% and 43%, the first harvest must be on the same day as in the calendars of the wiki. */
export function checkCalendars(items: Item[], calendarsPage: string, gaps: Gaps): void {
	const byId = new Map(items.map((item) => [item.id, item]));
	for (const part of calendarsPage.split(/^===(?=\[)/m).slice(1)) {
		const name = /^\[\[([^\]|]+)/.exec(part)?.[1] ?? '';
		const { stages, days: slow, irrigatedDays } = byId.get(slug(name))?.growth ?? {};
		if (!stages || slow === null || slow === undefined) continue;
		for (const { percent, days, isIrrigated } of readCalendar(part)) {
			// Next to water, rice and taro grow 25% faster.
			const mine = daysToGrow(stages, percent + (isIrrigated && irrigatedDays ? 25 : 0));
			if (mine !== days) gaps.add('Growing times where the calendar differs from the rule', `${name}, ${percent}% faster${isIrrigated ? ' next to water' : ''}: ${days} days in the calendar, ${mine} with the rule.`);
		}
	}
}

/** Tea grows on a bush. Speed-Gro does not work on it, and it has no calendar. */
export const hasCalendar = (calendarsPage: string, name: string): boolean => calendarsPage.includes(`===[[${name}]]===`);

/** Each calendar starts on the day that you plant. The first picture that is not a stage is the harvest. A crop of more seasons has a second set, which does not start there. */
export function readCalendar(part: string): { percent: number; days: number; isIrrigated: boolean }[] {
	const seen = new Set<string>();
	return part.split(/!\s*colspan="7"\s*\|\s*/).slice(1).flatMap((calendar) => {
		const title = calendar.split('\n')[0].trim();
		const percent = Number(/^(\d+)%/.exec(title)?.[1]);
		if (!percent || seen.has(title)) return [];
		seen.add(title);
		const pictures = [...calendar.matchAll(/\[\[File:([^\]|]+)\.png/g)].map(([, picture]) => picture);
		const days = pictures.findIndex((picture) => !/Stage \d/.test(picture));
		return days > 0 ? [{ percent, days, isIrrigated: /(?<!un)irrigated/i.test(title) }] : [];
	});
}
