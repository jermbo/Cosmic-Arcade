/** Keeps the screen of a phone on while the build guide is open. Returns a function that stops it. */
export function keepScreenOn(): () => void {
	let lock: WakeLockSentinel | null = null;
	let isStopped = false;

	async function hold() {
		if (document.hidden || isStopped) return;
		try {
			const next = await navigator.wakeLock?.request('screen');
			if (isStopped) void next?.release();
			else lock = next ?? null;
		} catch {
			// The phone said no, for example with a low battery. The guide works without it.
		}
	}

	// The phone lets go of the lock when the app goes to the background.
	document.addEventListener('visibilitychange', hold);
	void hold();
	return () => {
		isStopped = true;
		document.removeEventListener('visibilitychange', hold);
		void lock?.release();
	};
}
