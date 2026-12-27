// Saves the text of every wiki page into one file, so build-data.ts can read it with no network.
// Run: see "Update the game data" in the README.
import { writeFileSync } from 'node:fs';

const API = 'https://stardewvalleywiki.com/mediawiki/api.php';
const AGENT = 'stardew-companion-data-script/1.0';
/** The most titles the API takes in one request. */
const TITLES_PER_REQUEST = 50;
/** Be a polite guest: one request at a time, with a rest between them. */
const REST_MS = 1000;
/** How long to wait when the wiki is busy (503). After the last one, the script stops. */
const BUSY_WAITS_MS = [10_000, 20_000, 40_000];
/** Pages outside the main namespace that hold data. */
const EXTRA_PAGES = ['Modding:Items', 'Modding:Object data', 'Modding:Bundles', 'Modding:Gift taste data'];

type WikiPage = { title: string; missing?: boolean; revisions?: { slots: { main: { content: string } } }[] };
type ApiAnswer = {
	error?: { info: string };
	continue?: Record<string, string>;
	query: { pages?: WikiPage[]; allpages?: { title: string }[]; allredirects?: { title: string }[] };
};

const outFile = process.argv[2];
if (!outFile) throw new Error('Give the file to write: node fetch-pages.ts <file.json>');

const titles = [...(await listTitles()), ...EXTRA_PAGES];
console.log(`${titles.length} pages to read.`);

const pages: Record<string, string> = {};
for (let start = 0; start < titles.length; start += TITLES_PER_REQUEST) {
	Object.assign(pages, await readPages(titles.slice(start, start + TITLES_PER_REQUEST)));
	console.log(`  ${Object.keys(pages).length} read`);
}
writeFileSync(outFile, JSON.stringify({ readOn: new Date().toISOString().slice(0, 10), pages }));

async function listTitles(): Promise<string[]> {
	const found: string[] = [];
	let next: Record<string, string> = {};
	do {
		const answer = await ask({ list: 'allpages', apnamespace: '0', apfilterredir: 'nonredirects', aplimit: '500', ...next });
		found.push(...(answer.query.allpages ?? []).map((page) => page.title));
		next = answer.continue ?? {};
	} while (next.apcontinue);
	return found;
}

/** A long answer comes in parts, so this asks on until every page has its text. */
async function readPages(batch: string[]): Promise<Record<string, string>> {
	const texts: Record<string, string> = {};
	let next: Record<string, string> = {};
	do {
		const answer = await ask({ prop: 'revisions', rvprop: 'content', rvslots: 'main', titles: batch.join('|'), ...next });
		for (const page of answer.query.pages ?? []) {
			const text = page.revisions?.[0]?.slots.main.content;
			if (text !== undefined) texts[page.title] = text;
		}
		next = answer.continue ?? {};
	} while (Object.keys(next).length > 0);
	return texts;
}

async function ask(params: Record<string, string>, triesSoFar = 0): Promise<ApiAnswer> {
	await new Promise((resolve) => setTimeout(resolve, REST_MS));
	const body = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', maxlag: '5', ...params });
	const response = await fetch(API, { method: 'POST', body, headers: { 'User-Agent': AGENT } });
	const isJson = response.headers.get('content-type')?.includes('json');
	const isBotCheck = response.headers.has('cf-mitigated');
	if (response.status === 503 && !isBotCheck && triesSoFar < BUSY_WAITS_MS.length) {
		await new Promise((resolve) => setTimeout(resolve, BUSY_WAITS_MS[triesSoFar]));
		return ask(params, triesSoFar + 1);
	}
	// Any other answer, such as a bot check, is a no. The script stops and does not look for a way around it.
	if (!response.ok || !isJson) throw new Error(`The wiki answered ${response.status}. Stopped.`);
	const answer = (await response.json()) as ApiAnswer;
	if (answer.error) throw new Error(`The wiki answered: ${answer.error.info}`);
	return answer;
}
