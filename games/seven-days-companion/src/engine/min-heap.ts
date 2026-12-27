/** A list that always gives back the cheapest entry first. */
export class MinHeap {
	private readonly values: number[] = [];
	private readonly costs: number[] = [];

	get size(): number {
		return this.values.length;
	}

	push(value: number, cost: number) {
		let at = this.values.length;
		this.values.push(value);
		this.costs.push(cost);
		while (at > 0) {
			const parent = (at - 1) >> 1;
			if (this.costs[parent] <= cost) break;
			this.values[at] = this.values[parent];
			this.costs[at] = this.costs[parent];
			at = parent;
		}
		this.values[at] = value;
		this.costs[at] = cost;
	}

	pop(): { value: number; cost: number } {
		const top = { value: this.values[0], cost: this.costs[0] };
		const value = this.values.pop()!;
		const cost = this.costs.pop()!;
		const count = this.values.length;
		if (!count) return top;
		let at = 0;
		for (;;) {
			let child = at * 2 + 1;
			if (child >= count) break;
			if (child + 1 < count && this.costs[child + 1] < this.costs[child]) child++;
			if (this.costs[child] >= cost) break;
			this.values[at] = this.values[child];
			this.costs[at] = this.costs[child];
			at = child;
		}
		this.values[at] = value;
		this.costs[at] = cost;
		return top;
	}
}
