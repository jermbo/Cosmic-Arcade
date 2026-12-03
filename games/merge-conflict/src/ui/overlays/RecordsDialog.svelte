<script lang="ts">
	import { TEXT } from '#config/words/screens.ts';
	import { formatNumber, formatTime } from '../../game/format.ts';
	import { withRunBests } from '../../game/records.ts';
	import { session } from '../../state/session.svelte.ts';
	import Dialog from './Dialog.svelte';

	const records = $derived(session.game ? withRunBests(session.records, session.game) : session.records);
	// Totals of the company that runs now are not in the records yet.
	const conflicts = $derived(records.conflicts + (session.game?.stats.conflicts ?? 0));
	const taps = $derived(records.taps + (session.game?.stats.taps ?? 0));

	const rows = $derived([
		[TEXT.records.fastest, records.fastestIpo === null ? TEXT.records.none : formatTime(records.fastestIpo)],
		[TEXT.records.value, `${TEXT.currency}${formatNumber(records.biggestValue)}`],
		[TEXT.records.ipos, formatNumber(records.ipos)],
		[TEXT.records.squashed, formatNumber(records.mostSquashed)],
		[TEXT.records.combo, records.bestCombo > 1 ? `×${records.bestCombo}` : TEXT.records.none],
		[TEXT.records.conflicts, formatNumber(conflicts)],
		[TEXT.records.taps, formatNumber(taps)],
	]);
</script>

<Dialog title={TEXT.records.heading}>
	<dl class="rows">
		{#each rows as [label, value] (label)}
			<div class="rows__row">
				<dt>{label}</dt>
				<dd class="number">{value}</dd>
			</div>
		{/each}
	</dl>
	<button type="button" class="button button--primary" onclick={() => session.back()}>{TEXT.records.close}</button>
</Dialog>

<style>
	.rows {
		display: grid;
		gap: 2px;
		margin: 0;
	}

	.rows__row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--space-3);
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius-small);
		background: var(--win-alt);
		font-size: var(--text-body);
	}

	.rows dd {
		margin: 0;
		font-size: var(--text-large);
		font-weight: 700;
		white-space: nowrap;
	}
</style>
