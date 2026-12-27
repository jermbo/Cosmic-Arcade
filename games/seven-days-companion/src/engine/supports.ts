// How much must break before something falls? Zombies chew from the outside in, so a block behind
// plates only breaks after one of the plates in front of it.
import type { GameData } from '../config/blocks.ts';
import { isBlock, materialOf } from './cell.ts';
import type { Stage } from './cell.ts';
import { airAt, copyGrid, GROUND, spotOf } from './grid.ts';
import type { Grid } from './grid.ts';
import { breakBlocks, findFalling } from './stability.ts';

export interface Support {
	/** The blocks that must break, in an order that zombies can break them. */
	breaks: number[];
	hitPoints: number;
	/** What falls then. */
	fell: number[];
}

/** Zombies on the ground can hit these layers. */
const REACH_LAYERS = 3;
/** A larger group is a wall. There, only a small piece around each block is tried. */
const MAX_GROUP = 12;
/** Keeps a very large base from taking too long. */
const MAX_CHECKS = 420;

/** All weak groups near the ground, the one that costs the most for the least work first. */
export function findSupports(grid: Grid, stage: Stage, data: GameData): Support[] {
	return new SupportFinder(grid, stage, data).find();
}

/** The worst supports, without the ones that are about the same pillar. */
export function worstSupports(supports: Support[], size: number, count = 6): Support[] {
	const taken = new Set<number>();
	const worst: Support[] = [];
	for (const support of supports) {
		const columns = support.breaks.map((index) => index % (size * size));
		if (worst.length >= count) break;
		if (columns.some((column) => taken.has(column))) continue;
		columns.forEach((column) => taken.add(column));
		worst.push(support);
	}
	return worst;
}

/** The support that is the least work to break and takes this floor with it. Null when nothing near the ground does. */
export function supportUnder(supports: Support[], floor: number): Support | null {
	return supports.filter((support) => support.breaks.includes(floor) || support.fell.includes(floor)).sort((a, b) => a.hitPoints - b.hitPoints)[0] ?? null;
}

class SupportFinder {
	private readonly grid: Grid;
	private readonly stage: Stage;
	private readonly data: GameData;
	private readonly fallsBefore: ReadonlySet<number>;
	private checks = 0;

	constructor(grid: Grid, stage: Stage, data: GameData) {
		this.grid = grid;
		this.stage = stage;
		this.data = data;
		this.fallsBefore = new Set(findFalling(grid, stage, data));
	}

	find(): Support[] {
		const found: Support[] = [];
		for (const group of this.groups()) {
			if (this.checks >= MAX_CHECKS) break;
			if (this.brings(group)) found.push(this.toSupport(this.smallest(group)));
		}
		return found.sort((a, b) => b.fell.length / b.hitPoints - a.fell.length / a.hitPoints);
	}

	/** The groups to try: every pillar as a whole, and small pieces of the walls. */
	private groups(): number[][] {
		const layer = this.grid.size ** 2;
		const groups: number[][] = [];
		let below = new Set<string>();
		for (let z = GROUND; z < GROUND + REACH_LAYERS; z++) {
			const here = new Set<string>();
			for (const cluster of this.clustersOf(z)) {
				const pieces = cluster.length <= MAX_GROUP ? [cluster] : cluster.filter((index) => this.isOpen(index)).map((index) => [index, ...this.sidesOf(index).filter((side) => isBlock(this.grid.cells[side]))]);
				for (const piece of pieces) {
					const key = piece.map((index) => index % layer).sort((a, b) => a - b).join();
					here.add(key);
					// The same pillar one layer up is as strong as here, and less falls.
					if (!below.has(key)) groups.push(piece);
				}
			}
			below = here;
		}
		// Pillars first: when a base is very large, they matter more than walls.
		groups.sort((a, b) => Number(this.isPiece(a)) - Number(this.isPiece(b)));
		const walls = groups.filter((group) => this.isPiece(group));
		const step = Math.max(1, walls.length / (MAX_CHECKS / 2));
		return [...groups.filter((group) => !this.isPiece(group)), ...walls.filter((_, at) => Math.floor(at / step) !== Math.floor((at - 1) / step))];
	}

	private isPiece(group: number[]): boolean {
		return group.some((index) => this.sidesOf(index).some((side) => isBlock(this.grid.cells[side]) && !group.includes(side)));
	}

	private clustersOf(z: number): number[][] {
		const layer = this.grid.size ** 2;
		const seen = new Set<number>();
		const clusters: number[][] = [];
		for (let start = z * layer; start < (z + 1) * layer; start++) {
			if (!isBlock(this.grid.cells[start]) || seen.has(start)) continue;
			const cluster = [start];
			seen.add(start);
			for (const index of cluster) {
				for (const side of this.sidesOf(index)) {
					if (seen.has(side) || !isBlock(this.grid.cells[side])) continue;
					seen.add(side);
					cluster.push(side);
				}
			}
			clusters.push(cluster);
		}
		return clusters;
	}

	private sidesOf(index: number): number[] {
		const { size } = this.grid;
		const { x, y } = spotOf(size, index);
		return [x > 0 ? index - 1 : -1, x < size - 1 ? index + 1 : -1, y > 0 ? index - size : -1, y < size - 1 ? index + size : -1].filter((side) => side >= 0);
	}

	/** True when a zombie can stand next to it. */
	private isOpen(index: number): boolean {
		const sides = this.sidesOf(index);
		return sides.length < 4 || sides.some((side) => !isBlock(this.grid.cells[side]));
	}

	private brings(gone: number[]): boolean {
		this.checks++;
		const next = copyGrid(this.grid);
		for (const index of gone) next.cells[index] = airAt(this.grid.size, index);
		return findFalling(next, this.stage, this.data).some((index) => !this.fallsBefore.has(index));
	}

	/** Puts blocks back one by one, as long as something still falls. The strongest ones go back first. */
	private smallest(group: number[]): number[] {
		let gone = this.inOrder(group);
		for (const index of [...gone].sort((a, b) => this.hitPointsOf(b) - this.hitPointsOf(a))) {
			const less = this.inOrder(gone.filter((other) => other !== index));
			if (less.length === gone.length - 1 && less.length && this.brings(less)) gone = less;
		}
		return gone;
	}

	/** The order from the outside in. It leaves out what nobody can reach. */
	private inOrder(group: number[]): number[] {
		const order = group.filter((index) => this.isOpen(index));
		for (const index of order) for (const side of this.sidesOf(index)) if (group.includes(side) && !order.includes(side)) order.push(side);
		return order;
	}

	private hitPointsOf(index: number): number {
		return this.data.materials[materialOf(this.grid.cells[index], this.stage)].hitPoints;
	}

	private toSupport(breaks: number[]): Support {
		const { fell } = breakBlocks(this.grid, breaks, this.stage, this.data);
		return { breaks, hitPoints: breaks.reduce((sum, index) => sum + this.hitPointsOf(index), 0), fell: fell.filter((index) => !this.fallsBefore.has(index)) };
	}
}
