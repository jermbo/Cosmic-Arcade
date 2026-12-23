<!-- Small line icons, drawn on a 24 by 24 grid. -->
<script lang="ts" module>
	const PATHS = {
		shard: 'M12 2 18 11 12 22 6 11ZM6 11H18M12 2V22',
		pause: 'M8 5V19M16 5V19',
		close: 'M6 6 18 18M18 6 6 18',
		back: 'M14 5 7 12 14 19',
		settings: 'M4 7H11M17 7H20M4 17H7M13 17H20M14 4.5V9.5M10 14.5V19.5',
		goals: 'M6 21V4H17L14.5 8 17 12H6',
		locker: 'M9 4 3 7 5 11 7 10V20H17V10L19 11 21 7 15 4C14 6.5 10 6.5 9 4Z',
		magnet: 'M5 4V12A7 7 0 0 0 19 12V4H15V12A3 3 0 0 1 9 12V4ZM5 8H9M15 8H19',
		shield: 'M12 3 19 6V11C19 16 16 19 12 21 8 19 5 16 5 11V6Z',
		surge: 'M5 12 12 5 19 12M5 19 12 12 19 19',
		install: 'M12 4V15M7 10 12 15 17 10M5 20H19',
		check: 'M5 12.5 10 17.5 19 7',
		lock: 'M7 11V8A5 5 0 0 1 17 8V11M5 11H19V20H5Z',
	};
	export type IconName = keyof typeof PATHS;
</script>

<script lang="ts">
	let { name }: { name: IconName } = $props();
</script>

<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
