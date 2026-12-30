// The shape of the game data in src/data. The wiki converter writes it and the app reads it.

export const SEASONS = ['spring', 'summer', 'fall', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

/** The slug of a name: "Wild Horseradish" is "wild-horseradish". */
export type ItemId = string;
export type VillagerId = string;
export type BundleId = string;

export type Quality = 'silver' | 'gold' | 'iridium';

export type ItemCount = { item: ItemId; count: number };

export type SeedShop = 'pierre' | 'oasis' | 'egg-festival';
export type SeedSale = { shop: SeedShop; price: number; fromYear?: number };

/** How long a plant grows. `days` is null when it varies. */
export type Growth = { days: number | null; irrigatedDays?: number };

/** What one plant gives. `max` is there when the number varies, and `extraChance` (0 to 1) is the chance of one more, again and again. A plant with no `regrowDays` gives one harvest. */
export type Harvest = { min: number; max?: number; extraChance?: number; regrowDays?: number };

/** What the game counts a plant as. It decides what a machine makes from it. */
export type PlantGroup = 'fruit' | 'vegetable' | 'flower';

/** What a machine takes when any plant of a group will do, such as "any fruit" for Wine. */
export type MadeFromAny = { group: PlantGroup; count: number; except?: ItemId[] };

/** The price of such a good: `times` the price of the plant, and `plus` on top. */
export type GoodPrice = { times: number; plus: number };

/** A skill that raises the price of an item. The game calls it a profession. */
export type Skill = 'tiller' | 'artisan';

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
	/** For a good with a choice: one of these is enough, such as Corn or Sunflower for Oil. */
	oneOf?: ItemCount[];
	madeFromAny?: MadeFromAny;
	pricing?: GoodPrice;
	/** How many the recipe makes. Without it, one. */
	yields?: number;
	/** How you learn the recipe. */
	recipe?: string;
	/** Only for a plant that a machine takes. */
	group?: PlantGroup;
	/** The skill that raises its price. */
	bonus?: Skill;
	growth?: Growth;
	seed?: ItemId;
	harvest?: Harvest;
	/** Where a shop sells this seed for gold. Without it, no shop has a fixed price in gold. */
	sale?: SeedSale;
	machine?: ItemId;
	/** In words, such as "about 4 days". */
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
