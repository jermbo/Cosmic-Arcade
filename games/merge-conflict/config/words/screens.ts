// The words of the screens: buttons, headings, labels and short messages.
// Words of one thing (a product, a worker, a round) are in the file of that thing, next to this one.
// An entry with brackets, such as (n) => `...`, puts a number or a name into the line.
import type { Goal } from '../shapes.ts';

/** The names that the tutorial puts into its lines. */
interface FirstThings {
	product: string;
	worker: string;
	workers: string;
}

export const TEXT = {
	currency: '$',
	gameName: 'Merge Conflict',
	tagline: 'Grow a software startup from a garage into a tech giant.',

	title: {
		continue: 'Continue',
		newGame: 'New company',
		records: 'Records',
		settings: 'Settings',
		install: 'Install app',
		back: 'Back to the arcade page',
		installHint: 'On iPhone: tap Share, then "Add to Home Screen".',
		oldSave: 'Your old save is from an earlier version. This one starts fresh.',
		pressStart: 'Booting',
		memory: '640 crumbs of memory… OK',
	},

	newCompany: {
		heading: 'Name your company',
		label: 'Company name',
		another: 'Another idea',
		start: 'Start the company',
		overwrite: 'This replaces your current company. Records stay.',
		cancel: 'Cancel',
	},

	apps: {
		code: 'Code',
		team: 'Team',
		products: 'Products',
		funding: 'Funding',
		mail: 'Mail',
	},

	hud: {
		money: 'Money',
		code: 'Code',
		perSecond: '/s',
		bugsSlow: (percent: string) => `Bugs: −${percent} income`,
		ready: 'Ready to raise',
		readyIpo: 'Ready to go public',
		sound: 'Sound',
		menu: 'Menu',
		squashNext: 'Squash a bug',
		publicBadge: '★ Public',
	},

	code: {
		heading: 'code.edit',
		empty: '// your first line goes here',
		key: 'Write code',
		perTap: (n: string) => `+${n} per tap`,
		flow: 'Flow',
		team: (n: string) => `Team writes ${n} code/s`,
		noTeam: 'Only you are writing code.',
		bugsNote: 'The team writes now. Your taps are best spent on bugs.',
		upgrades: 'Upgrades',
		noUpgrades: 'New upgrades show up here as the company grows.',
		saving: (name: string, n: string) => `Saving ${n} code to launch ${name}`,
	},

	team: {
		heading: 'team.list',
		people: 'People',
		managers: 'Managers',
		hire: 'Hire',
		amount: 'Hire amount',
		max: 'Max',
		owned: 'on the team',
		eachCode: (n: string) => `${n} code/s each`,
		allCode: (n: string) => `${n} code/s in all`,
		eachSquash: (n: string) => `1 bug each ${n}s`,
		allFix: (n: string) => `all fix 1 bug each ${n}s`,
		eachIncome: (n: string) => `+${n} income each`,
		milestone: (n: number) => `2× at ${n}`,
		locked: (round: string) => `Opens at ${round}`,
		hireManager: 'Hire manager',
		working: 'Working',
		paused: 'Paused',
		noManagers: (round: string) => `Managers apply after your ${round}.`,
	},

	products: {
		heading: 'products.dir',
		launch: 'Launch',
		ship: 'Ship feature',
		code: 'code',
		features: (n: number) => `${n} ${n === 1 ? 'feature' : 'features'}`,
		earns: (n: string) => `${n}/s`,
		milestone: (n: number) => `2× at ${n}`,
		locked: (round: string) => `Opens at ${round}`,
		nextInvoice: (s: number) => `Invoice in ${s}s`,
		market: 'Sock price',
		upgrade: 'Upgrade',
		antibug: (rate: string, bounty: string) => `${rate} fewer bugs, +${bounty} bounty`,
		codeBoost: (n: string) => `+${n} to all code`,
		halo: (n: string) => `+${n} to other products`,
		shipAmount: 'Ship amount',
	},

	funding: {
		heading: 'funding.plan',
		next: (name: string) => `Next: ${name}`,
		goals: 'Goals',
		unlocks: 'Unlocks',
		raise: (name: string) => `Raise ${name}`,
		goPublic: 'Ring the bell',
		cash: (n: string) => `${n} from investors`,
		/** The line of the unlock list for the round where conflicts begin. */
		conflictsUnlock: 'Merge conflicts',
		/** One line for each kind of goal. `product` is the name of the product of a feature goal. */
		goal: {
			earned: (money: string) => `Earn ${money} in all`,
			team: (n: string) => `Have ${n} people`,
			feature: (n: string, product: string) => `${product}: ${n} features`,
			products: (n: string) => `Launch ${n} products`,
			squashed: (n: string) => `Squash ${n} bugs`,
			features: (n: string) => `Ship ${n} features`,
		} satisfies Record<Goal['kind'], (target: string, product: string) => string>,
		value: 'Company value',
		bonus: (n: string) => `IPO bonus: +${n} code and money`,
		noBonus: 'Go public to earn a permanent bonus.',
		giants: 'Big Tech List',
		you: 'You',
		ipoShares: (n: number, p: string) => `Going public now pays ${n} shares (+${p}).`,
		ladder: 'Rounds',
	},

	mail: {
		heading: 'mail.inbox',
		empty: 'No mail. Enjoy it.',
		from: (name: string) => `From ${name}`,
		back: 'All mail',
		unread: 'Unread',
	},

	conflict: {
		heading: 'MERGE CONFLICT',
		mine: 'Keep mine',
		theirs: 'Keep theirs',
		timer: (s: number) => `Settles itself in ${s}s`,
		later: 'Hide',
		show: (s: number) => `Conflict ${s}s`,
		timedOut: 'They flipped a coin. The coin quit.',
	},

	tutorial: {
		skip: 'Skip tutorial',
		next: 'Got it',
		steps: {
			// `first` names the first product and the first kind of worker.
			write: () => 'Tap the big key to write code. Go on, boss.',
			launch: (first: FirstThings) => `Enough code! Open Products and launch ${first.product}.`,
			hire: (first: FirstThings) => `Money is coming in. In Team, hire an ${first.worker.toLowerCase()} when the button lights up. I know a guy. It is me.`,
			ship: (first: FirstThings) => `${first.workers} write code now. Spend it on a ${first.product} feature.`,
			fund: () => 'Funding shows your next goal. Finish it to raise money.',
		},
	},

	away: {
		heading: 'While you were gone',
		time: 'Away',
		money: 'Earned',
		code: 'Code written',
		squashed: 'Bugs the team squashed',
		shipped: 'Features shipped',
		hired: 'People hired',
		waiting: 'Bugs waiting for you',
		rate: (p: string) => `Away time pays ${p} of the normal rate.`,
		capped: (h: string) => `Only the first ${h} count.`,
		back: 'Back to work',
	},

	round: {
		raised: (name: string) => `${name} raised`,
		cash: (n: string) => `${n} wired in`,
		newMachine: (model: string) => `New computer: ${model}`,
		office: (name: string) => `New office: ${name}`,
		unlocked: 'Now open',
		go: 'Boot it up',
	},

	ipo: {
		confirmHeading: 'Go public?',
		confirm: 'Your company starts over, bigger. People, products and money reset. The bonus stays for good.',
		yes: 'Ring the bell',
		no: 'Not yet',
		heading: 'Your company is public',
		ticker: 'MRGE',
		value: 'Company value',
		time: 'Time to IPO',
		earned: 'Money earned',
		team: 'Team size',
		features: 'Features shipped',
		squashed: 'Bugs squashed',
		conflicts: 'Conflicts settled',
		taps: 'Keys tapped',
		shares: 'New shares',
		bonus: (percent: string) => `Permanent bonus: +${percent} code and money`,
		away: (before: string, after: string) => (before === after ? `Away limit: ${after} (the most)` : `Away limit: ${before} → ${after}`),
		becomes: (tier: string) => `You are now a ${tier}`,
		rank: (n: number) => `#${n} on the Big Tech List`,
		best: 'New best',
		next: 'Start the bigger company',
	},

	records: {
		heading: 'records.log',
		fastest: 'Fastest IPO',
		value: 'Biggest company value',
		ipos: 'Times gone public',
		squashed: 'Most bugs in one company',
		combo: 'Best squash combo',
		conflicts: 'Conflicts settled',
		taps: 'Keys tapped',
		none: 'Not yet',
		close: 'Close',
	},

	settings: {
		heading: 'settings.ctl',
		sound: 'Sound',
		mute: 'Mute everything',
		volume: 'Volume',
		effects: 'Effect sounds',
		music: 'Music',
		screen: 'Screen',
		scanlines: 'Old screen lines',
		calm: 'Calm motion',
		batterySaver: 'Battery saver',
		batterySaverNote: 'No steam, snow or blinks in the office. Bugs still crawl. For every game in the arcade.',
		perfOverlay: 'Performance overlay',
		perfOverlayNote: 'Fps, timers and CSS loops in the corner. Tap the meter or the version line to hide. For every game in the arcade.',
		game: 'Game',
		tutorial: 'Replay the tutorial',
		title: 'Quit to title',
		reset: 'Delete company and records',
		resetConfirm: 'Delete it all? This cannot be undone.',
		resetYes: 'Delete everything',
		resetNo: 'Keep it',
		keys: 'Keyboard',
		keyList: [
			['Space', 'Write code'],
			['B', 'Squash the oldest bug'],
			['1 to 5', 'Open an app'],
			['K / T', 'Keep mine / Keep theirs'],
			['M', 'Mute'],
			['Esc', 'Close or go back'],
		],
		close: 'Close',
	},

	toast: {
		milestone: (name: string, n: number) => `${n} ${name}: 2× output!`,
		productMilestone: (name: string, n: number) => `${name} hits ${n} features: 2× income!`,
		launched: (name: string) => `${name} is live!`,
		invoice: (n: string) => `Honk! +${n}`,
		update: 'Update ready. Tap to reload.',
		combo: (n: number) => `Combo ×${n}`,
		squash: ['SQUASH', 'SPLAT', 'FIXED', 'CLOSED', 'WONTFIX', 'BONK'],
		feature: 'It is a feature!',
	},

	/** What a screen reader says for things with no words of their own. */
	spoken: {
		apps: 'Apps',
		mainMenu: 'Main menu',
		close: 'Close',
		putAway: (title: string) => `Put ${title} away`,
		review: (name: string) => `Read a review of ${name}`,
		squash: (name: string, hits: number) => `Squash ${name}, ${hits} ${hits === 1 ? 'hit' : 'hits'} left`,
		squashLogo: 'Squash the bug on the logo',
		office: (company: string, office: string, people: number) => `${company}, ${office}. ${people} ${people === 1 ? 'person' : 'people'} at work.`,
		team: 'Your team',
	},

	desktop: {
		bin: 'Recycle Heap',
		binBody: 'Contains: one roadmap, two apologies and a logo with a swoosh.',
		notes: 'Notes',
		notesBody: 'To do: 1. Become a tech giant. 2. Buy milk.',
		ok: 'Fine',
	},
};
