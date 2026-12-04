// Offline use (service worker), the install button and the update note.

import { every } from '@arcade/app-life';

const UPDATE_CHECK_MS = 30 * 60 * 1000;

interface InstallEvent extends Event {
	prompt: () => Promise<void>;
	userChoice: Promise<unknown>;
}

class Pwa {
	canInstall = $state(false);
	updateReady = $state(false);
	/** An iPhone has no install prompt, so the title screen tells how. */
	showIosHint = $state(false);

	private installEvent: InstallEvent | null = null;
	private registration: ServiceWorkerRegistration | null = null;
	private updateRequested = false;

	start(): void {
		window.addEventListener('beforeinstallprompt', (event) => {
			event.preventDefault();
			this.installEvent = event as InstallEvent;
			this.canInstall = true;
		});
		window.addEventListener('appinstalled', () => {
			this.installEvent = null;
			this.canInstall = false;
			void navigator.storage?.persist?.();
		});

		const installed = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
		this.showIosHint = !installed && /iPhone|iPad|iPod/.test(navigator.userAgent);
		// Ask the browser to keep the save, also when storage runs low.
		if (installed) void navigator.storage?.persist?.();

		// The dev server has no service worker. Add ?dev to a build URL to turn it off too.
		const devMode = import.meta.env.DEV || new URLSearchParams(location.search).has('dev');
		if (devMode || !('serviceWorker' in navigator) || !window.isSecureContext) return;
		navigator.serviceWorker.addEventListener('controllerchange', () => {
			if (this.updateRequested) location.reload();
		});
		if (document.readyState === 'complete') void this.register();
		else window.addEventListener('load', () => void this.register());
	}

	async install(): Promise<void> {
		const event = this.installEvent;
		if (!event) return;
		this.installEvent = null;
		this.canInstall = false;
		await event.prompt();
		await event.userChoice.catch(() => {
			// The player closed the prompt.
		});
	}

	applyUpdate(): void {
		this.updateRequested = true;
		const waiting = this.registration?.waiting;
		if (waiting) waiting.postMessage({ type: 'SKIP_WAITING' });
		else location.reload();
	}

	private async register(): Promise<void> {
		try {
			this.registration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
		} catch {
			// No service worker here, for example in a private window. The game still works.
			return;
		}
		const registration = this.registration;
		const check = () => {
			if (registration.waiting && navigator.serviceWorker.controller) this.updateReady = true;
		};
		const track = (worker: ServiceWorker | null) => worker?.addEventListener('statechange', () => worker.state === 'installed' && check());
		check();
		track(registration.installing);
		registration.addEventListener('updatefound', () => track(registration.installing));
		// Stops in the background; checks once on return if a turn was missed.
		every(UPDATE_CHECK_MS, () => void registration.update().catch(() => {}), { catchUp: true });
	}
}

export const pwa = new Pwa();
