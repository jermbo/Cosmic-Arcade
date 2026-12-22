<script module lang="ts">
	/** Rounded line icons. */
	const ICONS: Record<string, string> = {
		gear: 'M 12 8.5 C 14 8.5 15.5 10 15.5 12 C 15.5 14 14 15.5 12 15.5 C 10 15.5 8.5 14 8.5 12 C 8.5 10 10 8.5 12 8.5 M 12 3 L 12 5.5 M 12 18.5 L 12 21 M 3 12 L 5.5 12 M 18.5 12 L 21 12 M 5.6 5.6 L 7.4 7.4 M 16.6 16.6 L 18.4 18.4 M 5.6 18.4 L 7.4 16.6 M 16.6 7.4 L 18.4 5.6',
		back: 'M 14 5 L 7 12 L 14 19',
		close: 'M 6 6 L 18 18 M 18 6 L 6 18',
		pause: 'M 8.5 5.5 L 8.5 18.5 M 15.5 5.5 L 15.5 18.5',
		clock: 'M 12 4 C 16.4 4 20 7.6 20 12 C 20 16.4 16.4 20 12 20 C 7.6 20 4 16.4 4 12 C 4 7.6 7.6 4 12 4 M 12 7.5 L 12 12 L 15 14',
		coin: 'M 12 4 C 16.4 4 20 7.6 20 12 C 20 16.4 16.4 20 12 20 C 7.6 20 4 16.4 4 12 C 4 7.6 7.6 4 12 4 M 14.5 9.5 C 12.5 8 9.5 9.2 9.5 12 C 9.5 14.8 12.5 16 14.5 14.5',
		play: 'M 8 5 L 18 12 L 8 19 Z',
		reset: 'M 18.5 9 C 17 6 14.5 4.5 11.5 4.5 C 7.5 4.5 4.5 7.8 4.5 12 C 4.5 16.2 7.8 19.5 12 19.5 C 15.5 19.5 18.4 17.2 19.2 14 M 19 4 L 18.8 9.2 L 13.8 8.8',
		book: 'M 4 5.5 C 7 4.5 10 5 12 6.5 C 14 5 17 4.5 20 5.5 L 20 19 C 17 18 14 18.5 12 20 C 10 18.5 7 18 4 19 Z M 12 6.5 L 12 20',
		home: 'M 4 11 L 12 4.5 L 20 11 M 6.5 9.5 L 6.5 19.5 L 17.5 19.5 L 17.5 9.5 M 10 19.5 L 10 14 L 14 14 L 14 19.5',
		download: 'M 12 4 L 12 15 M 7.5 10.5 L 12 15 L 16.5 10.5 M 5 19.5 L 19 19.5',
	};
</script>

<script lang="ts">
	let { name, size = 22 }: { name: keyof typeof ICONS | string; size?: number } = $props();
</script>

<svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" class="icon">
	<path d={ICONS[name]} fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
</svg>
