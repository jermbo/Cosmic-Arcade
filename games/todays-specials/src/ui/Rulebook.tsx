/** The rules, inside the app: the short version, the chapters and the way to the printed book. */
import { useApp } from './app-context.ts';
import { Page } from './bits.tsx';
import { CHAPTERS } from './chapters.ts';
import { Markdown } from './Markdown.tsx';

export function Rules() {
	const { go } = useApp();
	return (
		<Page title="The rules" wide>
			<section className="note short-rules">
				<strong>The short version</strong>
				<ol className="steps">
					<li>
						<b>Job.</b> Four flips: client, event, location and urgency.
					</li>
					<li>
						<b>Explore.</b> Each flip is a situation. Answer its question. An ingredient you get comes with a name you can change.
					</li>
					<li>
						<b>Cook.</b> One card for each ingredient, one cook at a time, 30 seconds each.
					</li>
					<li>
						<b>Present.</b> Pitch the dish in character, then flip for the client's reaction.
					</li>
				</ol>
				<p className="hint">Playing alone works the same way. Rather flip real cards? Turn on "My own deck" in Settings.</p>
			</section>

			<a className="print-card" href="print.html">
				<strong>Print the book</strong>
				<span>The whole zine, cut-out cards and a pocket guide that folds from one sheet.</span>
			</a>

			<h2>Chapters</h2>
			<ol className="cards-grid chapters">
				{CHAPTERS.map((c, i) => (
					<li key={c.id}>
						<button type="button" className="note" onClick={() => go({ name: 'chapter', id: c.id })}>
							<strong>
								{i + 1}. {c.title}
							</strong>
							<span>{c.summary}</span>
						</button>
					</li>
				))}
			</ol>
		</Page>
	);
}

export function ChapterPage({ id }: { id: string }) {
	const { go } = useApp();
	const at = CHAPTERS.findIndex((c) => c.id === id);
	const current = CHAPTERS[at];
	if (!current) return <Page title="The rules">That chapter is not in the book.</Page>;
	const previous = CHAPTERS[at - 1];
	const next = CHAPTERS[at + 1];
	return (
		<Page
			key={id}
			title={current.title}
			footer={
				<>
					{previous && (
						<button type="button" className="btn" onClick={() => go({ name: 'chapter', id: previous.id })}>
							← {previous.title}
						</button>
					)}
					{next && (
						<button type="button" className="btn primary" onClick={() => go({ name: 'chapter', id: next.id })}>
							{next.title} →
						</button>
					)}
				</>
			}
		>
			<article className="reading">
				<Markdown blocks={current.blocks} />
			</article>
		</Page>
	);
}
