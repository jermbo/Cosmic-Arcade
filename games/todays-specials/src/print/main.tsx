/**
 * The printable book (print.html). Every page is a real sheet, so what shows on the screen is
 * what comes out of the printer. Pages shrink their type a little when their words grow.
 */
import '@fontsource/caveat/latin-700.css';
import '@fontsource/caveat/latin-ext-700.css';
import '@fontsource/patrick-hand/latin-400.css';
import '@fontsource/patrick-hand/latin-ext-400.css';
import { StrictMode, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../ui/art.css';
import './print.css';
import { bookPages, contentsOf } from './pages.tsx';
import { Pocket } from './Pocket.tsx';

const SHOW = [
	{ id: 'all', label: 'Everything' },
	{ id: 'book', label: 'The book' },
	{ id: 'cut', label: 'Cut-outs' },
	{ id: 'pocket', label: 'Pocket guide' },
] as const;
type Show = (typeof SHOW)[number]['id'];

/** How large and how small the type may go, as a share of its normal size. */
const LARGEST = 1.16;
const SMALLEST = 0.74;

/** Sizes are relative to the sheet, so a fit found on the screen also holds on paper. */
function fitSheets(root: HTMLElement) {
	for (const paper of root.querySelectorAll<HTMLElement>('.sheet:not(.pocket) .paper')) {
		const content = paper.querySelector<HTMLElement>('.content')!;
		const spills = () => content.scrollHeight > content.clientHeight + 1;
		// A page with room to spare gets larger type, which is easier to read at the table.
		let fit = paper.querySelector('.head') ? LARGEST : 1;
		paper.style.setProperty('--fit', fit.toFixed(2));
		while (fit > SMALLEST && spills()) {
			fit -= 0.02;
			paper.style.setProperty('--fit', fit.toFixed(2));
		}
		paper.dataset.fit = fit.toFixed(2);
		paper.toggleAttribute('data-spills', spills());
	}
}

function Book() {
	const asked = new URLSearchParams(location.search).get('show');
	const [show, setShow] = useState<Show>(SHOW.find((s) => s.id === asked)?.id ?? 'all');
	const [saver, setSaver] = useState(false);
	const book = useRef<HTMLDivElement>(null);
	const pages = bookPages();
	const contents = contentsOf(pages);

	useLayoutEffect(() => {
		const fit = () => book.current && fitSheets(book.current);
		fit();
		void document.fonts.ready.then(fit);
		window.addEventListener('resize', fit);
		return () => window.removeEventListener('resize', fit);
	}, [show]);

	const chosen = pages.map((page, i) => ({ page, number: i + 1 })).filter(({ page }) => show === 'all' || page.group === show);
	const pocket = show === 'all' || show === 'pocket';
	const count = chosen.length + (pocket ? 1 : 0);

	return (
		<>
			<header className="bar">
				<a href="./">← Back to the game</a>
				<div role="group" aria-label="What to print">
					{SHOW.map((s) => (
						<button type="button" key={s.id} aria-pressed={show === s.id} onClick={() => setShow(s.id)}>
							{s.label}
						</button>
					))}
				</div>
				<label>
					<input type="checkbox" checked={saver} onChange={(e) => setSaver(e.target.checked)} /> Save ink
				</label>
				<button type="button" className="go" onClick={() => void document.fonts.ready.then(() => window.print())}>
					Print {count} {count === 1 ? 'page' : 'pages'}
				</button>
				<p>Fits Letter and A4. Choose 100% size, and “Save as PDF” if you want a file.</p>
			</header>
			<main ref={book} className="book" data-ink={saver ? 'saver' : 'color'}>
				{chosen.map(({ page, number }) => (
					<div key={page.key} className="slot">
						{page.render(number, contents)}
					</div>
				))}
				{pocket && (
					<div className="slot">
						<Pocket />
					</div>
				)}
			</main>
		</>
	);
}

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<Book />
	</StrictMode>,
);
