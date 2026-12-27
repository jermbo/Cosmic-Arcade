// The look of an item that has no line of its own in item-looks.ts: its name says what it is and often its color.
import type { Item } from '../core/types.ts';
import type { Paint } from './colors.ts';
import type { ShapeName } from './shapes/index.ts';

export type Look = [shape: ShapeName, main: Paint, second: Paint, third: Paint];
/** A rule fits when the pattern is in the name. Its colors are used when the name has no color in it. */
type Rule = [pattern: RegExp, ...look: Look];

/** Colors that a name can say. The first two that fit are used. */
const NAME_COLORS: [RegExp, Paint, Paint][] = [
	[/\biridium\b/i, 'iridium', 'lilac'], [/\bgold(en)?\b/i, 'gold', 'yellow'], [/\bcopper\b/i, 'copper', 'amber'], [/\b(steel|iron|metal|aluminum)\b/i, 'steel', 'silver'],
	[/\bradioactive\b/i, 'lime', 'cyan'], [/\bprismatic\b/i, 'cyan', 'pink'], [/\bwizard|\bmystic|\bmagic|\barcane/i, 'indigo', 'violet'],
	[/\bred\b|\bruby\b|\bstrawberry\b/i, 'red', 'coral'], [/\bhot pink\b/i, 'magenta', 'pink'], [/\bpink\b/i, 'pink', 'white'], [/\borange\b|\bginger\b|\bpumpkin\b/i, 'orange', 'amber'], [/\byellow\b|\btopaz\b|\bbanana\b/i, 'yellow', 'lemon'],
	[/\blime\b/i, 'lime', 'lemon'], [/\bgreen\b|\bemerald\b|\bcamo\b/i, 'green', 'lime'], [/\bmint\b/i, 'mint', 'white'], [/\baquamarine\b|\baquatic\b/i, 'cyan', 'white'], [/\blight blue\b/i, 'sky', 'white'], [/\bnavy\b|\bmidnight\b/i, 'navy', 'sky'],
	[/\bblue\b|\bdenim\b|\bocean(ic)?\b|\bsailor\b/i, 'blue', 'sky'], [/\bpurple\b|\bamethyst\b/i, 'violet', 'lilac'], [/\bmagenta\b/i, 'magenta', 'pink'], [/\bgr[ae]y\b/i, 'gray', 'silver'], [/\bwhite\b|\bbridal\b|\bsnowy?\b/i, 'white', 'silver'],
	[/\bblack\b|\bdark(ness)?\b|\bvoid\b/i, 'black', 'stone'], [/\bbrown\b|\bcaveman\b|\bleather\b/i, 'brown', 'tan'], [/\btan\b/i, 'tan', 'cream'],
	[/\bjoja\b|^J\. /i, 'joja', 'white'], [/\bjunimo\b/i, 'junimo', 'lime'],
	[/\bbirch\b/i, 'birch', 'cream'], [/\boak\b/i, 'oak', 'sand'], [/\bwalnut\b/i, 'walnut', 'tan'], [/\bmahogany\b/i, 'mahogany', 'coral'],
	[/\b(icy|winter|frozen|crystal)\b/i, 'sky', 'white'], [/\bretro\b/i, 'orange', 'teal'], [/\bdesert\b/i, 'sand', 'orange'], [/\btropical\b/i, 'teal', 'coral'], [/\bmodern\b/i, 'steel', 'white'], [/\b(stone|cobblestone|marble)\b/i, 'stone', 'silver'],
	[/\bpirate\b/i, 'black', 'red'], [/\bluxury\b|\bdeluxe\b/i, 'crimson', 'gold'], [/\bluau\b/i, 'coral', 'lime'], [/\bmonster\b|\bskull\b|\bskeleton\b/i, 'void', 'cream'],
];

const RULES: Partial<Record<string, Rule[]>> = {
	Seed: [
		[/Sapling$/, 'sapling', 'green', 'leaf', 'leaf'],
		[/./, 'packet', 'green', 'cream', 'green'],
	],
	Tool: [
		[/Pickaxe$/, 'pickaxe', 'stone', 'silver', 'gray'], [/Axe$/, 'axe', 'stone', 'silver', 'gray'], [/Hoe$/, 'hoe', 'stone', 'silver', 'gray'],
		[/Watering Can$/, 'can', 'stone', 'silver', 'gray'], [/Pan$/, 'pan', 'stone', 'black', 'gray'], [/Rod$|Pole$/, 'rod', 'oak', 'red', 'gray'], [/./, 'machine', 'wood', 'steel', 'red'],
	],
	Resource: [[/Bar$/, 'bar', 'gold', 'yellow', 'white'], [/Ore$/, 'ore', 'gold', 'yellow', 'white'], [/./, 'rock', 'stone', 'silver', 'gray']],
	Mineral: [[/./, 'rock', 'stone', 'silver', 'gray']],
	Ring: [[/./, 'ring', 'gold', 'sky', 'white']],
	Weapon: [[/Dagger|Dirk|Shank|Knife|Kris|Spire|Shiv/, 'dagger', 'steel', 'dark', 'red'], [/Cutlass|Saber|Claymore|Falchion|Pirate/, 'curvedsword', 'silver', 'crimson', 'gold'], [/Hammer|Mallet|Gavel/, 'hammer', 'stone', 'brown', 'silver'], [/Club|Mace/, 'club', 'stone', 'brown', 'gray'], [/./, 'sword', 'silver', 'navy', 'gold']],
	Book: [
		[/Horse/, 'book', 'oak', 'dark', 'brown'], [/Jack Be Nimble/, 'book', 'lime', 'yellow', 'forest'], [/Jack Be Thick/, 'book', 'orange', 'yellow', 'mahogany'], [/Stars|Mysteries/, 'book', 'indigo', 'yellow', 'navy'], [/Combat|Monster/, 'book', 'crimson', 'silver', 'dark'],
		[/Sea|Crabbing|Bobber/, 'book', 'blue', 'coral', 'navy'], [/Wind/, 'book', 'sky', 'white', 'blue'], [/Woodcutter|Woody/, 'book', 'green', 'oak', 'forest'], [/Mining|Cave|Diamond|Dwarvish/, 'book', 'stone', 'cyan', 'black'], [/Cookbook|Buffet/, 'book', 'coral', 'cream', 'crimson'],
		[/Friendship/, 'book', 'pink', 'red', 'rose'], [/Animal|Raccoon/, 'book', 'tan', 'white', 'brown'], [/./, 'book', 'violet', 'gold', 'purple'],
	],
	Footwear: [[/Sneakers|Shoes/, 'shoes', 'blue', 'white', 'white'], [/Firewalker|Dragonscale/, 'boots', 'red', 'orange', 'gold'], [/Space/, 'boots', 'white', 'indigo', 'gold'], [/Rubber/, 'boots', 'yellow', 'amber', 'gold'], [/Mermaid/, 'boots', 'teal', 'cyan', 'gold'], [/Tundra|Thermal/, 'boots', 'sky', 'white', 'gold'], [/./, 'boots', 'brown', 'tan', 'gold']],
	Crafted: [
		[/Brazier$/, 'brazier', 'wood', 'dark', 'gray'], [/Lamp-post$/, 'lamppost', 'wood', 'glow', 'gray'], [/Fence$/, 'fence', 'wood', 'dark', 'gray'], [/Sign$/, 'sign', 'wood', 'dark', 'gray'],
		[/Straw/, 'tile', 'sand', 'amber', 'gray'], [/Brick/, 'tile', 'copper', 'cream', 'gray'], [/Stepping|Gravel|Cobblestone/, 'path', 'stone', 'silver', 'gray'], [/Path$/, 'path', 'wood', 'oak', 'gray'], [/Weathered/, 'tile', 'gray', 'stone', 'gray'], [/Stone|Walkway/, 'tile', 'stone', 'silver', 'gray'], [/Floor$/, 'tile', 'wood', 'dark', 'gray'], [/./, 'machine', 'wood', 'steel', 'red'],
	],
	Clothing: [
		[/Helmet/, 'helmet', 'steel', 'red', 'gold'], [/Hard Hat/, 'cap', 'yellow', 'amber', 'gold'], [/Party Hat/, 'pointhat', 'cyan', 'pink', 'yellow'], [/Panda/, 'ears', 'black', 'white', 'gold'], [/Hat$/, 'pointhat', 'violet', 'gold', 'yellow'], [/Skeleton Mask/, 'mask', 'cream', 'black', 'gray'],
		[/Shorts/, 'shorts', 'blue', 'navy', 'gold'], [/Pants/, 'pants', 'blue', 'navy', 'gold'], [/Grass Skirt/, 'skirt', 'lime', 'green', 'gold'], [/Skirt/, 'skirt', 'rose', 'crimson', 'gold'], [/Dress|Gown|Toga/, 'dress', 'violet', 'gold', 'gold'], [/Overalls/, 'overalls', 'blue', 'navy', 'gold'], [/Apron/, 'overalls', 'brown', 'dark', 'gold'],
		[/Breastplate/, 'armor', 'steel', 'silver', 'gold'], [/Coat|Jacket|Suit|Tuxedo|Uniform|Cardigan|Hoodie|Mantle|Poncho|Gi$/, 'coat', 'navy', 'white', 'steel'], [/Vest|Suspenders/, 'vest', 'brown', 'tan', 'gold'], [/Tank|Crop|Tube|Bikini|Strapped|Leafy|Classy/, 'tank', 'coral', 'white', 'gold'],
		[/Striped|Flannel|Jersey|Polo/, 'stripes', 'crimson', 'cream', 'gold'], [/Heart/, 'badge', 'white', 'red', 'pink'], [/Star|Yoba/, 'badge', 'navy', 'yellow', 'white'], [/Slime|Globby/, 'badge', 'black', 'lime', 'green'], [/Tomato/, 'badge', 'cream', 'red', 'green'], [/Egg/, 'badge', 'sky', 'white', 'yellow'],
		[/Fish|Carp|Shrimp|Crab|Sea|Kelp/, 'badge', 'sky', 'coral', 'white'], [/Skull|Skeleton/, 'badge', 'black', 'white', 'black'], [/Sunset|Sunrise|Heat|Flames/, 'stripes', 'orange', 'crimson', 'gold'], [/Night/, 'badge', 'navy', 'lemon', 'white'], [/Spring|Happy|Holiday|Vacation/, 'badge', 'mint', 'pink', 'yellow'], [/Rainbow|Gaudy|Jester/, 'stripes', 'magenta', 'yellow', 'gold'],
		[/Dirt|Rusty|Oil|Tortilla|Toasted|Morel|Tea|Burger/, 'badge', 'tan', 'brown', 'cream'], [/Blouse|Bow|Silky|Fluffy|Sugar|Doll/, 'shirt', 'pink', 'white', 'gold'], [/./, 'shirt', 'teal', 'cream', 'gold'],
	],
	Hat: [
		[/Pan \(hat\)/, 'pan', 'stone', 'black', 'gray'], [/Bow$|Ribbon|Bone$|Tropiclip/, 'bow', 'pink', 'rose', 'gold'], [/Ears|Earmuffs/, 'ears', 'gray', 'black', 'gold'], [/Raccoon|Tiger|Frog|Dinosaur|Squid|Junimo/, 'ears', 'orange', 'black', 'gold'],
		[/Eye Patch|Goggles|Sunglasses/, 'glasses', 'black', 'cyan', 'gold'], [/Mask/, 'mask', 'tan', 'black', 'crimson'], [/\?\?\?|Qi/, 'tophat', 'indigo', 'cyan', 'gold'], [/Space Helmet/, 'bubble', 'white', 'sky', 'gold'], [/Helm/, 'helmet', 'steel', 'gold', 'gold'],
		[/Crown|Tiara/, 'crown', 'gold', 'red', 'gold'], [/Daisy/, 'flower', 'white', 'yellow', 'leaf'], [/Turban|Headscarf/, 'turban', 'crimson', 'gold', 'gold'], [/Veil/, 'veil', 'white', 'silver', 'gold'], [/Mushroom/, 'mushroom', 'red', 'cream', 'white'],
		[/Cowboy|Cowgal|Cowpoke|Gil's/, 'cowboy', 'brown', 'tan', 'gold'], [/Top Hat|Governor|Bowler|Flat Topped|Fez|Leprechaun/, 'tophat', 'black', 'crimson', 'gold'], [/Witch|Magic|Party|Cone|Jester/, 'pointhat', 'violet', 'gold', 'yellow'], [/Santa|Gnome/, 'pointhat', 'red', 'white', 'white'],
		[/Beanie|Hunter/, 'beanie', 'crimson', 'cream', 'gold'], [/Chef/, 'beanie', 'white', 'silver', 'gold'], [/Cap$|Ballcap|Trucker|Propeller/, 'cap', 'blue', 'white', 'gold'], [/Pirate|Tricorn|Swashbuckler/, 'cowboy', 'black', 'gold', 'gold'], [/Watermelon/, 'crown', 'green', 'red', 'gold'],
		[/Straw|Sombrero|Sou|Fishing|Bucket|Bonnet/, 'widehat', 'sand', 'crimson', 'gold'], [/./, 'widehat', 'oak', 'dark', 'gold'],
	],
	Furniture: [
		[/^'|^\?\?|Painting|Print$|Photo|Poster|Study$|World Map|Periodic|Calico Falls|Sun Dunes|Needlepoint|Exotic Palace|Glyph/, 'painting', 'oak', 'sky', 'green'], [/Portrait/, 'portrait', 'gold', 'mint', 'brown'],
		[/Fallen|Small Book|Book (Pile|Stack)|Bookstack/, 'bookstack', 'red', 'blue', 'green'], [/Catalogue|Book$/, 'book', 'coral', 'cream', 'brown'], [/Bookcase|Bookshelf|Elixir Shelf|Brochure/, 'bookcase', 'wood', 'red', 'blue'],
		[/Lamp End Table/, 'lamptable', 'wood', 'glow', 'gold'], [/End Table/, 'endtable', 'wood', 'tan', 'gold'], [/Dining Table|Long Elixir Table|Coffee Table|Tea[- ]Table|Desk/, 'longtable', 'wood', 'cream', 'gold'], [/Table$/, 'table', 'wood', 'sand', 'gold'], [/Table Plant/, 'plant', 'green', 'copper', 'gold'],
		[/Double Bed/, 'doublebed', 'wood', 'crimson', 'cream'], [/Bed$/, 'bed', 'wood', 'blue', 'cream'], [/Armchair|Plush Seat|Throne|King Chair/, 'armchair', 'crimson', 'coral', 'gold'], [/Chair/, 'chair', 'wood', 'crimson', 'gold'], [/Stool|Stump Seat/, 'stool', 'wood', 'crimson', 'gold'], [/Couch/, 'couch', 'brown', 'tan', 'gold'], [/Bench/, 'bench', 'wood', 'tan', 'gold'],
		[/Cushion/, 'cushion', 'crimson', 'gold', 'gold'], [/Circular|Blossom|Moon Rug|Fruit Salad/, 'roundrug', 'crimson', 'cream', 'gold'], [/Rug$|Mat$|Stone Flooring|Runner/, 'rug', 'crimson', 'cream', 'gold'],
		[/Fireplace/, 'fireplace', 'stone', 'wood', 'gold'], [/TV$|Television/, 'tv', 'brown', 'teal', 'gold'], [/Fish Tank|Jungle Tank|Sanctuary|Hutch/, 'fishtank', 'wood', 'sky', 'orange'], [/Dresser/, 'dresser', 'wood', 'tan', 'gold'], [/Cabinet/, 'cabinet', 'wood', 'sky', 'gold'],
		[/Porthole/, 'roundwindow', 'gold', 'sky', 'gold'], [/Window/, 'window', 'wood', 'sky', 'gold'], [/Clock/, 'clock', 'wood', 'white', 'gold'], [/Calendar|Bulletin/, 'calendar', 'red', 'white', 'gold'], [/Piano/, 'piano', 'mahogany', 'gold', 'gold'], [/Arcade/, 'arcade', 'violet', 'cyan', 'gold'],
		[/Door|Hatch|Mannequins|Coat Stand/, 'door', 'wood', 'tan', 'gold'], [/Ladder/, 'ladder', 'wood', 'tan', 'gold'], [/Fridge|Soda|Vault/, 'fridge', 'red', 'white', 'gold'], [/Doghouse/, 'sofa_pet', 'wood', 'red', 'gold'], [/Cat Tree/, 'cattree', 'tan', 'cream', 'gold'],
		[/Sleeping Junimo|Junimo (Plush|Bundle|Bag)|Stone Junimo|Buddies/, 'junimo', 'junimo', 'pink', 'gold'], [/Hut|Bird House/, 'hut', 'birch', 'red', 'gold'], [/Futan|Plush|Bobo|Wumbus|Squirrel|Bunny|Pal$/, 'toy', 'brown', 'cream', 'gold'],
		[/Statue|Gourmand|Lewis|Krobus|Sculpture|Owl|Frog|Parrot|Grave|Slab|Cairn|Totem|Vessel|Singing|Neolithic|Trophy|Crest|Year/, 'statue', 'stone', 'gray', 'gold'], [/Suit Of Armor/, 'armor', 'steel', 'silver', 'gold'],
		[/Banner|Pirate Flag/, 'banner', 'crimson', 'gold', 'gold'], [/Flags|Ceiling|Danglers|Decor$/, 'bunting', 'red', 'yellow', 'blue'], [/String/, 'string_light', 'yellow', 'red', 'gold'],
		[/Cactus/, 'potcactus', 'green', 'copper', 'gold'], [/Palm/, 'palm', 'green', 'copper', 'gold'], [/Tree of the Winter Star|Pine|Topiary|S\. Pine/, 'pine', 'forest', 'brown', 'gold'], [/Tree|Bonsai/, 'tree', 'green', 'brown', 'gold'], [/Sunflowers/, 'sunflower', 'amber', 'brown', 'olive'], [/Flower|Lily/, 'flower', 'pink', 'yellow', 'leaf'], [/Hanging Basket|Wall Basket/, 'basket', 'green', 'oak', 'gold'],
		[/Mushroom/, 'mushroom', 'red', 'cream', 'white'], [/Wall Pumpkin/, 'pumpkin', 'orange', 'leaf', 'copper'], [/Cane|Plant|Sapling|Leaves|Junimo (Pot|Tree)/, 'plant', 'green', 'copper', 'gold'],
		[/Crystal Ball/, 'orb', 'violet', 'white', 'gold'], [/Geode|Small Crystal/, 'crystals', 'violet', 'lilac', 'gold'], [/Sconce|Torch/, 'torch', 'wood', 'red', 'gold'], [/Lamp|Light$|Lantern|Candle/, 'lamp', 'wood', 'glow', 'gold'], [/Light Switch|Outlet/, 'endtable', 'white', 'cream', 'gold'],
		[/Sword/, 'sword', 'steel', 'brown', 'gold'], [/Axe/, 'axe', 'steel', 'silver', 'gold'], [/Shield|Plaque/, 'shield', 'blue', 'gold', 'gold'], [/Pitchfork|Shovel/, 'hoe', 'steel', 'silver', 'gold'], [/Broom/, 'broom', 'sand', 'crimson', 'gold'], [/Trout|Hanging Fish/, 'fish', 'sky', 'white', 'rose'],
		[/Barrel/, 'barrel', 'wood', 'iron', 'gold'], [/Cola Cans|Aluminum Can/, 'tin', 'blue', 'red', 'gold'], [/Crate|Boxes|Shipping Bin/, 'bin', 'wood', 'oak', 'gold'], [/Trash|Bag|Wrapper/, 'trash', 'gray', 'stone', 'gold'], [/Bottle|Elixir|Beverage/, 'potion', 'red', 'sky', 'gold'], [/Vase|Bowl/, 'vase', 'blue', 'white', 'gold'], [/Tea Set/, 'cup', 'copper', 'white', 'gold'],
		[/Decal/, 'decal', 'sky', 'white', 'yellow'], [/Panel|Divider|Pillar|Column|Pipe|Wall/, 'panel', 'wood', 'dark', 'gold'], [/Log/, 'log', 'brown', 'birch', 'gold'], [/Tire|Rings/, 'tire', 'black', 'silver', 'gold'], [/Cart|Register/, 'cart', 'silver', 'black', 'gold'], [/Ship$/, 'ship', 'brown', 'white', 'gold'], [/Planes/, 'plane', 'red', 'cream', 'gold'], [/Globe/, 'globe', 'blue', 'green', 'gold'],
		[/Lifesaver/, 'lifesaver', 'red', 'white', 'gold'], [/Flamingo/, 'flamingo', 'pink', 'rose', 'gold'], [/Boombox|Radio/, 'boombox', 'stone', 'black', 'gold'], [/Skateboard/, 'skateboard', 'violet', 'lime', 'gold'], [/Cauldron/, 'cauldron', 'black', 'lime', 'gold'], [/Anchor/, 'anchor', 'stone', 'copper', 'gold'], [/Shirt/, 'shirt', 'sky', 'cream', 'gold'], [/Shorts/, 'shorts', 'blue', 'navy', 'gold'], [/Clothesline|Set$/, 'bunting', 'white', 'sky', 'pink'], [/Hay/, 'wheat', 'gold', 'sand', 'gold'], [/Skull/, 'skull', 'cream', 'dark', 'gold'], [/Sloth/, 'ribs', 'cream', 'dark', 'gold'], [/Star$/, 'star', 'yellow', 'amber', 'gold'], [/Ornament/, 'orb', 'red', 'gold', 'gold'], [/sign|Sign/, 'sign', 'wood', 'cream', 'gold'],
	],
};

/** On these the color is the cloth, so a red chair is a wooden chair with a red seat. */
const COLOR_ON_CLOTH: ShapeName[] = ['chair', 'stool', 'bed', 'doublebed'];
const WOODS: Paint[] = ['birch', 'oak', 'walnut', 'mahogany', 'steel', 'joja', 'gold', 'iridium', 'stone', 'teal'];

export function ruleFor(item: Item): Look | null {
	const rule = RULES[item.kind]?.find(([pattern]) => pattern.test(item.name));
	if (!rule) return null;
	const [, shape, main, second, third] = rule;
	const named = NAME_COLORS.find(([pattern]) => pattern.test(item.name));
	if (!named) return [shape, main, second, third];
	const [, color, light] = named;
	if (COLOR_ON_CLOTH.includes(shape)) return WOODS.includes(color) ? [shape, color, light, third] : [shape, main, color, light];
	return [shape, color, second === color ? light : second, third];
}
