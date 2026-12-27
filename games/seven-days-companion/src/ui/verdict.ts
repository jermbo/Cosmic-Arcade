// "Will it stand?" in a few words.
import type { StabilityReport } from '../engine/stability.ts';
import { count } from './words.ts';

export interface Verdict {
	look: 'none' | 'danger' | 'warn' | 'safe';
	short: string;
	long: string;
}

export function verdictOf(report: StabilityReport | null): Verdict {
	if (!report) return { look: 'none', short: 'Checking', long: 'Checking…' };
	if (!report.blocks) return { look: 'none', short: 'Empty', long: 'Nothing to check yet' };
	if (report.falls) return { look: 'danger', short: `${report.falls} fall`, long: `${count(report.falls, 'block falls', 'blocks fall')}` };
	if (report.close) return { look: 'warn', short: 'Stands, close', long: 'It stands, but it is close' };
	return { look: 'safe', short: 'Stands', long: 'It stands' };
}
