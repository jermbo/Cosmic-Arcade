/** Must match the `.game-strip` width transition in GameStrip.astro. */
const STRIP_MS = 340;
const SCROLL_PAD_PX = 20;
const PHONE_QUERY = "(max-width: 640px)";

const reducedMotion = () =>
	matchMedia("(prefers-reduced-motion: reduce)").matches;
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const clamp = (value: number, min: number, max: number) =>
	Math.max(min, Math.min(value, max));

function toPx(value: string, fontSize: number) {
	const n = parseFloat(value);
	return value.trim().endsWith("rem") ? n * fontSize : n;
}

/**
 * Desktop and tablet: one strip is open at a time; the row scrolls in step with the
 * width transition so the two never fight. Phone: every strip is a card in a
 * scroll-snap carousel and the active card follows the scroll position.
 */
export function initStripsRow(root: HTMLElement) {
	const track = root.querySelector<HTMLElement>("[data-strips-track]");
	if (!track) return;

	const strips = [...root.querySelectorAll<HTMLElement>("[data-strip]")];
	if (strips.length === 0) return;

	const prev = root.querySelector<HTMLButtonElement>("[data-strips-prev]");
	const next = root.querySelector<HTMLButtonElement>("[data-strips-next]");
	const dots = [
		...root.querySelectorAll<HTMLButtonElement>("[data-strips-dot]"),
	];
	const phone = matchMedia(PHONE_QUERY);

	let activeIndex = Math.max(
		0,
		strips.findIndex((strip) => strip.classList.contains("game-strip--open")),
	);
	let scrollFrame = 0;

	const stopScrollAnimation = () => {
		cancelAnimationFrame(scrollFrame);
		scrollFrame = 0;
	};

	const animateScrollTo = (target: number) => {
		stopScrollAnimation();
		const from = track.scrollLeft;
		if (reducedMotion() || Math.abs(target - from) < 1) {
			track.scrollLeft = target;
			return;
		}
		const start = performance.now();
		const step = (now: number) => {
			const t = Math.min(1, (now - start) / STRIP_MS);
			track.scrollLeft = from + (target - from) * easeOutCubic(t);
			scrollFrame = t < 1 ? requestAnimationFrame(step) : 0;
		};
		scrollFrame = requestAnimationFrame(step);
	};

	/** Scroll position that shows strip `index` once its width transition has finished. */
	const stripTarget = (index: number) => {
		const rootStyle = getComputedStyle(document.documentElement);
		const fontSize = parseFloat(rootStyle.fontSize) || 16;
		const closed = toPx(rootStyle.getPropertyValue("--strip-closed"), fontSize);
		const open = toPx(rootStyle.getPropertyValue("--strip-open"), fontSize);
		const gap = parseFloat(getComputedStyle(track).columnGap) || 0;

		const start = strips[0]!.offsetLeft + index * (closed + gap);
		const end = start + open;
		const viewport = track.clientWidth;
		const current = track.scrollLeft;

		let target = current;
		if (
			start - SCROLL_PAD_PX < current ||
			open + SCROLL_PAD_PX * 2 > viewport
		) {
			target = start - SCROLL_PAD_PX;
		} else if (end + SCROLL_PAD_PX > current + viewport) {
			target = end + SCROLL_PAD_PX - viewport;
		}
		return clamp(target, 0, track.scrollWidth - viewport);
	};

	const cardTarget = (index: number) => {
		const pad =
			parseFloat(getComputedStyle(track).scrollPaddingInlineStart) || 0;
		return strips[index]!.offsetLeft - pad;
	};

	const nearestCard = () => {
		if (track.scrollLeft >= track.scrollWidth - track.clientWidth - 2)
			return strips.length - 1;
		let best = 0;
		let bestDistance = Infinity;
		strips.forEach((_, i) => {
			const distance = Math.abs(cardTarget(i) - track.scrollLeft);
			if (distance < bestDistance) {
				best = i;
				bestDistance = distance;
			}
		});
		return best;
	};

	const syncEdges = () => {
		const maxScroll = track.scrollWidth - track.clientWidth;
		root.classList.toggle("strips-row--at-start", track.scrollLeft <= 1);
		root.classList.toggle(
			"strips-row--at-end",
			track.scrollLeft >= maxScroll - 1,
		);
	};

	const applyState = () => {
		const carousel = phone.matches;
		strips.forEach((strip, i) => {
			const open = i === activeIndex;
			strip.classList.toggle("game-strip--open", open);
			strip
				.querySelector(".game-strip__toggle")
				?.setAttribute("aria-expanded", String(open));
			const panel = strip.querySelector<HTMLElement>(".game-strip__panel");
			if (panel) panel.inert = !(open || carousel);
		});
		prev?.setAttribute("aria-disabled", String(activeIndex === 0));
		next?.setAttribute(
			"aria-disabled",
			String(activeIndex === strips.length - 1),
		);
		dots.forEach((dot, i) => {
			if (i === activeIndex) dot.setAttribute("aria-current", "true");
			else dot.removeAttribute("aria-current");
		});
	};

	const goTo = (index: number, { focus = false } = {}) => {
		activeIndex = clamp(index, 0, strips.length - 1);
		applyState();
		if (phone.matches) {
			stopScrollAnimation();
			track.scrollTo({
				left: cardTarget(activeIndex),
				behavior: reducedMotion() ? "auto" : "smooth",
			});
		} else {
			animateScrollTo(stripTarget(activeIndex));
		}
		if (focus) {
			strips[activeIndex]!.querySelector<HTMLElement>(
				".game-strip__panel a",
			)?.focus({ preventScroll: true });
		}
	};

	const jumpToActive = () => {
		stopScrollAnimation();
		track.scrollLeft = phone.matches
			? cardTarget(activeIndex)
			: stripTarget(activeIndex);
		syncEdges();
	};

	applyState();
	jumpToActive();

	let edgeFrame = 0;
	let settleTimer = 0;
	track.addEventListener(
		"scroll",
		() => {
			if (!edgeFrame) {
				edgeFrame = requestAnimationFrame(() => {
					edgeFrame = 0;
					syncEdges();
				});
			}
			if (!phone.matches) return;
			window.clearTimeout(settleTimer);
			settleTimer = window.setTimeout(() => {
				const index = nearestCard();
				if (index !== activeIndex) {
					activeIndex = index;
					applyState();
				}
			}, 80);
		},
		{ passive: true },
	);

	for (const type of ["wheel", "pointerdown", "touchstart"] as const) {
		track.addEventListener(type, stopScrollAnimation, { passive: true });
	}

	phone.addEventListener("change", () => {
		applyState();
		jumpToActive();
	});
	window.addEventListener("resize", syncEdges, { passive: true });

	prev?.addEventListener("click", () => {
		if (activeIndex > 0) goTo(activeIndex - 1);
	});
	next?.addEventListener("click", () => {
		if (activeIndex < strips.length - 1) goTo(activeIndex + 1);
	});
	dots.forEach((dot, i) => dot.addEventListener("click", () => goTo(i)));

	strips.forEach((strip, i) => {
		strip
			.querySelector<HTMLButtonElement>(".game-strip__toggle")
			?.addEventListener("click", () => goTo(i, { focus: true }));
	});

	track.addEventListener("keydown", (event) => {
		const keyTargets: Record<string, number> = {
			ArrowLeft: activeIndex - 1,
			ArrowRight: activeIndex + 1,
			Home: 0,
			End: strips.length - 1,
		};
		const target = keyTargets[event.key];
		if (target === undefined || event.altKey || event.metaKey || event.ctrlKey)
			return;
		event.preventDefault();
		goTo(target, { focus: true });
	});
}
