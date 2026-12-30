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
/** With `fromSpringDay`, the shop starts to sell it on that day of spring in year 1. */
export type SeedSale = { shop: SeedShop; price: number; fromYear?: number; fromSpringDay?: number };

/** How long a plant grows. `days` is null when it varies. `stages` has the days of each stage, for a crop that Speed-Gro works on. */
export type Growth = { days: number | null; irrigatedDays?: number; stages?: number[] };

/** What Speed-Gro does, and the shops that sell it for gold. */
export type SpeedGro = { percent: number; sales: SeedSale[] };

/** What one plant gives. `max` is there when the number varies, and `extraChance` (0 to 1) is the chance of one more, again and again. A plant with no `regrowDays` gives one harvest. */
export type Harvest = { min: number; max?: number; extraChance?: number; regrowDays?: number };

/** What the game counts a thing as. It decides what a machine makes from it. `forage` is wild food that is not a fruit or a mushroom. */
export type Group = 'fruit' | 'vegetable' | 'flower' | 'fish' | 'mushroom' | 'forage';

/** What a machine takes when anything of a group will do, such as "any fruit" for Wine. */
export type MadeFromAny = { groups: Group[]; count: number; except?: ItemId[] };

/** One of the things that a machine takes for a good. `yields` and `quality` are what the machine gives for it: a Golden Egg gives 3 Mayonnaise of gold quality. */
export type Choice = ItemCount & { yields?: number; quality?: Quality };

/** The price of a good that takes it from what goes in: `times` that price, and `plus` on top. */
export type GoodPrice = { times: number; plus: number };

/** A skill that raises the price of an item. The game calls it a profession. */
export type PriceSkill = 'tiller' | 'rancher' | 'artisan' | 'blacksmith' | 'gemologist' | 'fisher' | 'angler' | 'tapper';

/** Agriculturist raises no price: it makes crops grow faster. */
export type Skill = PriceSkill | 'agriculturist';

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
	oneOf?: Choice[];
	madeFromAny?: MadeFromAny;
	pricing?: GoodPrice;
	/** How many the recipe makes. Without it, one. */
	yields?: number;
	/** How you learn the recipe. */
	recipe?: string;
	/** Only for a thing that you craft by hand: its heading on the crafting page, such as "Sprinklers". */
	craft?: string;
	/** What the machine burns for each good. It is not in `oneOf` or `madeFromAny`. */
	fuel?: ItemId;
	/** Only for a thing that a machine takes as one of a group. */
	group?: Group;
	/** The skills that raise its price. */
	bonuses?: PriceSkill[];
	/** Only for a geode: what can be inside. */
	contains?: ItemId[];
	growth?: Growth;
	seed?: ItemId;
	harvest?: Harvest;
	/** Where a shop sells this seed for gold. Without it, no shop has a fixed price in gold. */
	sale?: SeedSale;
	speedGro?: SpeedGro;
	machine?: ItemId;
	/** In words, such as "about 4 days". */
	machineTime?: string;
	/** The title of the wiki page, when it is not the name. */
	page?: string;
};

export type AnimalId = string;

/** A farm animal. It is not an item, because you cannot hold it. */
export type Animal = {
	id: AnimalId;
	name: string;
	/** The price at Marnie's Ranch. null: she does not sell it. */
	price: number | null;
	/** The egg, for an animal that can come out of an incubator. */
	hatchesFrom?: ItemId;
	/** The smallest building that it can live in. */
	building: string;
	/** Days until it gives something. 0: right away. */
	grownAfter: number;
	/** Days between two things. */
	givesEvery: number;
	gives: ItemId[];
	/** The part of `gives` that needs a happy animal that likes you. */
	needsFriendship: ItemId[];
};

export type BuildingId = string;

/** Something that Robin or the Wizard builds. */
export type Building = {
	id: BuildingId;
	name: string;
	builder: 'robin' | 'wizard';
	price: number;
	materials: ItemCount[];
	/** Days until it is ready. 0: at once. */
	days: number;
	/** The building that you need first. This one takes its place. */
	upgradeOf?: BuildingId;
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
