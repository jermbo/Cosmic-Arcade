/**
 * Moves an element to the end of <body>, like a portal. Fixed parts go there:
 * the screen's fade-in animation makes its own box for fixed parts, which shifts them.
 */
export function portal(node: HTMLElement) {
	document.body.appendChild(node);
	return {
		destroy() {
			node.remove();
		},
	};
}
