const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];

/** A short, readable number: 940, 1.24K, 38.5M. */
export function formatNumber(value: number): string {
	if (!Number.isFinite(value)) return '∞';
	if (value < 0) return `−${formatNumber(-value)}`;
	if (value < 1000) return String(Math.floor(value));
	let tier = Math.min(SUFFIXES.length - 1, Math.floor(Math.log10(value) / 3));
	let scaled = value / 1000 ** tier;
	// 999.96K reads better as 1M.
	if (scaled >= 999.5 && tier < SUFFIXES.length - 1) {
		tier += 1;
		scaled = 1;
	}
	const digits = scaled < 10 ? 2 : scaled < 100 ? 1 : 0;
	const cut = Math.floor(scaled * 10 ** digits) / 10 ** digits;
	return `${cut.toFixed(digits).replace(/\.0+$|(\.\d*[1-9])0+$/, '$1')}${SUFFIXES[tier]}`;
}

/** A rate keeps one decimal while it is small: 0.6, 4.5, 12. */
export function formatRate(value: number): string {
	if (value >= 100) return formatNumber(value);
	return value.toFixed(value < 10 ? 1 : 0).replace(/\.0$/, '');
}

export function formatPercent(part: number): string {
	return `${Math.round(part * 100)}%`;
}

export function formatTime(seconds: number): string {
	const total = Math.max(0, Math.round(seconds));
	const hours = Math.floor(total / 3600);
	const minutes = Math.floor((total % 3600) / 60);
	if (hours > 0) return `${hours}h ${minutes}m`;
	if (minutes > 0) return `${minutes}m ${String(total % 60).padStart(2, '0')}s`;
	return `${total}s`;
}
