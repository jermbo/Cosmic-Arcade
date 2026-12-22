import type { SurpriseKind } from '../levels/types.ts';

/** All the words of the Evening News. To add a joke, add a line. `{car}` and the like are filled in from the run. */

export interface StoryFacts {
	junction: string;
	/** The name of the car, such as "Boomer". */
	car: string;
	money: string;
	wrecks: number;
	chain: number;
	buses: number;
	tankers: number;
	barrels: number;
	breakers: number;
	/** Height of the highest flight in metres. */
	height: number;
	/** The surprise that went off, if any, and how many vehicles it hit. */
	surprise: SurpriseKind | undefined;
	surpriseHits: number;
	hopBus: number;
	iceCream: boolean;
	/** The first and the last vehicle that was wrecked, in small letters. */
	first: string;
	last: string;
}

export interface Headline {
	/** A higher weight wins more often. Give the rare events the high ones. */
	weight: number;
	when: (f: StoryFacts) => boolean;
	title: string;
	quote: string;
}

const always = (): boolean => true;

export const HEADLINES: Headline[] = [
	{ weight: 5, when: (f) => f.iceCream, title: 'Ice cream van lost. Town in tears.', quote: '"It was two scoops of sadness," says a child.' },
	{ weight: 4, when: (f) => f.hopBus > 0, title: 'Driver catches the bus. Literally.', quote: '"They did not even have a ticket," says a passenger.' },

	{ weight: 5, when: (f) => f.surprise === 'train' && f.surpriseHits > 0, title: 'Train on time. Traffic is not.', quote: '"We are very proud of the 9:15," says the railway.' },
	{ weight: 4, when: (f) => f.surprise === 'train', title: '9:15 train gets there at 9:15. Nobody can believe it.', quote: '"It went past. It was lovely," says a train fan.' },
	{ weight: 5, when: (f) => f.surprise === 'crane' && f.surpriseHits > 2, title: 'Delivery arrives early, from above', quote: '"I did ask for next day," says the owner.' },
	{ weight: 4, when: (f) => f.surprise === 'crane', title: 'Crane drops everything to help', quote: '"I only went for a sandwich," says the crane driver.' },
	{ weight: 5, when: (f) => f.surprise === 'station', title: 'Gas prices go up. So does the gas station.', quote: '"Pump 3 was always a bit odd," says the cashier.' },
	{ weight: 4, when: (f) => f.surprise === 'station', title: 'Gas station now an open-air gas station', quote: '"We are still open. Very open," says the owner.' },
	{ weight: 5, when: (f) => f.surprise === 'fireworks', title: 'Fireworks show a week early. Critics love it.', quote: '"Ooh," says the crowd. "Aah," it adds later.' },
	{ weight: 4, when: (f) => f.surprise === 'fireworks', title: 'Stall sells out in three seconds', quote: '"Our best day ever," says the seller, from far away.' },
	{ weight: 5, when: (f) => f.surprise === 'globe' && f.surpriseHits > 3, title: 'World out of control, say drivers', quote: '"I saw the whole world coming at me," says one.' },
	{ weight: 4, when: (f) => f.surprise === 'globe', title: 'It really does go round', quote: '"This proves it," says a science teacher.' },
	{ weight: 5, when: (f) => f.surprise === 'blimp', title: 'We have lost contact with our blimp. Oh. There it is.', quote: '"This is a very local story," says our reporter.' },
	{ weight: 4, when: (f) => f.surprise === 'blimp', title: 'News lands in the city centre', quote: '"You could say it is breaking," says our pilot.' },

	{ weight: 4, when: (f) => f.height >= 20, title: 'Flying car is here, says future', quote: 'A {last} went {height} metres up. It then went down.' },
	{ weight: 3, when: (f) => f.height >= 12, title: 'Local car gets its wings', quote: '"It flew {height} metres high," says an angry pigeon.' },
	{ weight: 4, when: (f) => f.buses > 0 && f.tankers > 0, title: 'Bus meets tanker. Driver blames the sun.', quote: 'It was cloudy.' },
	{ weight: 3, when: (f) => f.tankers >= 3, title: '{tankers} tankers go boom. City orders new windows.', quote: '"My soup fell over," says a neighbour.' },
	{ weight: 3, when: (f) => f.buses >= 3, title: '{buses} buses come at once, then stop', quote: '"I waited all day for one," says a passenger.' },
	{ weight: 2, when: (f) => f.buses === 1, title: 'Bus takes unplanned stop', quote: '"This is not my stop," says everyone on board.' },
	{ weight: 3, when: (f) => f.barrels >= 5, title: 'Who keeps leaving barrels here?', quote: '{barrels} red barrels are gone. The city will put out new ones.' },
	{ weight: 3, when: (f) => f.breakers >= 3, title: 'Same car blows up {breakers} times, feels fine', quote: '"It buffs right out," says the driver.' },
	{ weight: 3, when: (f) => f.chain >= 50, title: 'Domino champion "just went for milk"', quote: '{chain} hits in a row. The milk is fine.' },
	{ weight: 2, when: (f) => f.chain >= 20, title: 'One thing leads to another. And another.', quote: 'Experts count {chain} others.' },
	{ weight: 3, when: (f) => f.wrecks >= 60, title: '{junction} is now a car park', quote: '"Parking was always a problem here," says the mayor.' },
	{ weight: 2, when: (f) => f.wrecks >= 30, title: '{wrecks} vehicles take a nap at {junction}', quote: '"Shh," says the police.' },
	{ weight: 2, when: (f) => f.wrecks >= 15, title: 'Rush hour cancelled', quote: '{wrecks} drivers will be a little late.' },
	{ weight: 1, when: (f) => f.wrecks >= 5, title: '{car} driver "did not see the junction"', quote: 'Or the {wrecks} vehicles in it.' },
	{ weight: 1, when: (f) => f.wrecks >= 5, title: 'Short cut turns out long', quote: '"The map said straight on," says the driver.' },
	{ weight: 1, when: (f) => f.wrecks < 5 && f.wrecks > 0, title: 'Small bump, big sigh', quote: 'A {first} has a scratch. It wants to talk about it.' },
	{ weight: 1, when: (f) => f.wrecks < 5, title: 'Slow news day at {junction}', quote: '"I have seen worse parking," says a local.' },
	{ weight: 0, when: always, title: 'Driver stops for nobody at {junction}', quote: 'Damage: {money}. Regret: none.' },
];

/** Small news for the line at the bottom. Four of them run in each show. */
export const TICKER: string[] = [
	'Duck crosses road. Reason still unknown',
	'Weather: bits of car, then sun',
	'Car wash reports quiet day',
	'Man finds keys. They were in his hand',
	'Traffic light feels ignored',
	'Mayor opens new junction. Mayor closes new junction',
	'Insurance office moves to a secret place',
	'Cone named employee of the month',
	'Sport: pile-up wins by a bumper',
	'Cat asleep on warm bonnet. Do not move cat',
	'Roundabout: "I am going in circles"',
	'Local horn heard in next town',
	'Survey: nine in ten drivers are the other one',
	'Pothole turns ten. Party on Friday',
	'Tow truck driver buys third boat',
	'Study finds brakes help',
];
