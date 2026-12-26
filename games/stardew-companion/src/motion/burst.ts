// The little party when you check something off: the check lands like a stamp and pixels fly out of the box.

const wantsLess = window.matchMedia('(prefers-reduced-motion: reduce)');
const COLORS = ['#f4bf38', '#5fa83f', '#f08fb0', '#6fd3e8', '#ef8b2c', '#fbf6e6'];

export function stamp(box: Element) {
	if (wantsLess.matches) return;
	box.animate([{ transform: 'scale(1.7) rotate(-14deg)' }, { transform: 'scale(0.88) rotate(3deg)', offset: 0.55 }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
}

export function burst(from: Element, count: number) {
	if (wantsLess.matches) return;
	const { left, top, width, height } = from.getBoundingClientRect();
	for (let at = 0; at < count; at++) {
		const pixel = document.createElement('i');
		const size = 4 + Math.floor(Math.random() * 3) * 2;
		const color = COLORS[at % COLORS.length];
		pixel.style.cssText = `position:fixed;z-index:9;pointer-events:none;left:${left + width / 2 - size / 2}px;top:${top + height / 2 - size / 2}px;width:${size}px;height:${size}px;background:${color};box-shadow:0 0 0 1px #2b1a12`;
		document.body.append(pixel);
		const angle = (at / count + Math.random() * 0.08) * Math.PI * 2;
		const reach = (28 + Math.random() * 40) * (count > 12 ? 1.9 : 1);
		const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
		pixel
			.animate(
				[
					{ transform: 'none', easing: 'cubic-bezier(0.1, 0.8, 0.4, 1)' },
					{ transform: `translate(${x}px, ${y}px) rotate(90deg)`, opacity: 1, offset: 0.5, easing: 'ease-in' },
					{ transform: `translate(${x * 1.15}px, ${y + 46}px) rotate(180deg)`, opacity: 0 },
				],
				{ duration: 520 + Math.random() * 260 },
			)
			.finished.finally(() => pixel.remove());
	}
}
