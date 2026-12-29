// The address of a screen: #/item/parsnip is the screen "item" with the ID "parsnip".

export type Route = { screen: string; id: string | null };

export function readAddress(hash: string): Route {
	const [screen, id] = hash.replace(/^#\/?/, '').split('/');
	return { screen: screen || 'search', id: id ? decode(id) : null };
}

export function link(screen: string, id?: string): string {
	return `#/${screen}${id ? `/${encodeURIComponent(id)}` : ''}`;
}

/** A link that was cut off, such as "#/item/%", has no ID that we can read. */
function decode(text: string): string | null {
	try {
		return decodeURIComponent(text);
	} catch {
		return null;
	}
}
