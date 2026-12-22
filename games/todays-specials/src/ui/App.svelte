<script lang="ts">
	// Screens, saving and the back button.
	import { onMount } from 'svelte';
	import { canInstall, isStandalone, promptInstall, setupPwa } from '../app/pwa.ts';
	import { app } from './app.svelte.ts';
	import ChapterPage from './ChapterPage.svelte';
	import Chalkboard from './Chalkboard.svelte';
	import Crew from './Crew.svelte';
	import DishPage from './DishPage.svelte';
	import Done from './Done.svelte';
	import Home from './Home.svelte';
	import Lobby from './Lobby.svelte';
	import Menu from './Menu.svelte';
	import Restaurant from './Restaurant.svelte';
	import Rules from './Rules.svelte';
	import Session from './Session.svelte';
	import Settings from './Settings.svelte';
	import Start from './Start.svelte';

	// Offline use and the Install button (shown only when the browser offers it).
	let installable = $state(false);
	onMount(() => setupPwa(() => (installable = canInstall() && !isStandalone())));

	$effect(() => {
		document.documentElement.classList.toggle('calm', app.saved.settings.calm);
	});

	onMount(() => {
		// The back button steps back inside the game, never out of it.
		history.pushState({ specials: true }, '');
		const onPop = () => {
			history.pushState({ specials: true }, '');
			app.back();
		};
		window.addEventListener('popstate', onPop);
		// Escape works like Back. An open sheet handles its own Escape.
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape' && !e.defaultPrevented && !app.sheetOpen) app.back();
		};
		window.addEventListener('keydown', onKey);
		return () => {
			window.removeEventListener('popstate', onPop);
			window.removeEventListener('keydown', onKey);
		};
	});

	const onInstall = () => void promptInstall().then(() => (installable = canInstall() && !isStandalone()));
	const screen = $derived(app.screen);
</script>

{#key screen.name === 'chapter' ? screen.id : screen.name}
	<div class="app">
		{#if screen.name === 'title'}
			{#if app.saved.places.length > 1}
				<Lobby {installable} {onInstall} />
			{:else}
				<Home {installable} {onInstall} />
			{/if}
		{:else if screen.name === 'home'}
			<Home {installable} {onInstall} />
		{:else if screen.name === 'restaurant'}
			<Restaurant />
		{:else if screen.name === 'crew'}
			<Crew />
		{:else if screen.name === 'start'}
			<Start />
		{:else if screen.name === 'session'}
			<Session />
		{:else if screen.name === 'done'}
			<Done dish={screen.dish} entry={screen.entry} kept={screen.kept} />
		{:else if screen.name === 'menu'}
			<Menu />
		{:else if screen.name === 'dish'}
			<DishPage id={screen.id} />
		{:else if screen.name === 'chalk'}
			<Chalkboard />
		{:else if screen.name === 'rules'}
			<Rules />
		{:else if screen.name === 'chapter'}
			<ChapterPage id={screen.id} />
		{:else if screen.name === 'settings'}
			<Settings />
		{/if}
	</div>
{/key}
