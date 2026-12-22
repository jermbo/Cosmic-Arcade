<script lang="ts">
	import type { CastMember } from '#catalog';

	/** A head of radius 10 around the point 0 0, for use inside an SVG. */
	let { person, party = false }: { person: CastMember; party?: boolean } = $props();

	const robot = $derived(person.gear === 'antenna' && person.shirt === 'bot');
	const skin = $derived(`var(--skin-${person.skin})`);
	const hair = $derived(`var(--hair-${person.hairTone})`);
</script>

<g class="head">
	{#if robot}
		<path d="M0 -11V-17" />
		<circle cx="0" cy="-18" r="2.4" fill="var(--art-pop)" />
		<rect x="-13" y="-4" width="3" height="8" rx="1" fill="var(--art-metal)" />
		<rect x="10" y="-4" width="3" height="8" rx="1" fill="var(--art-metal)" />
		<rect x="-10.5" y="-11" width="21" height="21" rx="5" fill="var(--art-metal)" />
		<rect x="-7.5" y="-6.5" width="15" height="10" rx="3" fill="var(--art-line)" />
		<g class="head__eyes">
			<circle cx="-3.5" cy="-1.5" r="1.8" fill="var(--art-screen)" stroke="none" />
			<circle cx="3.5" cy="-1.5" r="1.8" fill="var(--art-screen)" stroke="none" />
		</g>
		<path d="M-4 6.500H4" />
	{:else}
		{#if person.hair === 'long'}
			<path d="M-12 -2C-13 -16 13 -16 12 -2L13 12H6L-6 12H-13Z" fill={hair} />
		{:else if person.hair === 'bob'}
			<path d="M-12.500 6C-15 -17 15 -17 12.500 6L8 7H-8Z" fill={hair} />
		{:else if person.hair === 'bun'}
			<circle cx="0" cy="-12" r="5" fill={hair} />
		{/if}
		<circle r="10" fill={skin} />
		{#if person.hair === 'tuft'}
			<path d="M-10 -2C-10 -11 -3 -12 0 -10.500C0 -14 5 -16 7 -13C5 -12 5 -11 6 -9.500C9 -8 10 -5 10 -2C5 -6 -4 -6 -10 -2Z" fill={hair} />
		{:else if person.hair === 'curls'}
			<path d="M-10.500 -1C-15 -5 -10 -11 -7 -9C-8 -15 -1 -16 0 -11.500C2 -16 9 -14 7 -9C11 -11 15 -4 10.500 -1C7 -6 -7 -6 -10.500 -1Z" fill={hair} />
		{:else if person.hair === 'flat'}
			<path d="M-10 -2V-9C-6 -13 8 -13 10 -8V-2C7 -6 -6 -6 -10 -2Z" fill={hair} />
		{:else if person.hair === 'spikes'}
			<path d="M-10 -3-11 -12-6 -9-4 -16 0 -10 5 -16 6 -9 12 -12 10 -3C5 -6 -5 -6 -10 -3Z" fill={hair} />
		{:else if person.hair === 'long' || person.hair === 'bob' || person.hair === 'bun'}
			<path d="M-10 -1C-10 -14 10 -14 10 -1C6 -4 2 -8 1 -9C-2 -5 -6 -3 -10 -1Z" fill={hair} />
		{:else}
			<path d="M-9.600 1C-11 -1 -10 -4 -8.500 -5M9.600 1C11 -1 10 -4 8.500 -5" stroke={hair} stroke-width="2.600" fill="none" />
		{/if}
		<g class="head__eyes">
			<circle cx="-3.600" cy="0.500" r="1.500" fill="var(--art-line)" stroke="none" />
			<circle cx="3.600" cy="0.500" r="1.500" fill="var(--art-line)" stroke="none" />
		</g>
		<path d={person.gear === 'moustache' || person.gear === 'wizard' ? 'M-2 6.500H2' : 'M-3 4.500Q0 7.500 3 4.500'} fill="none" />
	{/if}

	{#if party}
		<path d="M-6 -9 1 -24 7 -9Z" fill="var(--art-pop)" />
		<circle cx="1" cy="-24" r="2" fill="var(--art-light)" />
	{:else if person.gear === 'cap'}
		<path d="M-10 -4C-10 -15 10 -15 10 -4Z" fill="var(--shirt-intern)" />
		<path d="M5 -4.500H16" stroke-width="3" />
	{:else if person.gear === 'headphones'}
		<path d="M-11.500 1C-14 -18 14 -18 11.500 1" fill="none" stroke-width="2.600" />
		<rect x="-14" y="-3" width="5.500" height="10" rx="2.500" fill="var(--art-pop)" />
		<rect x="8.500" y="-3" width="5.500" height="10" rx="2.500" fill="var(--art-pop)" />
	{:else if person.gear === 'wizard'}
		<path d="M-13 -6C-4 -10 4 -10 13 -6C8 -9 7 -17 9 -25C1 -22 -5 -15 -7 -8.500Z" fill="var(--shirt-wizard)" />
		<path d="M1 -17 2.200 -14.500 4.800 -14.200 2.800 -12.600 3.400 -10 1 -11.400" fill="none" stroke="var(--art-pop)" />
	{:else if person.gear === 'glass'}
		<circle cx="4" cy="0.500" r="5" fill="rgb(255 255 255 / 0.25)" />
		<path d="M7.500 4 13 11" stroke-width="2.600" />
	{:else if person.gear === 'beret'}
		<path d="M-12 -6C-14 -16 6 -18 12 -9C4 -8 -4 -7 -12 -6Z" fill="var(--art-pop)" />
		<path d="M0 -14.500V-17.500" />
	{:else if person.gear === 'tie'}
		<path d="M-7 -3H-1V3H-7ZM1 -3H7V3H1ZM-1 -0.500H1" fill="none" />
	{:else if person.gear === 'lanyard'}
		<path d="M-7 8 0 17 7 8" fill="none" stroke="var(--art-pop)" stroke-width="2" />
	{:else if person.gear === 'moustache'}
		<path d="M-7 5.500C-4 1.500 -1 3 0 4C1 3 4 1.500 7 5.500C3 6 1 5.500 0 5C-1 5.500 -3 6 -7 5.500Z" fill="var(--art-line)" />
		<path d="M-11 -7H11M-7 -7V-12H7V-7" fill="var(--shirt-qa)" />
	{:else if person.gear === 'pearls'}
		<path d="M-6 9.500Q0 15 6 9.500" fill="none" stroke="var(--art-light)" stroke-width="2.800" stroke-dasharray="0.1 3.600" stroke-linecap="round" />
	{/if}
</g>

<style>
	.head {
		stroke: var(--art-line);
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.head__eyes {
		transform-box: fill-box;
		transform-origin: center;
		animation: blink 4.7s infinite;
	}

	/* Battery saver: no blinks. */
	:global([data-battery-saver]) .head__eyes {
		animation: none;
	}

	@keyframes blink {
		0%,
		94%,
		100% {
			transform: scaleY(1);
		}
		96% {
			transform: scaleY(0.1);
		}
	}
</style>
