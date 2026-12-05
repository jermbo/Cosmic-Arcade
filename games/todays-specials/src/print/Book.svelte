<script lang="ts" module>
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
</script>

<script lang="ts">
	/**
	 * The printable book (print.html). Every page is a real sheet, so what shows on the screen is
	 * what comes out of the printer. Pages shrink their type a little when their words grow.
	 */
	import BookPage from './BookPage.svelte';
	import { bookPages, contentsOf } from './pages.ts';
	import Pocket from './Pocket.svelte';

	const asked = new URLSearchParams(location.search).get('show');
	let show = $state<Show>(SHOW.find((s) => s.id === asked)?.id ?? 'all');
	let saver = $state(false);
	let book: HTMLElement;
	const pages = bookPages();
	const contents = contentsOf(pages);

	$effect(() => {
		void show;
		const fit = () => book && fitSheets(book);
		fit();
		void document.fonts.ready.then(fit);
		window.addEventListener('resize', fit);
		return () => window.removeEventListener('resize', fit);
	});

	const chosen = $derived(pages.map((page, i) => ({ page, number: i + 1 })).filter(({ page }) => show === 'all' || page.group === show));
	const pocket = $derived(show === 'all' || show === 'pocket');
	const count = $derived(chosen.length + (pocket ? 1 : 0));
</script>

<header class="bar">
	<a href="./">← Back to the game</a>
	<div role="group" aria-label="What to print">
		{#each SHOW as s (s.id)}
			<button type="button" aria-pressed={show === s.id} onclick={() => (show = s.id)}>{s.label}</button>
		{/each}
	</div>
	<label><input type="checkbox" checked={saver} onchange={(e) => (saver = e.currentTarget.checked)} /> Save ink</label>
	<button type="button" class="go" onclick={() => void document.fonts.ready.then(() => window.print())}>Print {count} {count === 1 ? 'page' : 'pages'}</button>
	<p>Fits Letter and A4. Choose 100% size, and “Save as PDF” if you want a file.</p>
</header>
<main bind:this={book} class="book" data-ink={saver ? 'saver' : 'color'}>
	{#each chosen as { page, number } (page.key)}
		<div class="slot"><BookPage id={page.key} {number} {contents} /></div>
	{/each}
	{#if pocket}
		<div class="slot"><Pocket /></div>
	{/if}
</main>
