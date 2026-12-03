import type { ProductDef, ProductJob } from '#catalog';
import { TEXT } from '#config/words/screens.ts';
import { formatPercent } from '../../game/format.ts';
import { marketFactor } from '../../game/jobs.ts';
import type { ProductState } from '../../game/types.ts';

type JobOf<Kind extends ProductJob['kind']> = Extract<ProductJob, { kind: Kind }>;

/** What the job of a live product does right now. Null shows the plain text of the job. */
const STATUS: { [Kind in ProductJob['kind']]: (job: JobOf<Kind>, live: ProductState, time: number) => string | null } = {
	steady: () => null,
	invoice: (job, live) => TEXT.products.nextInvoice(Math.ceil(job.everySeconds - live.timer)),
	antibug: (job, live) =>
		TEXT.products.antibug(formatPercent(Math.min(job.maxRateCut, job.rateCut * live.level)), formatPercent(job.bountyBoost * live.level)),
	codeBoost: (job, live) => TEXT.products.codeBoost(formatPercent(job.perLevel * live.level)),
	volatile: (job, _live, time) => `${TEXT.products.market} ×${marketFactor(job.low, job.high, job.period, time).toFixed(2)}`,
	halo: (job, live) => TEXT.products.halo(formatPercent(job.perLevel * live.level)),
};

export function jobStatus(product: ProductDef, live: ProductState, time: number): string | null {
	// Each entry takes its own kind of job, and the key is that kind.
	const status = STATUS[product.job.kind] as (job: ProductJob, live: ProductState, time: number) => string | null;
	return status(product.job, live, time);
}
