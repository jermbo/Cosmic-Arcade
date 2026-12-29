// The shape of the game data in src/data. The wiki converter writes it and the app reads it.

export const SEASONS = ['spring', 'summer', 'fall', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

/** The slug of a name: "Wild Horseradish" is "wild-horseradish". */
export type ItemId = string;
export type VillagerId = string;
export type BundleId = string;

export type Quality = 'silver' | 'gold' | 'iridium';

export type ItemCount = { item: ItemId; count: number };

/** How long a plant grows. `days` is null when it varies. */
export type Growth = { days: number | null; irrigatedDays?: number };

/** What one plant gives. `max` is there when the number varies, and `extraChance` (0 to 1) is the chance of one more, again and again. A plant with no `regrowDays` gives one harvest. */
export type Harvest = { min: number; max?: number; extraChance?: number; regrowDays?: number };

export type Item = {
	id: ItemId;
	name: string;
	/** A short label, such as "Fish" or "Crop". */
	kind: string;
	/** Where to get it, in plain text. null: the wiki page gives no source. */
	source: string | null;
	/** null: the wiki page gives no season. */
	seasons: Season[] | null;
	/** Extra words on the season, such as "All on Ginger Island". */
	seasonNote?: string;
	/** The base price in gold. null: it has no fixed price, or the wiki page gives none. */
	sellPrice: number | null;
	/** The price in words, when it is not one number. */
	sellNote?: string;
	/** For fish. */
	catch?: { place: string | null; time: string | null; weather: string | null };
	/** What it is made from. */
	ingredients?: ItemCount[];
	/** The ingredients in words, when they are not a plain list of items. */
	ingredientsNote?: string;
	/** How you learn the recipe. */
	recipe?: string;
	/** For the calculators to come: the crop, its seed, and the machine. */
	growth?: Growth;
	seed?: ItemId;
	harvest?: Harvest;
	/** What a shop asks for this seed, in gold. Without it, no shop has a fixed price in gold. */
	seedPrice?: number;
	machine?: ItemId;
	machineTime?: string;
	/** The title of the wiki page, when it is not the name. */
	page?: string;
};

export type Villager = {
	id: VillagerId;
	name: string;
	birthday: { season: Season; day: number } | null;
	home: string | null;
	canMarry: boolean;
	/** The villager's own tastes. The gifts almost everyone likes are in universal-gifts.json. */
	loves: ItemId[];
	likes: ItemId[];
	/** Universal gifts that this villager does not love or like. */
	exceptions: ItemId[];
};

export type UniversalGifts = { loves: ItemId[]; likes: ItemId[] };

export type BundleItem = {
	item: ItemId;
	count: number;
	/** The lowest quality that counts. null: any quality. */
	quality: Quality | null;
	source: string | null;
};

export type RoomId = string;
export type Room = { id: RoomId; name: string; reward: string };

export type Bundle = {
	id: BundleId;
	name: string;
	room: RoomId;
	/** How many items finish the bundle. It can be fewer than the items it lists. 0 for the Vault. */
	pick: number;
	/** One row for each item. A remixed row can hold more than one: the farm gets one of them. */
	rows: BundleItem[][];
	/** Only for a remixed bundle: the farm shows this many of the rows, picked at random. */
	shown?: number;
	/** Only for the Vault: the price in gold. */
	gold?: number;
	reward: ItemCount | null;
};

/** One place in a remixed room. The farm gets `count` of these bundles. */
export type RemixSlot = { room: RoomId; count: number; bundles: BundleId[] };

export type BundleData = {
	rooms: Room[];
	standard: Bundle[];
	remixed: { slots: RemixSlot[]; bundles: Bundle[] };
	/** The bundle in the abandoned JojaMart. It is not part of the Community Center. */
	missing: Bundle;
};

export type Festival = {
	id: string;
	name: string;
	season: Season;
	from: number;
	to: number;
	place: string | null;
	time: string | null;
};

export type JojaProject = { id: string; name: string; description: string; price: number };
export type JojaData = { membership: number; projects: JojaProject[] };
