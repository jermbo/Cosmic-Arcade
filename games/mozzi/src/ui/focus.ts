/**
 * Focuses an element as it mounts (like React's autoFocus): always, not only when
 * nothing else has focus, and without an autofocus attribute in the page.
 */
export function autofocus(node: HTMLElement, on: boolean = true) {
	if (on) node.focus();
}
