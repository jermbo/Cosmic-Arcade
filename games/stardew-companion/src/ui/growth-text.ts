import type { Growth } from '../core/types.ts';

/** "13 days", "8 days (6 when irrigated)" or "Varies". */
export function growthText({ days, irrigatedDays }: Growth): string {
	if (days === null) return 'Varies';
	return `${days} days${irrigatedDays ? ` (${irrigatedDays} when irrigated)` : ''}`;
}
