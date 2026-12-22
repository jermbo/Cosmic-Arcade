<!-- The big carving in the wall of a room, in lines. Drawn twice by Temple.svelte: once cut, once full of light. -->
<script module lang="ts">
	import { pointsAround, starPath } from './shapes.ts';
	import type { Point } from './shapes.ts';

	const MIDDLE: Point = [500, 520];
	const line = (points: Point[]) => `M ${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ')}`;

	/** Lines from one ring to another, like sun rays. */
	const rays = (count: number, near: number, far: number) =>
		pointsAround(count, near, MIDDLE)
			.map((from, index) => line([from, pointsAround(count, far, MIDDLE)[index]]))
			.join(' ');

	/** Rows of waves, for the well. */
	const waves = Array.from({ length: 6 }, (_, row) => {
		const y = 1560 + row * 88;
		return `M ${110 + (row % 2) * 40} ${y} ${Array.from({ length: 5 }, () => 'q 40 -34 80 0 t 80 0').join(' ')}`;
	}).join(' ');

	/** A tree that splits in two again and again. Leaves sit on the last branches. */
	function growTree(): { branches: string; leaves: string } {
		const branches: string[] = [];
		const leaves: string[] = [];
		const grow = ([x, y]: Point, angle: number, length: number, depth: number) => {
			const end: Point = [x + Math.cos(angle) * length, y + Math.sin(angle) * length];
			const bend: Point = [(x + end[0]) / 2 + Math.sin(angle) * length * 0.14, (y + end[1]) / 2 - Math.cos(angle) * length * 0.14];
			branches.push(`M ${x.toFixed(0)} ${y.toFixed(0)} Q ${bend[0].toFixed(0)} ${bend[1].toFixed(0)} ${end[0].toFixed(0)} ${end[1].toFixed(0)}`);
			if (depth === 0) {
				const [tipX, tipY] = [Math.cos(angle) * 30, Math.sin(angle) * 30];
				const [sideX, sideY] = [-tipY * 0.45, tipX * 0.45];
				leaves.push(`M ${end[0].toFixed(0)} ${end[1].toFixed(0)} q ${(tipX / 2 + sideX).toFixed(0)} ${(tipY / 2 + sideY).toFixed(0)} ${tipX.toFixed(0)} ${tipY.toFixed(0)} q ${(-tipX / 2 - sideX).toFixed(0)} ${(-tipY / 2 - sideY).toFixed(0)} ${(-tipX).toFixed(0)} ${(-tipY).toFixed(0)}`);
				return;
			}
			grow(end, angle - 0.42, length * 0.77, depth - 1);
			grow(end, angle + 0.4, length * 0.79, depth - 1);
		};
		grow([500, 900], -Math.PI / 2, 200, 5);
		return { branches: branches.join(' '), leaves: leaves.join(' ') };
	}
	const tree = growTree();
	/** Vines that hang beside the door, down to the floor. */
	const vines = [150, 262, 742, 858].map((x, index) => {
		const drops = 6 + (index % 3) * 2;
		return `M ${x} 560 ${Array.from({ length: drops }, (_, step) => `q ${step % 2 ? -34 : 34} 70 0 140 m 0 -60 q ${step % 2 ? 40 : -40} -6 ${step % 2 ? 52 : -52} 34 m ${step % 2 ? -52 : 52} 26`).join(' ')}`;
	}).join(' ');

	/** Star signs: points, and the lines between them. */
	const SIGNS: Point[][] = [
		[[150, 1480], [235, 1430], [330, 1475], [395, 1560], [300, 1620]],
		[[610, 1740], [700, 1660], [800, 1690], [860, 1590], [780, 1510]],
		[[170, 1830], [260, 1900], [380, 1860], [470, 1950], [590, 1930]],
	];
	const planets = [
		{ ring: 150, angle: 200, size: 12 },
		{ ring: 225, angle: 325, size: 17 },
		{ ring: 300, angle: 235, size: 14 },
		{ ring: 370, angle: 290, size: 20 },
	].map(({ ring, angle, size }) => ({ at: pointsAround(1, ring, MIDDLE, angle)[0], size }));
</script>

<script lang="ts">
	import type { Room } from '../feel/rooms.ts';

	let { id }: { id: Room['id'] } = $props();
</script>

{#if id === 'gate'}
	<circle cx={MIDDLE[0]} cy={MIDDLE[1]} r="215" />
	<circle cx={MIDDLE[0]} cy={MIDDLE[1]} r="240" />
	<path d={rays(48, 258, 285)} />
	<path d={rays(16, 300, 365)} />
	<path d="M 200 1880 H 800 M 240 1930 H 760 M 280 1980 H 720" />
{:else if id === 'well'}
	{#each [130, 175, 230, 295, 370] as radius (radius)}<ellipse cx={MIDDLE[0]} cy={MIDDLE[1]} rx={radius} ry={radius * 0.94} />{/each}
	<path d={waves} />
{:else if id === 'garden'}
	<path d={tree.branches} />
	<path d={tree.leaves} />
	<path d={vines} />
{:else if id === 'stars'}
	{#each planets as { at, size }, index (size)}
		<circle cx={MIDDLE[0]} cy={MIDDLE[1]} r={150 + index * 74} />
		<circle class="dot" cx={at[0]} cy={at[1]} r={size} />
	{/each}
	<path d={starPath(8, 105, 40, 0.02, MIDDLE)} />
	{#each SIGNS as sign, index (index)}
		<path d={line(sign)} />
		{#each sign as [x, y] (x)}<circle class="dot" cx={x} cy={y} r="11" />{/each}
	{/each}
{:else}
	<path d={starPath(24, 375, 262, 0.02, MIDDLE)} />
	<circle cx={MIDDLE[0]} cy={MIDDLE[1]} r="240" />
	<circle cx={MIDDLE[0]} cy={MIDDLE[1]} r="205" />
	<path d={starPath(24, 190, 150, 0.02, MIDDLE)} />
	<path d="M 130 2060 V 1560 M 230 2060 V 1640 M 770 2060 V 1640 M 870 2060 V 1560 M 330 2060 V 1720 M 670 2060 V 1720" />
	{#each [[130, 1515], [230, 1595], [330, 1675], [670, 1675], [770, 1595], [870, 1515]] as [x, y] (x)}<path d="M {x} {y - 34} q 24 34 0 56 q -24 -22 0 -56" />{/each}
{/if}
