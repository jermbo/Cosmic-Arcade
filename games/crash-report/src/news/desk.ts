import type { Moment, Story } from './story.ts';

/** The picture frame of the Evening News: the studio with Connie the cone, the banners and the wipe. Plain HTML over the game view. */

function byId(id: string): HTMLElement {
	const element = document.getElementById(id);
	if (!element) throw new Error(`The page has no element "${id}".`);
	return element;
}

export class NewsDesk {
	private root = byId('news');
	private studio = byId('news-studio');
	private wipe = byId('news-wipe');
	private caption = byId('news-caption');

	constructor(skip: () => void) {
		this.root.addEventListener('click', skip);
	}

	open(story: Story): void {
		byId('news-headline').textContent = story.headline;
		byId('news-quote').textContent = story.quote;
		byId('news-strap').textContent = story.headline;
		byId('news-place').textContent = story.level.name;
		byId('news-ticker').textContent = story.ticker.join('   •   ');
		this.caption.textContent = '';
		this.wipe.dataset.state = 'off';
		this.studio.hidden = false;
		this.root.hidden = false;
	}

	/** Slides the stripes over the picture. */
	cover(): void {
		this.wipe.dataset.state = 'off';
		void this.wipe.offsetWidth;
		this.wipe.dataset.state = 'cover';
	}

	/** Shows the next moment behind the stripes, and slides them away. */
	show(moment: Moment): void {
		this.studio.hidden = true;
		this.caption.textContent = moment.caption;
		this.wipe.dataset.state = 'clear';
	}

	close(): void {
		this.root.hidden = true;
	}
}
