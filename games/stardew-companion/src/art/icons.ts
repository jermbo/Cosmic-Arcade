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
	lantern: ['....kkkk....', '...k....k...', '...k....k...', '..kkkkkkkk..', '..kNNNNNNk..', '..kkkkkkkk..', '..kssssssk..', '..ksswwssk..', '..ksswsssk..', '..kssssssk..', '..kkkkkkkk..', '..kNNNNNNk..'],
	'lantern-lit': ['....kkkk....', '...k....k...', '...k....k...', '..kkkkkkkk..', '..kNNNNNNk..', '..kkkkkkkk..', '..kyyyyyyk..', '..kywwwwyk..', '..kyowwoyk..', '..kyyooyyk..', '..kkkkkkkk..', '..kNNNNNNk..'],
	hammer: ['............', '.kkkkkkkkk..', 'kswsssssSkk.', 'ksssssssSSSk', 'kSSSSSSSSkk.', '.kkkknnkkk..', '....knNk....', '....knNk....', '....knNk....', '....knNk....', '....knNk....', '.....kk.....'],
	hen: ['..rr........', '.krrkk......', '.kwwwwk...kk', 'kwwkwwk..kwk', 'oowwwwwkkwwk', '.krwwwwwwwwk', '..kwwwwwwwwk', '..kwwtttwwk.', '...kwwwwwk..', '....kkkkk...', '....o..o....', '...oo.oo....'],
	spring: ['....kkk.....', '...kiiik....', '.kkkiiikkk..', 'kiiikikiiik.', 'kiiikykiiik.', 'kiiikikiiik.', '.kkkiiikkk..', '...kiiik....', '....kkk..kk.', '.....Gk.kgGk', '.....GkkgGk.', '......GGkk..'],
	summer: ['.....oo.....', '.o...oo...o.', '..o.kkkk.o..', '...kyyyyk...', '..kywyyyyk..', 'ookyyyyyykoo', 'ookyyyyyykoo', '..kyyyyyok..', '...kyyook...', '..o.kkkk.o..', '.o...oo...o.', '.....oo.....'],
	fall: ['.....kk.....', '....kook....', '.kk.kook.kk.', '.kokkrokkok.', '..kooroook..', 'kkooorroookk', '.koorrrrook.', '..koorrook..', '...korrok...', '....krrk....', '.....nn.....', '.....n......'],
	winter: ['.....bb.....', '..b..bb..b..', '...b.bb.b...', '....bwwb....', 'b..bwbbwb..b', 'bbbbbwwbbbbb', 'bbbbbwwbbbbb', 'b..bwbbwb..b', '....bwwb....', '...b.bb.b...', '..b..bb..b..', '.....bb.....'],
	star: ['.....kk.....', '....kyyk....', '....kywk....', '.kkkyywykkk.', 'kyyyyyyyyyyk', '.kyyyyyyyok.', '..kyyyyyok..', '..kyyyyyok..', '.kyyyookyok.', '.kyokkkkook.', '..kk....kk..', '............'],
	coin: ['............', '...kkkkkk...', '..kyyyyyok..', '.kywwyyyyok.', 'kywyykkyyyok', 'kyyykyyyyyok', 'kyyykykkyyok', 'kyyykyykyyok', '.kyyykkyyok.', '..kyyyyook..', '...kkkkkk...', '............'],
	flag: ['.kk.........', 'kNkkkk......', 'kNkrrrkkk...', 'kNkrwrrrrkk.', 'kNkrrrrrrrrk', 'kNkrrrrrrkk.', 'kNkrrrkkk...', 'kNkkkk......', 'kNk.........', 'kNk.........', 'kNk.........', '.kk.........'],
	check: ['............', '..........w.', '.........www', '........www.', '.......www..', '.w....www...', 'www..www....', '.wwwwww.....', '..wwww......', '...ww.......', '............', '............'],
	fish: ['............', '............', '...kkkkk..kk', '..kbbbbbkkbk', '.kbbbbbbbbbk', 'kbkbbbBbbbBk', 'kbbbbbBbbbBk', '.kwwwwwwBBBk', '..kwwwwkkkBk', '...kkkkk..kk', '............', '............'],
	sprout: ['............', '.kkk....kkk.', 'kgggk..kgggk', 'kgggGkkGgggk', '.kgGGkkGGgk.', '..kkkGGkkk..', '....kGGk....', '....kGGk....', '.kkkkGGkkkk.', 'knnnnnnnnnnk', 'kNnNnnNnnNNk', '.kkkkkkkkkk.'],
	berries: ['......kk....', '.....kGgk...', '..kkkGgkkk..', '.kggggGgggk.', '..kkkkGkkkk.', '.kppkkkkppk.', 'kpwppkkpwppk', 'kpppPkkpppPk', 'kppPPkkppPPk', '.kPPk..kPPk.', '..kk....kk..', '............'],
	hourglass: ['.kkkkkkkkkk.', '.kNnnnnnnNk.', '..kwwwwwwk..', '..kwyyyywk..', '...kyyyyk...', '....kyyk....', '....kwyk....', '...kwwywk...', '..kwwyywwk..', '..kwyyyywk..', '.kNnnnnnnNk.', '.kkkkkkkkkk.'],
	gift: ['..kk....kk..', '.krrk..krrk.', '.krkrkkrkrk.', '..kkrrrrkk..', 'kkkkkrrkkkkk', 'kiiikrrkiiik', 'kkkkkrrkkkkk', '.kiikrrkiik.', '.kiikrrkiik.', '.kiikrrkiik.', '.kiikrrkiik.', '.kkkkkkkkkk.'],
	rain: ['....kkkk....', '..kksssskk..', '.kssssssssk.', 'ksswsssssssk', 'kssssssssSSk', '.kSSSSSSSSk.', '..kkkkkkkk..', '............', '..b...b...b.', '.b...b...b..', '.....b......', '.b.......b..'],
} satisfies Record<string, string[]>;

export type IconName = keyof typeof ICONS;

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
