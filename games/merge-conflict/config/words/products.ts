// The words of each product.
import type { ProductId } from '../ids.ts';
import type { ProductWords } from '../shapes.ts';

export const PRODUCT_WORDS: Record<ProductId, ProductWords> = {
	snoozely: {
		name: 'Snoozely',
		tagline: 'The to-do app that does it tomorrow.',
		jobName: 'Steady earner',
		jobText: 'Pays a little, all the time. Never lets you down. Postpones it.',
		features: [
			'Snooze the snooze button',
			'Tasks now due "eventually"',
			'Dark mode for guilt',
			'Share your delays with friends',
			'AI picks a worse day',
			'Streaks for doing nothing',
		],
		reviews: [
			'"Moved my wedding to Thursday." ★★★★★',
			'"I opened it to complain. It reminded me later." ★★★★☆',
			'"Finally an app that gets me." ★★★★★',
		],
	},
	honkable: {
		name: 'Honkable',
		tagline: 'Honking as a service.',
		jobName: 'Big invoices',
		jobText: 'Bills its customers every {seconds} seconds, in one fat honk.',
		features: [
			'Honk scheduling',
			'Enterprise honk (louder)',
			'Honk analytics',
			'Silent honk for libraries',
			'Honk webhooks',
			'Goose compliance',
		],
		reviews: [
			'"Our whole office honks now." ★★★★★',
			'"Uptime is great. Neighbours are not." ★★★☆☆',
			'"HONK." ★★★★★',
		],
	},
	quackmind: {
		name: 'Quackmind',
		tagline: 'A rubber duck that agrees with you.',
		jobName: 'Bug soother',
		jobText: 'Each feature means fewer bugs and richer bounties.',
		features: [
			'Nods more thoughtfully',
			'Says "hmm" in 40 languages',
			'Remembers your last excuse',
			'Premium quack',
			'Team duck plan',
			'Duck that disagrees (beta)',
		],
		reviews: [
			'"It said my code was brave." ★★★★★',
			'"Found my bug by staring at me." ★★★★★',
			'"It is a duck." ★★★☆☆',
		],
	},
	ghostmeet: {
		name: 'Ghostmeet',
		tagline: 'A ghost attends your meetings.',
		jobName: 'Time saver',
		jobText: 'Your team skips meetings, so each feature adds to all code.',
		features: [
			'Spooky screen share',
			'Moans "can you hear me?"',
			'Auto-nod from beyond',
			'Haunted calendar sync',
			'Ghost takes minutes',
			'Fades out at 5:00 sharp',
		],
		reviews: [
			'"My ghost got promoted." ★★★★☆',
			'"I have not heard the word sync in weeks." ★★★★★',
			'"It unmutes at 3am." ★★★☆☆',
		],
	},
	sockchain: {
		name: 'Sockchain',
		tagline: 'A public ledger for lost socks.',
		jobName: 'Wild price',
		jobText: 'Income swings from very low to very high. Watch the chart.',
		features: [
			'Proof of pair',
			'Left sock futures',
			'Sock staking drawer',
			'Cold storage (a freezer)',
			'Ankle rollups',
			'Dryer node',
		],
		reviews: [
			'"I am rich in argyle." ★★★★★',
			'"My sock fell 80% overnight." ★☆☆☆☆',
			'"Do not understand it. Bought nine." ★★★★☆',
		],
	},
	cloudherd: {
		name: 'Cloudherd',
		tagline: 'We rent out actual clouds.',
		jobName: 'Lifts the rest',
		jobText: 'Each feature raises the income of every other product.',
		features: [
			'Cumulus on demand',
			'Private drizzle',
			'Silver linings (paid)',
			'Fog for startups',
			'Thunder support line',
			'Rainbow add-on',
		],
		reviews: [
			'"My cloud follows me home." ★★★★★',
			'"It rained in the server room." ★★☆☆☆',
			'"Fluffy. Scalable. Fluffy." ★★★★★',
		],
	},
};
