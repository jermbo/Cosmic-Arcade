<script lang="ts">
	import type { CastMember } from '#catalog';
	import Head from './Head.svelte';

	/** A teammate at a desk, or a manager on their feet. The point 0 0 is the floor below them. */
	let {
		person,
		delay = 0,
		standing = false,
		party = false,
		cold = false,
	}: { person: CastMember; delay?: number; standing?: boolean; party?: boolean; cold?: boolean } = $props();

	const shirt = $derived(`var(--shirt-${person.shirt})`);
</script>

<g class="person">
	<ellipse cy="1" rx={standing ? 16 : 27} ry="4.500" fill="var(--art-shadow)" stroke="none" />
	{#if standing}
		<path d="M-6 -14V0M6 -14V0" stroke-width="4" />
		<g class="person__body person__body--idle" style:animation-delay={`${-delay}s`}>
			<path d="M-12 -12C-13 -36 13 -36 12 -12Z" fill={shirt} />
			<rect x="5" y="-27" width="11" height="14" rx="1.500" fill="var(--art-light)" />
			<path d="M7.500 -23H13.500M7.500 -19.500H13.500" />
			<g transform="translate(0 -40)"><Head {person} {party} /></g>
		</g>
	{:else}
		<path d="M-15 -30V-6H15V-30" fill="var(--art-wall-2)" />
		<g class="person__body" style:animation-delay={`${-delay}s`}>
			<path d="M-14 -9C-15 -37 15 -37 14 -9Z" fill={shirt} />
			<g transform="translate(0 -39)"><Head {person} {party} /></g>
			{#if cold}
				<path d="M-10 -30C-4 -25 4 -25 10 -30L11 -26C4 -21 -4 -21 -11 -26ZM5 -25 9 -14" fill="var(--art-pop)" />
			{/if}
		</g>
		<path d="M-22 -12V0M22 -12V0" stroke-width="3" />
		<rect x="-26" y="-16" width="52" height="6" rx="2" fill="var(--art-wood)" />
		<path d="M-11 -16-9 -28H9L11 -16Z" fill="var(--art-metal)" />
		<circle cy="-22" r="2.200" fill="var(--art-screen)" />
		<circle class="person__hand" cx="-17" cy="-17" r="3.200" fill={`var(--skin-${person.skin})`} style:animation-delay={`${-delay}s`} />
		<circle class="person__hand person__hand--other" cx="17" cy="-17" r="3.200" fill={`var(--skin-${person.skin})`} style:animation-delay={`${-delay}s`} />
	{/if}
</g>

<style>
	.person {
		stroke: var(--art-line);
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.person__body {
		animation: bob 1.1s ease-in-out infinite;
	}

	.person__body--idle {
		animation-duration: 2.8s;
	}

	.person__hand {
		animation: type 0.44s ease-in-out infinite;
	}

	.person__hand--other {
		animation-direction: reverse;
	}

	/* Battery saver: people sit still at their desks. */
	:global([data-battery-saver]) :is(.person__body, .person__hand) {
		animation: none;
	}

	@keyframes bob {
		50% {
			translate: 0 -1.8px;
		}
	}

	@keyframes type {
		50% {
			translate: 0 -3px;
		}
	}
</style>
