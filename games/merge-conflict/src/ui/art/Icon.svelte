<script lang="ts" module>
	/** Line icons on a 24 by 24 grid. */
	const PATHS = {
		code: 'M8 7 3 12l5 5M16 7l5 5-5 5M13.5 5l-3 14',
		team: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM3 20c0-3.6 2.7-6 6-6s6 2.4 6 6M16.5 11.5a2.8 2.8 0 1 0-1-5.4M17 14.2c2.4.5 4 2.6 4 5.3',
		products: 'M12 3 4 7v10l8 4 8-4V7l-8-4ZM4 7l8 4 8-4M12 11v10',
		funding: 'M12 3c4 2.5 5 7 3.5 12h-7C7 10 8 5.5 12 3ZM8.5 12 5 15v4l3.8-2M15.5 12 19 15v4l-3.8-2M12 18v3M12 8.5v.5',
		mail: 'M3 6h18v12H3V6Zm0 1 9 7 9-7',
		sound: 'M4 9v6h4l5 4V5L8 9H4ZM16.5 8.5c1.8 2 1.8 5 0 7M19 6c3.2 3.4 3.2 8.6 0 12',
		mute: 'M4 9v6h4l5 4V5L8 9H4ZM16 9l5 6M21 9l-5 6',
		menu: 'M4 7h16M4 12h16M4 17h16',
		close: 'M6 6l12 12M18 6 6 18',
		minimize: 'M6 17h12',
		heap: 'M4 7h16M9 7V4h6v3M6 7l1.5 13h9L18 7M10 11v5M14 11v5',
		note: 'M5 3h10l4 4v14H5V3ZM15 3v4h4M8 11h8M8 15h8M8 18h5',
		trophy: 'M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H4c0 3 1.7 4.5 4 4.5M16 6h4c0 3-1.7 4.5-4 4.5M12 13v4M8 20h8M9.5 17h5v3h-5z',
		bug: 'M12 8c3 0 5 2.4 5 6s-2 6-5 6-5-2.4-5-6 2-6 5-6ZM9.5 8.5C9.5 6.5 10.5 5 12 5s2.5 1.5 2.5 3.5M12 10v10M7 12 3 10M7 15H3M7.5 18 4 20.5M17 12l4-2M17 15h4M16.500 18 20 20.500',
		check: 'M4 12.5 9.5 18 20 6.5',
		lock: 'M6 11h12v9H6v-9ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
		download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
		back: 'M14 5 7 12l7 7',
		dice: 'M4 4h16v16H4V4ZM8.500 8.500h.1M15.500 15.500h.1M12 12h.1M15.500 8.500h.1M8.500 15.500h.1',
	} as const;

	export type IconName = keyof typeof PATHS;
</script>

<script lang="ts">
	let { name, size = 22 }: { name: IconName; size?: number } = $props();
</script>

<svg class="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
	<path d={PATHS[name]} />
</svg>

<style>
	.icon {
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
