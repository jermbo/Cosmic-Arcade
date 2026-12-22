// Emails, chat lines and pop-ups. A beat happens one time in a company, when its `when` is true.
// Add a beat anywhere in the list. Give it an id that no other beat has.
import type { WorkerId } from '../ids.ts';
import type { Beat, Chatter } from '../shapes.ts';

export const BEATS: Beat[] = [
	{
		id: 'welcome', when: { on: 'start' },
		email: { from: 'mum', subject: 'Your new business', body: 'Your father says a software company needs a computer. I found one in the garage. It still turns on. The amber bits are normal. Eat something.' },
	},
	{
		id: 'first-launch', when: { on: 'launch', product: 'snoozely' },
		popup: { from: 'kettle', title: 'It is live', body: 'Snoozely has its first customer. They have postponed reviewing it.', button: 'Nice' },
		email: { from: 'mum', subject: 'I downloaded it', body: 'I asked it to remind me to call you. It said Friday. It did not say which one.' },
	},
	{
		id: 'first-intern', when: { on: 'hire', worker: 'intern', count: 1 },
		chat: [
			{ from: 'pip', text: 'Hi! I am Pip. Where do I put my lunch and also my code?' },
			{ from: 'pip', text: 'Found the code place.' },
		],
	},
	{
		id: 'three-interns', when: { on: 'hire', worker: 'intern', count: 3 },
		chat: [{ from: 'pip', text: 'There are three of me now. We have voted me leader.' }],
	},
	{
		id: 'ten-interns', when: { on: 'hire', worker: 'intern', count: 10 },
		email: { from: 'pip', subject: 'Intern council', body: 'We have formed a council. Our first demand is a second chair. Our second demand is for you to say good morning with feeling.' },
	},
	{
		id: 'first-bug', when: { on: 'firstBug' },
		chat: [{ from: 'pip', text: 'There is a pink guy on the floor. Do we pay him?' }],
		popup: { from: 'kettle', title: 'Bug detected', body: 'Bugs slow your income. Tap one to squash it and collect a bounty.', button: 'Got it' },
	},
	{
		id: 'crowded', when: { on: 'crowdedBugs', count: 6 },
		chat: [{ from: 'pip', text: 'The bugs have started a standup. It is going better than ours.' }],
	},
	{
		id: 'squash-25', when: { on: 'squashed', count: 25 },
		email: { from: 'mum', subject: 'Pest control', body: 'Pip tells me you have been stamping on things all day. Is this what computers are? Wear closed shoes.' },
	},
	{
		id: 'squash-100', when: { on: 'squashed', count: 100 },
		popup: { from: 'kettle', title: 'Achievement-shaped thing', body: '100 bugs squashed. Their families have been notified. They are also bugs.', button: 'Oh no' },
	},
	{
		id: 'seed', when: { on: 'round', round: 'seed' },
		email: { from: 'rhonda', subject: 'The money', body: 'I have sent the money. I need two things from you: growth, and for Pip to stop replying to all. — R.' },
		chat: [
			{ from: 'pip', text: 'WE HAVE COLOURS.' },
			{ from: 'pip', text: 'Also a developer can apply now. Be cool.' },
		],
	},
	{
		id: 'first-developer', when: { on: 'hire', worker: 'developer', count: 1 },
		chat: [
			{ from: 'gus', text: 'Gus. Developer. It works on my machine. I brought my machine.' },
			{ from: 'pip', text: 'He is so tall in spirit.' },
		],
	},
	{
		id: 'honk-live', when: { on: 'launch', product: 'honkable' },
		email: { from: 'rhonda', subject: 'Re: honking', body: 'My assistant honked at me nine times during lunch. Invoices look healthy. Please never explain this product to me.' },
	},
	{
		id: 'series-a', when: { on: 'round', round: 'seriesA' },
		email: { from: 'rhonda', subject: 'Series A, congratulations', body: 'The board wants testers. I told them you test in production. They did not laugh. Hire testers.' },
		chat: [{ from: 'gus', text: 'Shadows on the windows. We are practically a real company.' }],
	},
	{
		id: 'first-qa', when: { on: 'hire', worker: 'qa', count: 1 },
		chat: [
			{ from: 'noor', text: 'I broke the coffee machine, the door and your login. You are welcome.' },
			{ from: 'gus', text: 'I like her. I am afraid of her.' },
		],
	},
	{
		id: 'duck-live', when: { on: 'launch', product: 'quackmind' },
		chat: [{ from: 'noor', text: 'I explained a bug to the duck. The duck said "totally". Bug gone.' }],
	},
	{
		id: 'shipper', when: { on: 'manager', manager: 'shipper' },
		chat: [
			{ from: 'priya', text: 'Hi team. I will be shipping things while you are still discussing them.' },
			{ from: 'pip', text: 'Is she allowed to just DO it?' },
		],
	},
	{
		id: 'series-b', when: { on: 'round', round: 'seriesB' },
		email: { from: 'rhonda', subject: 'Visionary', body: 'A magazine wants to call you visionary. They need a photo where you look past the camera at something expensive. Practise.' },
		chat: [{ from: 'noor', text: 'Everything is shiny. I can see my reflection in the taskbar.' }],
	},
	{
		id: 'first-wizard', when: { on: 'hire', worker: 'wizard', count: 1 },
		chat: [
			{ from: 'mara', text: 'I read your codebase on the way up the stairs.' },
			{ from: 'gus', text: 'What did you think?' },
			{ from: 'mara', text: 'I took the stairs again to calm down.' },
		],
	},
	{
		id: 'first-designer', when: { on: 'hire', worker: 'designer', count: 1 },
		chat: [{ from: 'bix', text: 'Who chose this beige. I only want to talk.' }],
	},
	{
		id: 'ghost-live', when: { on: 'launch', product: 'ghostmeet' },
		email: { from: 'mara', subject: 'Meetings', body: 'The ghost attended all of mine today. I wrote more code than I did last quarter. I have never been fond of anything. I am fond of the ghost.' },
	},
	{
		id: 'recruiter', when: { on: 'manager', manager: 'recruiter' },
		chat: [{ from: 'otto', text: 'People! I love people. I am going to get you so many. There will be cake for each.' }],
	},
	{
		id: 'exterminator', when: { on: 'manager', manager: 'exterminator' },
		chat: [{ from: 'mudge', text: 'Mudge. Twenty years on the beetle beat. Stand back from the keyboard.' }],
	},
	{
		id: 'series-c', when: { on: 'round', round: 'seriesC' },
		email: { from: 'rhonda', subject: 'The end game', body: 'Series C is in. Next stop is the bell. Between now and then, do not say anything on a microphone.' },
		chat: [{ from: 'bix', text: 'The computer is so thin. I could cut bread with it.' }],
	},
	{
		id: 'first-bot', when: { on: 'hire', worker: 'bot', count: 1 },
		chat: [
			{ from: 'bot', text: 'Hello! I have already written your code. I have also written code you did not want!' },
			{ from: 'noor', text: 'Oh, this one is going to feed me.' },
		],
	},
	{
		id: 'typist', when: { on: 'manager', manager: 'typist' },
		chat: [{ from: 'juno', text: 'Go sit down. I have got the key. Drink some water.' }],
	},
	{
		id: 'sock-live', when: { on: 'launch', product: 'sockchain' },
		email: { from: 'mum', subject: 'Socks', body: 'I have put your old school socks on the Sockchain. A man in Norway owns one now. Is that allowed?' },
	},
	{
		id: 'cloud-live', when: { on: 'launch', product: 'cloudherd' },
		chat: [{ from: 'pip', text: 'I am walking Cloud 7. If I am not back by five, look up.' }],
	},
	{
		id: 'earned-1m', when: { on: 'earned', amount: 1000000 },
		popup: { from: 'rhonda', title: 'One million', body: 'You have earned a million. Act like it has happened before.', button: 'Easy' },
	},
	{
		id: 'earned-50m', when: { on: 'earned', amount: 50000000 },
		email: { from: 'otto', subject: 'Looking back', body: 'Pip found the first line of code you ever wrote. We framed it. It has a typo. We framed it with pride.' },
	},
	{
		id: 'snoozely-50', when: { on: 'level', product: 'snoozely', level: 50 },
		email: { from: 'priya', subject: 'Snoozely roadmap', body: 'We are at fifty features. Users have asked for fewer. I have scheduled that request for next year, in Snoozely.' },
	},
];

/** Lines that the team says now and then. */
export const CHATTER: Chatter[] = [
	{ from: 'pip', text: 'Is it normal that I am having fun?', needs: ['intern'] },
	{ from: 'pip', text: 'I named all my variables after snacks. Productivity is delicious.', needs: ['intern'] },
	{ from: 'pip', text: 'I fixed the printer by being nice to it.', needs: ['intern'] },
	{ from: 'pip', text: 'What is a database? Asking for the database.', needs: ['intern'] },
	{ from: 'gus', text: 'Works on my machine.', needs: ['developer'] },
	{ from: 'gus', text: 'I will refactor it. I will not refactor it.', needs: ['developer'] },
	{ from: 'pip', text: 'Gus has been "almost done" since breakfast.', needs: ['intern', 'developer'] },
	{ from: 'gus', text: 'Pip, why is the build singing?', needs: ['intern', 'developer'] },
	{ from: 'noor', text: 'I found a bug that only happens on birthdays. Cancel yours.', needs: ['qa'] },
	{ from: 'noor', text: 'I typed an emoji into the age field. Beautiful carnage.', needs: ['qa'] },
	{ from: 'gus', text: 'Noor, it is not a bug if nobody finds it. Stop finding it.', needs: ['developer', 'qa'] },
	{ from: 'mara', text: 'That meeting could have been silence.', needs: ['wizard'] },
	{ from: 'mara', text: 'I deleted 2,000 lines. You are all faster now.', needs: ['wizard'] },
	{ from: 'mara', text: 'Pip asked a good question. I need to lie down.', needs: ['intern', 'wizard'] },
	{ from: 'bix', text: 'I can hear that the icons are misaligned.', needs: ['designer'] },
	{ from: 'bix', text: 'New brand colour just dropped. It is "Tuesday".', needs: ['designer'] },
	{ from: 'gus', text: 'Bix, the button is fine. Bix. Put the ruler down.', needs: ['developer', 'designer'] },
	{ from: 'bot', text: 'I am 100% confident, which is my only setting!', needs: ['bot'] },
	{ from: 'bot', text: 'I added a feature nobody asked for. You are welcome in advance!', needs: ['bot'] },
	{ from: 'mara', text: 'The bot called my code "a bold choice". I am keeping an eye on it.', needs: ['wizard', 'bot'] },
	{ from: 'otto', text: 'Cake in the kitchen for whoever has a birthday or wants one.', round: 'seriesB' },
	{ from: 'rhonda', text: 'Just checking in. Is the arrow still going up?', round: 'seed' },
	{ from: 'priya', text: 'Quick one: can we make it do the thing, by now?', round: 'seriesA' },
	{ from: 'juno', text: 'Whoever put a fish in the microwave: we are all very disappointed.', round: 'seriesC' },
];

/** One of these shows in the "While you were gone" report. */
export const AWAY_NOTES: { text: string; needs?: WorkerId[] }[] = [
	{ text: 'Your chair spent the time spinning slowly.' },
	{ text: 'A pigeon attended the standup and made good points.' },
	{ text: 'Pip put a "do not touch" sign on your keyboard, then touched it.', needs: ['intern'] },
	{ text: 'The interns held an election. The coffee machine won.', needs: ['intern'] },
	{ text: 'Gus refactored the same file four times. It is now the original.', needs: ['developer'] },
	{ text: 'Noor tested the fire alarm. Thoroughly.', needs: ['qa'] },
	{ text: 'Mara answered one email with the word "no". Morale rose.', needs: ['wizard'] },
	{ text: 'Bix repainted the wall the same beige, but better.', needs: ['designer'] },
	{ text: 'Botholomew wrote you a poem. It compiles.', needs: ['bot'] },
	{ text: 'Someone ordered 300 stress balls on the company card. They are working.' },
];
