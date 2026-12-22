import type { CastId } from '#catalog';

// Short messages that never stop play: chat lines, pop-ups and one banner.

export interface ChatNotice {
	id: number;
	from: CastId;
	text: string;
}

export interface PopupNotice {
	id: number;
	from: CastId;
	title: string;
	body: string;
	button: string;
}

const CHAT_GAP_MS = 1600;
const CHAT_LIFE_MS = 6500;
const CHATS_SHOWN = 2;
const BANNER_LIFE_MS = 2600;

class Notices {
	chats = $state<ChatNotice[]>([]);
	popups = $state<PopupNotice[]>([]);
	banner = $state<{ id: number; text: string } | null>(null);

	private waiting: ChatNotice[] = [];
	private nextId = 1;
	private chatTimer: number | undefined;
	private bannerTimer: number | undefined;

	say(from: CastId, text: string): void {
		this.waiting.push({ id: this.nextId++, from, text });
		if (this.chatTimer === undefined) this.showNextChat();
	}

	popup(notice: Omit<PopupNotice, 'id'>): void {
		this.popups.push({ ...notice, id: this.nextId++ });
	}

	closePopup(): void {
		this.popups.shift();
	}

	announce(text: string): void {
		this.banner = { id: this.nextId++, text };
		clearTimeout(this.bannerTimer);
		this.bannerTimer = setTimeout(() => (this.banner = null), BANNER_LIFE_MS);
	}

	closeChat(id: number): void {
		this.chats = this.chats.filter((chat) => chat.id !== id);
	}

	clear(): void {
		clearTimeout(this.chatTimer);
		clearTimeout(this.bannerTimer);
		this.chatTimer = undefined;
		this.waiting = [];
		this.chats = [];
		this.popups = [];
		this.banner = null;
	}

	private showNextChat(): void {
		const next = this.waiting.shift();
		if (!next) {
			this.chatTimer = undefined;
			return;
		}
		this.chats = [...this.chats, next].slice(-CHATS_SHOWN);
		setTimeout(() => this.closeChat(next.id), CHAT_LIFE_MS);
		this.chatTimer = setTimeout(() => this.showNextChat(), CHAT_GAP_MS);
	}
}

export const notices = new Notices();
