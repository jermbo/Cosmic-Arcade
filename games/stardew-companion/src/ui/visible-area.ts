/** An iPhone puts its keyboard over the page and does not make the page smaller. This gives CSS the part that you can see. */
export function followVisibleArea() {
	const visible = window.visualViewport;
	if (!visible) return;
	const update = () => {
		const style = document.documentElement.style;
		const isCovered = visible.scale === 1 && window.innerHeight - visible.height > 1;
		if (isCovered) {
			style.setProperty('--visible-top', `${visible.offsetTop}px`);
			style.setProperty('--visible-height', `${visible.height}px`);
		} else {
			style.removeProperty('--visible-top');
			style.removeProperty('--visible-height');
		}
	};
	visible.addEventListener('resize', update);
	visible.addEventListener('scroll', update);
}
