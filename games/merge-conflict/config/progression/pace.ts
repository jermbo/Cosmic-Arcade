// The numbers that shape the whole game. Numbers for one thing are in the file of that thing.
// After a change, run `npm run sim -w merge-conflict` to see the new pace.
import type { RoundId } from '../ids.ts';

export const TAP = {
	/** Code for one tap before upgrades and the team. */
	base: 1,
	/** Each tap also gets this part of the team's code per second. */
	teamShare: 0.04,
	/** Flow: taps in a row raise the tap value up to this many times. */
	flowMax: 2,
	/** Taps needed to fill the flow bar. */
	flowTaps: 30,
	/** The part of the flow bar lost each second with no tap. */
	flowDecay: 0.2,
};

/** At these counts, a kind of worker or a product multiplies its work. Smallest first. */
export const MILESTONES = [10, 25, 50, 100, 150, 200, 250, 300];
export const MILESTONE_MULT = 2;

export const BUGS = {
	/** Bugs start when the team has this many people. */
	startTeam: 3,
	/** Seconds between bugs for a small team. */
	baseInterval: 14,
	/** The shortest gap between bugs. */
	minInterval: 4.5,
	/** A bigger team ships more bugs. The gap shrinks by this part for each person. */
	perPerson: 0.012,
	maxAlive: 9,
	/** Bugs can never slow income by more than this part. */
	maxPenalty: 0.5,
	/** Squashes closer than this many seconds build a combo. */
	comboSeconds: 2.5,
	/** Each combo step adds this part to the bounty. */
	comboStep: 0.1,
	comboMax: 2,
	/** A bug that a QA tester squashes pays this part of the bounty. */
	autoBounty: 0.5,
	/** The team does not squash a bug younger than this, so you get the first go. */
	autoDelaySeconds: 3,
	/** A bug that a developer fixes pays this part of the bounty. Developers take bugs that nobody else took. */
	fixBounty: 0.25,
};

export const CONFLICTS: {
	startRound: RoundId;
	firstDelay: number;
	minGap: number;
	maxGap: number;
	patience: number;
	noRepeat: number;
	showSeconds: number;
} = {
	/** Conflicts begin when this round is raised. */
	startRound: 'seed',
	/** Seconds from that moment to the first card. */
	firstDelay: 40,
	/** Seconds between two cards: a random time from minGap to maxGap. */
	minGap: 100,
	maxGap: 190,
	/** A card that nobody answers settles itself after this long. */
	patience: 45,
	/** This many other conflicts happen before one can come back. */
	noRepeat: 5,
	/** How long a silly office change lasts when its side has no bonus. */
	showSeconds: 25,
};

export const MANAGERS = {
	/** The shipping manager ships at most this many features each second. */
	shipsPerSecond: 3,
	/** The hiring manager hires a person who costs less than this part of your cash. */
	hireBudget: 0.12,
	/** Seconds between two hires of the hiring manager. */
	hireSeconds: 0.6,
	/** The bug manager squashes one bug in this many seconds, at the full bounty. */
	squashSeconds: 2.5,
	typistTapsPerSecond: 3,
};

export const AWAY = {
	/** A gap shorter than this shows no report. */
	reportAfterSeconds: 60,
	/** The first company counts this much away time. */
	baseSeconds: 60 * 60,
	/** Each IPO adds this much, for good. */
	perIpoSeconds: 30 * 60,
	/** The away limit never goes past this. */
	maxSeconds: 5 * 60 * 60,
	/** Away time pays this part of the normal rate. */
	efficiency: 0.5,
	/** The most bugs that wait for you. */
	maxBugs: 4,
};

export const IPO = {
	/** Shares at an IPO: this number times the square root of (money earned / goal). */
	sharesAtGoal: 12,
	/** Each share adds this part to code and money, for all later companies. */
	bonusPerShare: 0.05,
	/** Each company after an IPO has funding goals and cash this many times higher. */
	goalGrowth: 1.6,
	/** Company value: money earned in this company times this number. */
	valueMultiple: 80,
	/** Each earlier IPO makes the value this many times higher, so the rank climbs. */
	valueGrowth: 4,
};

export const STORY = {
	/** Seconds from the start of play to the first idle chat line. */
	firstChatSeconds: 25,
	/** Seconds between two idle chat lines. */
	chatGapSeconds: 55,
};
