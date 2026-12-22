// The company value of each invented giant. Your rank on the Big Tech List comes from these.
// How your own value is worked out is in IPO (pace.ts).
import type { GiantId } from '../ids.ts';

export const GIANT_VALUES: Record<GiantId, number> = {
	omnivast: 2_000_000_000_000_000,
	gullet: 600_000_000_000_000,
	panopli: 150_000_000_000_000,
	mungo: 60_000_000_000_000,
	brightsludge: 12_000_000_000_000,
	ferretly: 3_000_000_000_000,
	beigeHeron: 900_000_000_000,
	toast: 200_000_000_000,
	dave: 4_000_000,
};
