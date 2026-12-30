<script lang="ts">
	// The stick for the left thumb. It can start anywhere in its corner: the ring comes to the thumb.
	// Above the ring is the word Run. The knob that is pushed up to it makes the player run.
	interface Props {
		/** To the right and forward, both from -1 to 1. */
		go: (right: number, forward: number, isRunning: boolean) => void;
	}
	const { go }: Props = $props();

	const REACH = 46;
	/** A thumb that only rests does not walk. */
	const REST = 0.14;
	/** How far up is running, and how far it can go to the side of that. */
	const RUN = { up: 66, aside: 60 };

	let finger = $state.raw<{ id: number; x: number; y: number } | null>(null);
	let knob = $state.raw({ x: 0, y: 0 });
	let isRunning = $state(false);

	function down(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (finger) return;
		const box = event.currentTarget.getBoundingClientRect();
		finger = { id: event.pointerId, x: event.clientX - box.left, y: event.clientY - box.top };
		event.currentTarget.setPointerCapture(event.pointerId);
	}

	function move(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (finger?.id !== event.pointerId) return;
		const box = event.currentTarget.getBoundingClientRect();
		const [dx, dy] = [event.clientX - box.left - finger.x, event.clientY - box.top - finger.y];
		const far = Math.hypot(dx, dy);
		const part = Math.min(1, REACH / (far || 1));
		isRunning = dy < -RUN.up && Math.abs(dx) < RUN.aside;
		knob = isRunning ? { x: dx * part, y: -RUN.up } : { x: dx * part, y: dy * part };
		if (far < REACH * REST) go(0, 0, false);
		else go((dx * part) / REACH, (-dy * part) / REACH, isRunning);
	}

	function up(event: PointerEvent) {
		if (finger?.id !== event.pointerId) return;
		finger = null;
		isRunning = false;
		knob = { x: 0, y: 0 };
		go(0, 0, false);
	}
</script>

<div class="stick" role="presentation" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
	<div class={['ring', finger && 'ring--held', isRunning && 'ring--run']} style:left={finger && `${finger.x}px`} style:top={finger && `${finger.y}px`}>
		<span class="run">Run</span>
		<div class="knob" style:translate="{knob.x}px {knob.y}px"></div>
	</div>
</div>

<style>
	.stick {
		position: absolute;
		left: 0;
		bottom: 0;
		width: 48%;
		height: 48%;
		touch-action: none;
	}

	.ring {
		position: absolute;
		left: 5.5rem;
		top: calc(100% - 6.25rem);
		display: grid;
		place-items: center;
		width: 7.25rem;
		height: 7.25rem;
		border: 3px solid #f6f7f1cc;
		border-radius: 50%;
		background: #20261f55;
		translate: -50% -50%;
		pointer-events: none;
	}

	.knob {
		width: 3.4rem;
		height: 3.4rem;
		border: 2px solid #20261f;
		border-radius: 50%;
		background: #f6f7f1;
	}

	.ring--held .knob {
		background: var(--hi);
	}

	.run {
		position: absolute;
		bottom: calc(100% + 0.35rem);
		padding: 0.15rem 0.7rem;
		border: 2px solid #20261f;
		border-radius: 99px;
		background: #f6f7f1;
		color: #20261f;
		font: 600 1rem/1.2 var(--head);
	}

	/* Above the knob, so that the thumb does not hide it. */
	.ring--run .run {
		bottom: calc(100% + 2.4rem);
		background: var(--hi);
	}
</style>
