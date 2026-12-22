<script lang="ts">
	import { TEXT } from '#config/words/screens.ts';
	import { formatPercent } from '../../game/format.ts';
	import { shareBonus, sharesForIpo } from '../../game/ipo.ts';
	import { session } from '../../state/session.svelte.ts';
	import Dialog from './Dialog.svelte';

	const shares = $derived(sharesForIpo(session.game!));
</script>

<Dialog title={TEXT.ipo.confirmHeading}>
	<p>{TEXT.ipo.confirm}</p>
	<p><strong>{TEXT.funding.ipoShares(shares, formatPercent(shareBonus(shares)))}</strong></p>
	<button type="button" class="button button--primary" onclick={() => session.goPublic()}>{TEXT.ipo.yes}</button>
	<button type="button" class="button button--quiet" onclick={() => session.back()}>{TEXT.ipo.no}</button>
</Dialog>
