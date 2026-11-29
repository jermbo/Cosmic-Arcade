/**
 * Gus, the night janitor: the page transition. On a page change he rolls in from the right,
 * stops part way to do one bit, then sweeps the old page off to the left.
 *
 * How it runs (see base.astro):
 * 1. The browser's cross-page view transition keeps the old page as a snapshot.
 * 2. An inline script in <head> catches the transition on the new page (`pagereveal`),
 *    picks a bit, and stores it on `window.__gus`.
 * 3. `startGus` (below) plays the bit: Gus and his props on the new page, and a clip on the
 *    old page's snapshot that follows his broom. It cancels all of it when the bit ends or
 *    is skipped.
 *
 * Tune the bits in GAGS. Times are fractions of the bit's length.
 */

export type GagName = "lean" | "yawn" | "coin" | "wet" | "grumble" | "look";

export type Gag = {
	/** Total length in ms, from rolling in to gone. */
	duration: number;
	/** Where he parks, as a fraction of the screen width. 'edge' parks just inside the right edge. */
	stop: number | "edge";
	/** When he arrives and when he leaves, as fractions of the duration. */
	arrive: number;
	leave: number;
};

export const GAGS: Record<GagName, Gag> = {
	lean: { duration: 2000, stop: "edge", arrive: 0.16, leave: 0.7 },
	yawn: { duration: 2300, stop: 0.45, arrive: 0.28, leave: 0.74 },
	coin: { duration: 2200, stop: 0.5, arrive: 0.28, leave: 0.74 },
	wet: { duration: 1900, stop: 0.28, arrive: 0.42, leave: 0.76 },
	grumble: { duration: 1900, stop: 0.55, arrive: 0.22, leave: 0.66 },
	look: { duration: 2100, stop: 0.5, arrive: 0.28, leave: 0.74 },
};

/** What the head script leaves for us on the new page. */
export type GusHandoff = {
	transition: ViewTransition;
	gag: GagName;
	/** performance.now() when the transition became ready, once it has. */
	start: number | null;
	/** Set by `startGus`: ends the bit and skips to the new page. */
	stop?: () => void;
};

declare global {
	interface Window {
		__gus?: GusHandoff | null;
	}
}

const EASE = "cubic-bezier(0.45, 0, 0.55, 1)";
const OLD_PAGE = "::view-transition-old(root)";

type Point = [offset: number, x: number];

/**
 * Plays the bit the head script picked, if a page transition is running. Safe to call more
 * than once for the same transition.
 */
export function startGus(layer: HTMLElement) {
	const handoff = window.__gus;
	if (!handoff || handoff.stop) return;
	const { transition, gag } = handoff;

	let stopBit: (() => void) | undefined;
	let over = false;

	// Gus's animations hold their last frame, and one of them clips the old page's snapshot.
	// All of them must be cancelled when the transition ends. A leftover one attaches to the
	// next view transition (the theme switch), which can crash the tab.
	const cleanUp = () => {
		if (over) return;
		over = true;
		removeEventListener("pointerdown", stop);
		removeEventListener("keydown", stop);
		stopBit?.();
	};
	const stop = () => {
		cleanUp();
		transition.skipTransition();
	};
	handoff.stop = stop;

	// Any click or key skips straight to the new page.
	addEventListener("pointerdown", stop);
	addEventListener("keydown", stop);
	transition.finished.finally(cleanUp);

	transition.ready
		.then(() => {
			if (over) return;
			// This script can run a little after the transition started: catch up to it.
			const elapsed =
				handoff.start === null ? 0 : performance.now() - handoff.start;
			stopBit = play(layer, gag, elapsed);
		})
		.catch(() => {});
}

/**
 * Gus's path, his acting and the sweep. Returns once everything is scheduled, with a
 * function that cancels it all.
 */
function play(layer: HTMLElement, name: GagName, elapsed: number) {
	const gag = GAGS[name];
	const gus = layer.querySelector<HTMLElement>("[data-gus]")!;
	const rig = (part: string) =>
		layer.querySelector<SVGElement>(`[data-rig="${part}"]`)!;
	const prop = (part: string) =>
		layer.querySelector<HTMLElement>(`[data-gus-prop="${part}"]`)!;

	const W = innerWidth;
	const gw = gus.offsetWidth;
	const u = gw / 170; // px per unit of his drawing
	const { duration } = gag;
	const x = gag.stop === "edge" ? W - gw - 16 : W * gag.stop;
	const points: Point[] = [
		[0, W + 24],
		[gag.arrive, x],
		[gag.leave, x],
		[1, -gw - 24],
	];
	const from = gag.arrive * duration;
	const to = gag.leave * duration;
	const span = to - from;

	const animations: Animation[] = [];
	const timers: number[] = [];
	const later = (fn: () => void, at: number) =>
		timers.push(window.setTimeout(fn, Math.max(0, at - elapsed)));

	// Gus rolls along his path. The old page is clipped at his broom head, so it is swept away.
	animations.push(
		gus.animate(
			points.map(([offset, px]) => ({
				offset,
				transform: `translateX(${px}px)`,
				easing: EASE,
			})),
			{ duration, fill: "forwards" },
		),
		document.documentElement.animate(
			points.map(([offset, px]) => {
				const edge = px + gw * 0.08;
				return {
					offset,
					clipPath: `polygon(0 0, ${edge}px 0, ${edge}px 100%, 0 100%)`,
					easing: EASE,
				};
			}),
			{ duration, fill: "forwards", pseudoElement: OLD_PAGE },
		),
	);

	// Wheels turn while he moves, and stop while he's parked.
	layer.classList.add("is-rolling");
	later(() => layer.classList.remove("is-rolling"), from);
	later(() => layer.classList.add("is-rolling"), to);
	later(() => layer.classList.remove("is-rolling"), duration);

	// ---------- Acting helpers ----------

	/**
	 * Animate one part over [at, at + dur] ms. Fill forwards only, so a later move on the same
	 * part does not take over before it starts. The easing goes on each step, so a springy
	 * ease pops into a pose and back out instead of overshooting past the end.
	 */
	const anim = (
		el: Element,
		frames: Keyframe[],
		at: number,
		dur: number,
		easing = "ease-in-out",
	) =>
		animations.push(
			el.animate(
				frames.map((frame) => ({ easing, ...frame })),
				{ delay: at, duration: dur, fill: "forwards" },
			),
		);

	/** Into a pose, hold it, back out. */
	const pose = <T>(rest: T, held: T): T[] => [rest, held, held, rest];

	const bubble = prop("bubble");
	const say = (text: string, at: number, dur: number) => {
		later(() => (bubble.textContent = text), at);
		bubble.style.left = `${x + 95 * u}px`;
		bubble.style.bottom = `${150 * u + 22}px`;
		anim(
			bubble,
			[
				{ opacity: 0, transform: "translateY(6px) scale(0.6)" },
				{ opacity: 1, transform: "translateY(0) scale(1.08)", offset: 0.12 },
				{ opacity: 1, transform: "translateY(0) scale(1)", offset: 0.2 },
				{ opacity: 1, transform: "translateY(0) scale(1)", offset: 0.85 },
				{ opacity: 0, transform: "translateY(-4px) scale(0.9)" },
			],
			at,
			dur,
		);
	};

	const bot = rig("bot");
	const head = rig("head");
	const antenna = rig("antenna");
	const eye = rig("eye");
	const lid = rig("lid");
	const lower = rig("lower");
	const arms = rig("arms");
	const POP = "cubic-bezier(.2,1.6,.4,1)";

	const look = (at: number, dur: number) => {
		anim(eye, pose({ translate: "0 0" }, { translate: "9px 1px" }), at, dur);
		anim(lid, pose({ scale: "1 1" }, { scale: "1 0.85" }), at, dur);
	};
	const surprise = (at: number, dur: number) => {
		anim(lid, pose({ scale: "1 1" }, { scale: "1 0.15" }), at, dur, POP);
		anim(eye, pose({ scale: "1" }, { scale: "1.3" }), at, dur, POP);
		anim(antenna, pose({ rotate: "0deg" }, { rotate: "-28deg" }), at, dur, POP);
	};
	const happy = (at: number, dur: number) => {
		anim(
			lower,
			pose({ transform: "scaleY(0)" }, { transform: "scaleY(0.75)" }),
			at,
			dur,
		);
		anim(lid, pose({ scale: "1 1" }, { scale: "1 0.7" }), at, dur);
		anim(
			bot,
			[
				{ translate: "0 0" },
				{ translate: "0 -6px" },
				{ translate: "0 0" },
				{ translate: "0 -4px" },
				{ translate: "0 0" },
			],
			at,
			dur * 0.6,
			"ease-out",
		);
	};
	const angry = (at: number, dur: number) => {
		anim(
			lid,
			pose(
				{ scale: "1 1", rotate: "0deg" },
				{ scale: "1 1.35", rotate: "-14deg" },
			),
			at,
			dur,
		);
		anim(antenna, pose({ rotate: "0deg" }, { rotate: "-12deg" }), at, dur);
	};
	const sleepy = (at: number, dur: number) => {
		// Shut: the lid stops just above the visor's bottom edge, a dark slit like a closed eye.
		anim(lid, pose({ scale: "1 1" }, { scale: "1 1.76" }), at, dur);
		anim(antenna, pose({ rotate: "0deg" }, { rotate: "58deg" }), at, dur);
		anim(head, pose({ rotate: "0deg" }, { rotate: "-9deg" }), at, dur);
	};
	const sigh = (at: number) => {
		anim(
			bot,
			[
				{ translate: "0 0" },
				{ translate: "0 -3px" },
				{ translate: "0 4px" },
				{ translate: "0 0" },
			],
			at,
			700,
		);
		anim(
			rig("steam"),
			[
				{ opacity: 0, transform: "translate(0, 0) scale(0.6)" },
				{
					opacity: 0.9,
					transform: "translate(-4px, -6px) scale(1)",
					offset: 0.3,
				},
				{ opacity: 0, transform: "translate(-10px, -18px) scale(1.4)" },
			],
			at + 250,
			700,
			"ease-out",
		);
	};
	const shrug = (at: number, dur: number) => {
		anim(
			arms,
			pose(
				{ rotate: "0deg", translate: "0 0" },
				{ rotate: "-6deg", translate: "0 -5px" },
			),
			at,
			dur,
		);
		anim(head, pose({ translate: "0 0" }, { translate: "0 3px" }), at, dur);
	};
	const boing = (at: number) =>
		anim(
			antenna,
			[
				{ rotate: "58deg" },
				{ rotate: "-30deg" },
				{ rotate: "18deg" },
				{ rotate: "-10deg" },
				{ rotate: "4deg" },
				{ rotate: "0deg" },
			],
			at,
			600,
			"ease-out",
		);

	// ---------- Every bit ----------

	// Rears back before he pushes off, leans into it, straightens up for the stop,
	// and rears back again when he leaves.
	anim(
		bot,
		[
			{ rotate: "0deg" },
			{ rotate: "-7deg", offset: 0.25 },
			{ rotate: "4deg", offset: 0.6 },
			{ rotate: "4deg" },
		],
		0,
		Math.min(from, 420),
	);
	anim(bot, [{ rotate: "4deg" }, { rotate: "0deg" }], from - 120, 200);
	anim(
		bot,
		[{ rotate: "0deg" }, { rotate: "-6deg", offset: 0.4 }, { rotate: "4deg" }],
		to - 160,
		360,
	);

	// ---------- The bits ----------

	if (name === "lean") {
		// Parks, leans back on the broom, droops, sighs, glances at you like it's your fault.
		anim(bot, pose({ rotate: "0deg" }, { rotate: "-10deg" }), from, span * 0.8);
		anim(
			lid,
			pose({ scale: "1 1" }, { scale: "1 1.55" }),
			from + 80,
			span * 0.75,
		);
		anim(
			antenna,
			pose({ rotate: "0deg" }, { rotate: "40deg" }),
			from + 80,
			span * 0.75,
		);
		say("…", from + 150, span * 0.55);
		sigh(from + span * 0.35);
		look(from + span * 0.62, span * 0.3);
	}

	if (name === "yawn") {
		// Nods off mid-floor, "z"s float up, startles awake with an antenna boing, then on he goes.
		sleepy(from, span * 0.62);
		const zzz = prop("zzz");
		zzz.style.left = `${x + 110 * u}px`;
		zzz.style.bottom = `${145 * u}px`;
		for (const i of [0, 1]) {
			anim(
				zzz,
				[
					{ opacity: 0, transform: "translate(0, 0) scale(0.7)" },
					{
						opacity: 1,
						transform: "translate(6px, -14px) scale(1)",
						offset: 0.3,
					},
					{ opacity: 0, transform: "translate(16px, -40px) scale(1.3)" },
				],
				from + 180 + i * 420,
				700,
				"ease-out",
			);
		}
		const wake = from + span * 0.62;
		surprise(wake, span * 0.3);
		boing(wake);
		say("!", wake, span * 0.32);
	}

	if (name === "coin") {
		// Spots it, perks up, bends down, flips it into his belly slot, happy squint and a tune.
		surprise(from, span * 0.28);
		say("!", from, span * 0.3);
		anim(
			bot,
			pose({ rotate: "0deg" }, { rotate: "9deg" }),
			from + span * 0.25,
			span * 0.3,
		);
		const coin = prop("coin");
		const sx = 106 * u - 8;
		const sy = (150 - 93) * u - 8;
		coin.style.left = `${x - 4}px`;
		coin.style.bottom = "12px";
		anim(
			coin,
			[
				{ opacity: 0, transform: "translate(0, 0) scale(0.6)" },
				{ opacity: 1, transform: "translate(0, 0) scale(1)", offset: 0.15 },
				{
					opacity: 1,
					transform: `translate(${(sx + 4) / 2}px, -${sy + 44}px) scaleX(0.4)`,
					offset: 0.55,
				},
				{
					opacity: 1,
					transform: `translate(${sx + 4}px, -${sy}px) scaleX(0.15)`,
					offset: 0.9,
				},
				{
					opacity: 0,
					transform: `translate(${sx + 4}px, -${sy - 6}px) scaleX(0.1)`,
				},
			],
			from + span * 0.32,
			span * 0.3,
		);
		const ding = from + span * 0.62;
		anim(
			rig("slot"),
			[
				{ stroke: "#7556ec" },
				{ stroke: "#ffc857", strokeWidth: 3 },
				{ stroke: "#7556ec" },
			],
			ding,
			300,
		);
		happy(ding, span * 0.38);
		say("♪", ding + 60, span * 0.36);
	}

	if (name === "wet") {
		// Sets down a wet floor sign behind him, gives you a flat look, shrugs. The sign stays a
		// beat after he's gone.
		const wet = prop("wet");
		wet.style.left = `${x + 150 * u}px`;
		anim(
			wet,
			[
				{ opacity: 0, transform: "translateY(-10px) rotate(-10deg)" },
				{ opacity: 1, transform: "translateY(0) rotate(0deg)", offset: 0.08 },
				{ opacity: 1, transform: "translateY(0)", offset: 0.85 },
				{ opacity: 0, transform: "translateY(0)" },
			],
			from + 60,
			duration - from - 60,
		);
		look(from + span * 0.25, span * 0.6);
		shrug(from + span * 0.4, span * 0.4);
	}

	if (name === "grumble") {
		// The broom snags. He jolts, glares, grumbles, gives it a shove, and stomps off.
		anim(
			bot,
			[
				{ translate: "0 0" },
				{ translate: "-3px 0" },
				{ translate: "3px 0" },
				{ translate: "-2px 0" },
				{ translate: "0 0" },
			],
			from,
			260,
		);
		angry(from + 120, span * 0.85);
		say("#@!", from + 160, span * 0.7);
		anim(
			arms,
			[
				{ translate: "0 0" },
				{ translate: "-6px 2px" },
				{ translate: "0 0" },
				{ translate: "-6px 2px" },
				{ translate: "0 0" },
			],
			from + span * 0.4,
			span * 0.45,
		);
	}

	if (name === "look") {
		// Stops. Slowly turns to look right at you. Holds it. "…" Back to work.
		anim(
			eye,
			pose({ translate: "0 0" }, { translate: "9px 1px" }),
			from + 120,
			span * 0.85,
			"cubic-bezier(.6,0,.3,1)",
		);
		anim(
			head,
			pose({ rotate: "0deg" }, { rotate: "5deg" }),
			from + 120,
			span * 0.85,
			"cubic-bezier(.6,0,.3,1)",
		);
		anim(
			lid,
			pose({ scale: "1 1" }, { scale: "1 1.2" }),
			from + span * 0.35,
			span * 0.55,
		);
		say("…", from + span * 0.4, span * 0.5);
	}

	// Catch up if this started late.
	if (elapsed > 0)
		for (const a of animations)
			a.currentTime = (Number(a.currentTime) || 0) + elapsed;

	return () => {
		for (const timer of timers) clearTimeout(timer);
		for (const a of animations) a.cancel();
		layer.classList.remove("is-rolling");
	};
}
