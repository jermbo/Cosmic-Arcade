// The words of each upgrade. Write {mult} or {percent} where a line says a number,
// so the line stays true when you change the number.
import type { UPGRADE_NUMBERS } from '../progression/upgrades.ts';
import type { UpgradeWords } from '../shapes.ts';

export const UPGRADE_WORDS: Record<keyof typeof UPGRADE_NUMBERS, UpgradeWords> = {
	// The key
	'key-clicky': { name: 'Clicky Keyboard', blurb: 'Taps write {mult}× code. Coworkers write complaints.' },
	'key-monitor': { name: 'Second Monitor', blurb: 'Each tap also writes +{percent}% of team code.' },
	'key-gloves': { name: 'Typing Gloves', blurb: 'Taps write {mult}× code.' },
	'key-third': { name: 'A Third Monitor', blurb: 'Each tap also writes +{percent}% of team code.' },

	// Bugs
	'bug-swatter': { name: 'Rolled-up Memo', blurb: 'Bounties pay {mult}×.' },
	'bug-tests': { name: 'We Write Tests Now', blurb: '{percent}% fewer bugs.' },
	'bug-jar': { name: 'The Bug Jar', blurb: 'Bounties pay {mult}× again.' },
	'bug-fridays': { name: 'No Friday Deploys', blurb: '{percent}% fewer bugs.' },

	// Workers
	'intern-snacks': { name: 'Free Snacks', blurb: 'Interns write {mult}×. They are paid in crackers.' },
	'intern-badges': { name: 'Real Badges', blurb: 'Interns write {mult}×. One cried.' },
	'intern-mentors': { name: 'Mentor Program', blurb: 'Interns write {mult}×.' },
	'dev-coffee': { name: 'Better Coffee', blurb: 'Developers write {mult}×.' },
	'dev-chairs': { name: 'Chairs With Backs', blurb: 'Developers write {mult}×.' },
	'dev-headphones': { name: 'Noise-Cancelling Everything', blurb: 'Developers write {mult}×.' },
	'qa-magnifier': { name: 'Bigger Magnifier', blurb: 'QA testers squash {mult}× as fast.' },
	'wizard-robes': { name: 'Casual Robe Fridays', blurb: 'Senior Wizards write {mult}×.' },
	'wizard-tower': { name: 'A Quiet Tower', blurb: 'Senior Wizards write {mult}×.' },
	'designer-swatches': { name: 'Expensive Beige', blurb: 'Designers add {mult}× as much.' },
	'bot-manners': { name: 'Manners Patch', blurb: 'Code Bots write {mult}× and say sorry.' },
	'bot-glasses': { name: 'Reading Glasses', blurb: 'Code Bots write {mult}×.' },

	// Products
	'snoozely-widget': { name: 'Home Screen Nag', blurb: 'Snoozely earns {mult}×.' },
	'snoozely-pro': { name: 'Snoozely Pro', blurb: 'Snoozely earns {mult}×. It procrastinates faster.' },
	'snoozely-boards': { name: 'Snoozely for Boards', blurb: 'Snoozely earns {mult}×.' },
	'honkable-air': { name: 'Air Horn Tier', blurb: 'Honkable earns {mult}×.' },
	'honkable-geese': { name: 'Partner With Geese', blurb: 'Honkable earns {mult}×.' },
	'quackmind-bath': { name: 'Bathtub Cluster', blurb: 'Quackmind earns {mult}×.' },
	'quackmind-pond': { name: 'Duck Pond Region', blurb: 'Quackmind earns {mult}×.' },
	'ghostmeet-chains': { name: 'Rattling Chains', blurb: 'Ghostmeet earns {mult}×.' },
	'ghostmeet-poltergeist': { name: 'Poltergeist Plan', blurb: 'Ghostmeet earns {mult}×.' },
	'sockchain-pairs': { name: 'Matching Pairs', blurb: 'Sockchain earns {mult}×.' },
	'cloudherd-dog': { name: 'A Cloud Dog', blurb: 'Cloudherd earns {mult}×.' },

	// The whole company
	'all-plant': { name: 'An Office Plant', blurb: 'All code +{percent}%. His name is Gerald.' },
	'all-logo': { name: 'A New Logo', blurb: 'All income +{percent}%. It is the old logo, but rounder.' },
	'all-values': { name: 'Company Values Poster', blurb: 'All code +{percent}%. Value three is "Poster".' },
	'all-night': { name: 'Night Light Servers', blurb: 'Away time pays {percent}% instead of {normal}%.' },
	'all-jingle': { name: 'Legally Distinct Jingle', blurb: 'All income +{percent}%.' },
	'all-slide': { name: 'Slide Between Floors', blurb: 'All code +{percent}%. HR has notes.' },
};
