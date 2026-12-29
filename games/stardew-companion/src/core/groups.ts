/** Adds a value to the list of its key, and makes the list when it is the first one. */
export function push<Key, Value>(groups: Map<Key, Value[]>, key: Key, value: Value) {
	const group = groups.get(key);
	if (group) group.push(value);
	else groups.set(key, [value]);
}
