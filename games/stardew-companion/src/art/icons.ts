// Pixel icons, drawn for this app. Each row is 12 pixels, and each letter is a color. A dot is empty.

const COLORS: Record<string, string> = {
	k: '#2b1a12', w: '#fff6dd', r: '#d9534a', R: '#a5342f', o: '#ee9b3f', y: '#f6cf5a', g: '#6fae4a', G: '#3f7a38', b: '#5aa0d8', B: '#34649c',
	p: '#b57bd0', P: '#7d4a9c', n: '#9c6237', N: '#6f4022', s: '#c3c1cf', S: '#85839a', i: '#f3a9b8', t: '#e8c9a0', T: '#c79a66',
};

const ICONS = {
	search: ['..kkkk......', '.kwwwwk.....', 'kwbbbbwk....', 'kwbwbbwk....', 'kwbbbbwk....', 'kwbbbbwk....', '.kwwwwkk....', '..kkkknnk...', '......knnk..', '.......knnk.', '........knk.', '.........k..'],
	calendar: ['..k....k....', '.kskkkkskkk.', 'krrrrrrrrrrk', 'krrrrrrrrrrk', 'kkkkkkkkkkkk', 'kwwwwwwwwwwk', 'kwswswswswwk', 'kwwwwwwwwwwk', 'kwswsrrswwwk', 'kwwwwrrwwwwk', 'kwwwwwwwwwwk', '.kkkkkkkkkk.'],
	heart: ['............', '..kk...kk...', '.krrk.krrk..', 'krwrrkrrrrk.', 'krwrrrrrrrk.', 'krrrrrrrrRk.', '.krrrrrrRk..', '..krrrrRk...', '...krrRk....', '....kRk.....', '.....k......', '............'],
	bundle: ['...kk.kk....', '..krrkrrk...', '...krrrk....', '..kkkrkkk...', '.ktttrtttk..', 'kttttrttttk.', 'kttttrttttk.', 'krrrrrrrrrk.', 'kttttrtttTk.', 'kttttrttTTk.', '.kTTTrTTTk..', '..kkkkkkk...'],
	barn: ['.....kk.....', '....krrk....', '...krrrrk...', '..krrwwrrk..', '.krrrwwrrrk.', 'krrrrrrrrrrk', 'kRwwwwwwwwRk', '.kRwNNNNwRk.', '.kRwNwwNwRk.', '.kRwNwwNwRk.', '.kRwNNNNwRk.', '.kkkkkkkkkk.'],
	gear: ['....kkkk....', '.kkkksskkkk.', '.ksskssksSk.', '.ksssssssSk.', 'kkksskksskkk', 'kssss..sssSk', 'kssss..ssSSk', 'kkksskksSkkk', '.kssssssSSk.', '.ksSkSSkSSk.', '.kkkkSSkkkk.', '....kkkk....'],
	sun: ['.....oo.....', '.o...oo...o.', '..o.kkkk.o..', '...kyyyyk...', '..kywyyyyk..', 'ookyyyyyykoo', 'ookyyyyyykoo', '..kyyyyyok..', '...kyyook...', '..o.kkkk.o..', '.o...oo...o.', '.....oo.....'],
	moon: ['....kkkk....', '..kkyyyk....', '.kyyyyk.....', '.kywyk....w.', 'kyyyyk......', 'kyyyyk..w...', 'kyyyyyk.....', 'kyyyyyykkkk.', '.kyyyyyyyyk.', '.kyyyyyyyk..', '..kkyyykk...', '....kkk.....'],
	spring: ['....kkk.....', '...kiiik....', '.kkkiiikkk..', 'kiiikikiiik.', 'kiiikykiiik.', 'kiiikikiiik.', '.kkkiiikkk..', '...kiiik....', '....kkk..kk.', '.....Gk.kgGk', '.....GkkgGk.', '......GGkk..'],
	summer: ['.....oo.....', '.o...oo...o.', '..o.kkkk.o..', '...kyyyyk...', '..kywyyyyk..', 'ookyyyyyykoo', 'ookyyyyyykoo', '..kyyyyyok..', '...kyyook...', '..o.kkkk.o..', '.o...oo...o.', '.....oo.....'],
	fall: ['.....kk.....', '....kook....', '.kk.kook.kk.', '.kokkrokkok.', '..kooroook..', 'kkooorroookk', '.koorrrrook.', '..koorrook..', '...korrok...', '....krrk....', '.....nn.....', '.....n......'],
	winter: ['.....bb.....', '..b..bb..b..', '...b.bb.b...', '....bwwb....', 'b..bwbbwb..b', 'bbbbbwwbbbbb', 'bbbbbwwbbbbb', 'b..bwbbwb..b', '....bwwb....', '...b.bb.b...', '..b..bb..b..', '.....bb.....'],
	fish: ['............', '....kkkkk...', 'kk.kbbbbbkk.', 'kbkbbBbbbbbk', 'kbbbBbbbwkbk', 'kBbbBbbbkkbk', 'kBbbbBbbbbbk', 'kBkbbbbbbwk.', 'kk.kwwwwwk..', '....kkkkk...', '............', '............'],
	seed: ['..kkkkkkkk..', '.kttttttttk.', '.kTTTTTTTTk.', '.kwwwwwwwwk.', '.kwwgwwgwwk.', '.kwggwwggwk.', '.kwwggggwwk.', '.kwwwGGwwwk.', '.kwwwGGwwwk.', '.kTTTTTTTTk.', '.kttttttttk.', '..kkkkkkkk..'],
	crop: ['...kk..kk...', '..kggkkggk..', '..kGggggGk..', '...kGggGk...', '..kkkkkkkk..', '.kooooooook.', '.kowoooook..', '..koooook...', '..kooook....', '...koook....', '....kok.....', '.....k......'],
	fruit: ['......kk....', '.....kngk...', '..kkkngGkk..', '.krrrrrrrrk.', 'krwwrrrrrrrk', 'krwrrrrrrrRk', 'krrrrrrrrrRk', 'krrrrrrrrrRk', '.krrrrrrrRk.', '.krrrrrrRRk.', '..kRRkkRRk..', '...kk..kk...'],
	flower: ['...kkkkk....', '..kppkppk...', '.kpppkpppk..', '.kppkykppk..', '.kpppkpppk..', '..kppkppk...', '...kkgkk....', '.kk..gk.kk..', 'kggk.gkkggk.', '.kGgkgkgGk..', '..kkGgGkk...', '....kGk.....'],
	mushroom: ['...kkkkkk...', '..krrrrrrk..', '.krwwrrrwrk.', 'krrwwrrrrrrk', 'krrrrrrwwrRk', 'kRrwrrrwwRRk', '.kkkkkkkkkk.', '...kwwwtk...', '...kwwwtk...', '...kwwwtk...', '..kwwwwttk..', '...kkkkkk...'],
	leaf: ['.......kkkk.', '.....kkgggk.', '....kgggggk.', '...kgggGggk.', '..kggGgggGk.', '..kgggGggk..', '.kgGggGgGk..', '.kggGGggk...', '.kGgGgGk....', '..kGGkk.....', '.kGkk.......', '.kk.........'],
	dish: ['....w..w....', '...w..w.....', '....w..w....', '............', '..kkkkkkkk..', '.kooyoogook.', 'kyoogooyoook', 'kkkkkkkkkkkk', '.kbbbbbbbBk.', '.kbbbbbbBBk.', '..kbbbbBBk..', '...kkkkkk...'],
	jar: ['...kkkkkk...', '..knnnnnNk..', '..kkkkkkkk..', '.kwsssssswk.', '.kwrrrrrrsk.', '.kwrwrrrrsk.', '.kwwwwwwwsk.', '.kwtttttwsk.', '.kwwwwwwwsk.', '.kwrrrrrRsk.', '.kwRRRRRRsk.', '..kkkkkkkk..'],
	egg: ['............', '....kkkk....', '...kwwwwk...', '..kwwwwwwk..', '..kwwwwwwk..', '.kwwwwwwwtk.', '.kwwwwwwwtk.', '.kwwwwwwttk.', '.kwwwwwwttk.', '..kwwwtttk..', '...kkkkkk...', '............'],
	gem: ['............', '..kkkkkkkk..', '.kpwwppppPk.', 'kpwwpppppPPk', 'kkkkkkkkkkkk', '.kppkppkPPk.', '.kppkppkPPk.', '..kpkppkPk..', '..kppkkPPk..', '...kppPPk...', '....kpPk....', '.....kk.....'],
	bone: ['..kk........', '.kwwk.......', 'kwwwwk......', 'kwwwwwk.....', '.kkwwwwk....', '...kwwwtk...', '....kwwwtk..', '.....kwwwtkk', '......kwwwwk', '.......kwwtk', '........kwk.', '.........k..'],
	resource: ['............', '....kkkk....', '..kkssssk...', '.kswwsssSk..', '.kswsssssSk.', 'ksssssSsssSk', 'kssSssssssSk', 'ksssssssSSSk', 'kSsssSssSSSk', '.kSSSSSSSSk.', '..kkkkkkkk..', '............'],
	crafted: ['..kkkkkkkk..', '.kssssssssk.', 'kssssssssSSk', 'kkkkkkkkkkkk', '.knnnnnnnNk.', '.knkkkkkkNk.', '.knkoyyokNk.', '.knkroorkNk.', '.knkrrrrkNk.', '.knkkkkkkNk.', '.kNNNNNNNNk.', '..kkkkkkkk..'],
	book: ['.kkkkkkkkkk.', 'kBbbbbbbbbbk', 'kBbyyyyyybbk', 'kBbbbbbbbbbk', 'kBbbbyybbbbk', 'kBbbyyyybbbk', 'kBbbbyybbbbk', 'kBbbbbbbbbbk', 'kBbyyyyyybbk', 'kBkkkkkkkkkk', 'kwwwwwwwwwsk', '.kkkkkkkkkk.'],
	ring: ['....kkkk....', '...kbwbBk...', '...kbbbBk...', '....kkkk....', '..kkyyyykk..', '.kyykkkkyok.', '.kyk....kok.', 'kyyk....kyok', '.kyk....kok.', '.kyykkkkook.', '..kkooookk..', '....kkkk....'],
	weapon: ['.........kkk', '........kswk', '.......kswsk', '......kswsk.', '.....kswsk..', '.k..kswsk...', 'kykkswsk....', '.kyksskk....', '..kykkyk....', '.knkykyk....', 'knNk.kk.....', '.kk.........'],
	hat: ['............', '....kkkk....', '...kyyyyk...', '..kywyyyyk..', '..kyyyyyyk..', '..krrrrrrk..', '..kRRRRRRk..', '.kkkkkkkkkk.', 'kyyyyyyyyyok', 'kyyyyyyyoook', '.kkkkkkkkkk.', '............'],
	clothing: ['..kkk..kkk..', '.kggkkkkggk.', 'kgggwwwwgggk', 'kggggwwggggk', 'kgkggggggkgk', '.k.kgggggk.k', '...kggggGk..', '...kggggGk..', '...kggggGk..', '...kgggGGk..', '...kGGGGGk..', '....kkkkk...'],
	chair: ['..kkkkk.....', '.knnnnNk....', '.knkkkNk....', '.knkrkNk....', '.knkrkNk....', '.knkkkNkkkk.', '.krrrrrrrrrk', '.kRRRRRRRRRk', '.knnnnnnnnNk', '.knkkkkkkkNk', '.knk.....kNk', '.kk.......kk'],
	tool: ['..kkkk......', '.kssssk.....', 'kswwssSk....', 'kskkknSk....', 'kk..knNkk...', '.....knNk...', '......knNk..', '.......knNk.', '........knNk', '.........kNk', '..........k.', '............'],
	star: ['.....kk.....', '....kyyk....', '....kywk....', '.kkkyywykkk.', 'kyyyyyyyyyyk', '.kyyyyyyyok.', '..kyyyyyok..', '..kyyyyyok..', '.kyyyookyok.', '.kyokkkkook.', '..kk....kk..', '............'],
	coin: ['............', '...kkkkkk...', '..kyyyyyok..', '.kywwyyyyok.', 'kywyykkyyyok', 'kyyykyyyyyok', 'kyyykykkyyok', 'kyyykyykyyok', '.kyyykkyyok.', '..kyyyyook..', '...kkkkkk...', '............'],
	flag: ['.kk.........', 'kNkkkk......', 'kNkrrrkkk...', 'kNkrwrrrrkk.', 'kNkrrrrrrrrk', 'kNkrrrrrrkk.', 'kNkrrrkkk...', 'kNkkkk......', 'kNk.........', 'kNk.........', 'kNk.........', '.kk.........'],
	check: ['............', '..........w.', '.........www', '........www.', '.......www..', '.w....www...', 'www..www....', '.wwwwww.....', '..wwww......', '...ww.......', '............', '............'],
} satisfies Record<string, string[]>;

export type IconName = keyof typeof ICONS;

const ICON_BY_KIND: Record<string, IconName> = {
	'Animal product': 'egg', 'Artisan good': 'jar', Artifact: 'bone', Bait: 'fish', Book: 'book', Clothing: 'clothing', Crafted: 'crafted', Crop: 'crop', Dish: 'dish',
	Fertilizer: 'seed', Fish: 'fish', Flower: 'flower', Footwear: 'clothing', Forage: 'leaf', Fossil: 'bone', Fruit: 'fruit', Furniture: 'chair', Hat: 'hat', Item: 'star',
	Mineral: 'gem', 'Monster loot': 'bone', Mushroom: 'mushroom', Resource: 'resource', Ring: 'ring', Seed: 'seed', 'Special item': 'star', Tackle: 'fish', Tool: 'tool',
	Trash: 'resource', Trinket: 'star', Vegetable: 'crop', Weapon: 'weapon',
};

export function kindIcon(kind: string): IconName {
	return ICON_BY_KIND[kind] ?? 'star';
}

export type Shape = { color: string; path: string };
const shapes = new Map<IconName, Shape[]>();

/** One path for each color, so an icon is only a few elements. */
export function iconShapes(name: IconName): Shape[] {
	const known = shapes.get(name);
	if (known) return known;
	const paths = new Map<string, string>();
	ICONS[name].forEach((row, y) =>
		[...row].forEach((letter, x) => {
			if (letter !== '.') paths.set(letter, `${paths.get(letter) ?? ''}M${x} ${y}h1v1h-1z`);
		}),
	);
	const made = [...paths].map(([letter, path]) => ({ color: COLORS[letter], path }));
	shapes.set(name, made);
	return made;
}
