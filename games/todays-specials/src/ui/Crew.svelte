<script lang="ts">
	// Session 0: the crew.
	import type { Member } from '../core/book.ts';
	import { isBlankMember } from '../core/book.ts';
	import { MAX_PLAYERS } from '../core/session.ts';
	import { callingOf, classOf, cookName, personalityOf } from '../core/tables.ts';
	import { app, newId } from './app.svelte.ts';
	import { spark } from './cards.svelte.ts';
	import Confirm from './Confirm.svelte';
	import Flipper from './Flipper.svelte';
	import Page from './Page.svelte';
	import Sheet from './Sheet.svelte';
	import Trait from './Trait.svelte';

	let editing = $state<string | null>(null);
	let removing = $state.raw<Member | null>(null);
	// The cook on offer for removal, kept apart: the sheet clears `removing` as it closes, before Yes runs.
	let leaving: Member | null = null;
	const member = $derived(app.data.crew.find((m) => m.id === editing));
	const patch = (id: string, change: Partial<Member>) => app.update((d) => ({ ...d, crew: d.crew.map((m) => (m.id === id ? { ...m, ...change } : m)) }));

	const count = $derived(app.data.crew.length);
	const full = $derived(count >= MAX_PLAYERS);

	// A new cook walks in already dealt: a name and three cards. A crew with its own deck
	// flips the three cards itself.
	const add = () => {
		if (full) return;
		const card = () => (app.data.settings.ownDeck ? null : spark());
		const m: Member = { id: newId(), name: cookName(spark()), cls: card(), personality: card(), calling: card(), backstory: '' };
		app.update((d) => ({ ...d, crew: [...d.crew, m] }));
		editing = m.id;
	};
	// A card left empty is thrown away, so the crew never fills up with nobodies.
	const close = () => {
		const id = editing;
		app.update((d) => ({ ...d, crew: d.crew.filter((m) => m.id !== id || !isBlankMember(m)) }));
		editing = null;
	};
	const askRemove = (m: Member) => {
		leaving = m;
		removing = m;
	};
	const remove = () => {
		const gone = leaving;
		if (!gone) return;
		editing = null;
		app.update((d) => ({ ...d, crew: d.crew.filter((m) => m.id !== gone.id) }));
	};
</script>

<Page title="The crew" wide>
	{#snippet footer()}
		{#if count === 0}
			<button type="button" class="btn primary big" onclick={add}>Add the first cook</button>
		{:else}
			<button type="button" class="btn primary big" onclick={() => app.go({ name: app.data.session ? 'session' : 'start' })}>{app.data.session ? 'Back to your session →' : "Next: who's cooking? →"}</button>
			{#if !full}
				<button type="button" class="btn big" onclick={add}>Add another cook</button>
			{/if}
		{/if}
	{/snippet}
	{#if count === 0}
		<p>Nobody works here yet. Each cook arrives with a name, a class, a personality and a calling. Change whatever you like.</p>
	{:else}
		<p role="status"><strong>{count} of {MAX_PLAYERS} cooks.</strong> {full ? 'The kitchen is full.' : 'One is enough to start.'}</p>
	{/if}
	<div class="cards-grid">{#each app.data.crew as m (m.id)}<button type="button" class="note member" onclick={() => (editing = m.id)}><strong>{m.name || 'A cook with no name'}</strong><span>{[m.cls && classOf(m.cls).name, m.personality && personalityOf(m.personality).name, m.calling && callingOf(m.calling).name].filter(Boolean).join(' · ') || 'No cards yet'}</span>{#if m.backstory}<em>{m.backstory}</em>{/if}</button>{/each}</div>

	{#if member}
		{@const id = member.id}
		<Sheet title="Character card" onClose={close}>
			<label for="m-name">Name</label>
			<div class="namer">
				<input id="m-name" value={member.name} maxlength={24} placeholder="Flip, or write your own" oninput={(e) => patch(id, { name: e.currentTarget.value })} />
				<Flipper reveal label="Flip name" className="btn small" onCard={(c) => patch(id, { name: cookName(c) })} />
			</div>
			<Trait label="Class" card={member.cls} info={member.cls && classOf(member.cls)} onCard={(c) => patch(id, { cls: c })} />
			<Trait label="Personality" card={member.personality} info={member.personality && personalityOf(member.personality)} onCard={(c) => patch(id, { personality: c })} />
			<Trait label="Calling" card={member.calling} info={member.calling && callingOf(member.calling)} onCard={(c) => patch(id, { calling: c })} />
			<label for="m-why">Why do you cook? One sentence is enough.</label>
			<textarea id="m-why" rows={3} value={member.backstory} maxlength={220} oninput={(e) => patch(id, { backstory: e.currentTarget.value })}></textarea>
			<p class="hint">On paper: draw yourself.</p>
			<div class="row">
				<button type="button" class="btn primary" onclick={close}>Done</button>
				<button type="button" class="btn danger" onclick={() => member && askRemove(member)}>Remove</button>
			</div>
		</Sheet>
	{/if}
	{#if removing}
		<Confirm title="Remove this cook?" text={`${removing.name || 'This cook'} leaves the crew. Dishes on the Menu keep their name.`} yes="Remove" onClose={() => (removing = null)} onYes={remove} />
	{/if}
</Page>
