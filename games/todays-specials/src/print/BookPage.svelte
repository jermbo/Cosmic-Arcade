<script lang="ts" module>
	import type { Block } from '../core/rulebook.ts';
	import { intro, paragraphs, section } from '../core/rulebook.ts';
	import { chapter } from '../ui/chapters.ts';

	const from = (id: string) => chapter(id).blocks;
	const under = (id: string, heading: string) => section(from(id), heading);
	/** The prose under a heading, before its first smaller heading. */
	const lead = (id: string, heading: string) => intro(under(id, heading));
	const heading = (text: string, level = 3): Block => ({ kind: 'heading', level, text });

	const STATIONS = [
		{ icon: 'job', name: 'Job', flips: '4 flips', text: 'Client, event, location and urgency. Write them on an index card.' },
		{ icon: 'explore', name: 'Explore', flips: '5 to 11 flips', text: 'Each flip is a situation. Decide what happens. Name what you can cook.' },
		{ icon: 'cook', name: 'Cook', flips: '1 per ingredient', text: 'One cook at a time. 30 seconds to draw your piece, then pass it on.' },
		{ icon: 'present', name: 'Present', flips: '1 flip', text: 'Pitch the dish in character. The card is the client’s reaction.' },
	] as const;
</script>

<script lang="ts">
	// One page of the book, by its key. The words come from rules/ and the tables from the card data.
	import { SUITS } from '../core/deck.ts';
	import { TABLES } from '../core/tables.ts';
	import Line from '../ui/Line.svelte';
	import SuitMark from '../ui/SuitMark.svelte';
	import Blank from './Blank.svelte';
	import CardTable from './CardTable.svelte';
	import Encounters from './Encounters.svelte';
	import Icon from './Icon.svelte';
	import Loose from './Loose.svelte';
	import Names from './Names.svelte';
	import type { Contents } from './pages.ts';
	import Prose from './Prose.svelte';
	import Scene from './Scene.svelte';
	import Sheet from './Sheet.svelte';

	let { id, number: n, contents }: { id: string; number: number; contents: Contents } = $props();
</script>

{#if id === 'cover'}
	<Sheet part="start" className="cover">
		<p class="stamp">A tabletop RPG</p>
		<h1>Today's <span>Specials</span></h1>
		<div class="cover-art"><Loose suit="H" rank={0} style="top: 4%; left: 0%; rotate: -16deg;" /><Loose suit="S" rank={12} style="top: 0%; right: 2%; rotate: 13deg;" /><Loose suit="D" rank={11} style="bottom: 3%; left: 3%; rotate: 10deg;" /><Loose suit="C" rank={6} style="bottom: 0%; right: 1%; rotate: -11deg;" /><Scene rank={3} /></div>
		<p class="pitch">Your diner travels between worlds. Somebody there needs a meal. Flip cards, draw dinner, sell it with a straight face.</p>
		<ul class="badges">
			<li><b>1–6</b> cooks</li>
			<li><b>No</b> game master</li>
			<li><b>45–60</b> minutes</li>
		</ul>
		<p class="small-print">You need a deck of cards, a sketchbook and something to draw with. Snacks help.</p>
	</Sheet>
{:else if id === 'inside'}
	<Sheet part="start" title="Inside this book" number={n}>
		<ol class="contents">
			{#each contents as c (c.title)}
				<li><span>{c.title}</span><i></i><b>{c.page}</b></li>
			{/each}
		</ol>
		<div class="taped-note">
			<h3>Print it twice</h3>
			<p>Keep one book flat on the table for the tables. Then print the last page, the <strong>pocket guide</strong>, once for each cook. It folds into a tiny eight-page book from a single sheet.</p>
		</div>
		<h3>How to fold the pocket guide</h3>
		<ol class="folds">
			<li>Fold the sheet in half the long way. Open it.</li>
			<li>Fold it in half the short way, then in half again. Open it flat.</li>
			<li>Fold it the short way once. Cut along the dashed line, from the fold to the middle crease.</li>
			<li>Open it, fold it the long way, push the two ends together and wrap the pages around into a book.</li>
		</ol>
	</Sheet>
{:else if id === 'map'}
	<Sheet part="start" title="A session at a glance" number={n} kicker="The whole game on one page">
		<ol class="route">
			{#each STATIONS as s, i (s.name)}
				<li>
					<span class="stop"><Icon name={s.icon} /></span>
					<div>
						<h3>{i + 1}. {s.name} <small>{s.flips}</small></h3>
						<p>{s.text}</p>
					</div>
				</li>
			{/each}
		</ol>
		<div class="deck-note">
			<Icon name="deck" />
			<div>
				<h3>The deck</h3>
				<Prose blocks={paragraphs(under('welcome', 'The Deck'))} />
			</div>
		</div>
	</Sheet>
{:else if id === 'welcome'}
	<Sheet part="world" title="Welcome to the table" number={n} kicker="What playing this game looks like">
		<Prose blocks={under('welcome', 'What Playing This Game Looks Like')} className="story drop" />
		<Scene rank={9} className="foot-art" />
	</Sheet>
{:else if id === 'diner'}
	<Sheet part="world" title="The traveling diner" number={n}>
		<Prose
			className="two"
			blocks={[...under('welcome', 'The Diner'), heading('Who Sends It'), ...under('welcome', 'Who Sends It'), heading('What You Bring'), ...under('welcome', 'What You Bring'), heading('The Sessions'), ...under('welcome', 'The Sessions')]}
		/>
		<Scene rank={1} className="foot-art" />
	</Sheet>
{:else if id === 'seeds'}
	<Sheet part="world" title="Three things arrive" number={n} kicker="The sender leaves traces">
		<Prose blocks={lead('welcome', 'Three Things Arrive')} />
		<div class="seed recipe">
			<h3>Recipe cards</h3>
			<Prose blocks={under('welcome', 'Recipe Cards')} />
		</div>
		<div class="seed order">
			<h3>Order tickets on the rail</h3>
			<Prose blocks={under('welcome', 'Order Tickets on the Rail')} />
		</div>
		<div class="seed slate">
			<h3>The chalkboard</h3>
			<Prose blocks={under('welcome', 'The Chalkboard')} />
		</div>
		<h3>Why these three?</h3>
		<Prose blocks={under('welcome', 'Why These Three?')} />
	</Sheet>
{:else if id === 'zero'}
	<Sheet part="crew" title="Session 0: your restaurant" number={n} kicker="Before the first job">
		<Prose blocks={intro(from('session-0'))} />
		<div class="pair">
			<CardTable id="restaurantName" title="Restaurant name" />
			<CardTable id="tagline" title="Tagline" />
		</div>
		<p class="hint">Flip once for the name and once for the tagline. Red or black sets the column.</p>
	</Sheet>
{:else if id === 'hang'}
	<Sheet part="crew" title="Hang the sign" number={n}>
		<Prose blocks={under('session-0', 'Draw Your Restaurant')} />
		<div class="sign-frame"><span>Draw your restaurant here</span></div>
		<h3>Create your characters</h3>
		<Prose blocks={under('session-0', 'Create Your Characters')} />
		<h3>The Menu</h3>
		<Prose blocks={under('session-0', 'The Menu')} />
	</Sheet>
{:else if id === 'crew'}
	<Sheet part="crew" title="Your crew" number={n} kicker="Three flips make a cook">
		<Prose blocks={intro(from('your-crew'))} />
		<h3>Class: the suit</h3>
		<ul class="classes">
			{#each TABLES.class.rows as [, name, line], i (i)}
				<li>
					<SuitMark suit={SUITS[i]} />
					<h4>{name}</h4>
					<p>{line}</p>
				</li>
			{/each}
		</ul>
		<Prose blocks={paragraphs(under('your-crew', 'Your Class')).slice(-1)} className="hint" />
		<Names id="cookName" title="Need a name? Flip one more" />
	</Sheet>
{:else if id === 'personality'}
	<Sheet part="crew" title="Who you are" number={n} kicker="Your personality is the rank">
		<CardTable id="personality" labels={['Rank', 'Personality', '']} className="roomy" />
		<Scene rank={4} className="foot-art" />
	</Sheet>
{:else if id === 'calling'}
	<Sheet part="crew" title="Why you cook" number={n} kicker="Your calling is the rank">
		<CardTable id="calling" labels={['Rank', 'Calling', '']} className="roomy" />
		<Scene rank={10} className="foot-art" />
	</Sheet>
{:else if id === 'job'}
	<Sheet part="job" title="The job arrives" number={n}>
		<Prose blocks={lead('the-job', 'The Job Arrives')} />
		<ol class="flips">
			{#each under('the-job', 'The Four Flips') as b, i (i)}
				{#if b.kind === 'heading'}
					<li>
						<h3>{b.text}</h3>
						<Prose blocks={under('the-job', b.text)} />
					</li>
				{/if}
			{/each}
		</ol>
		<div class="index-card">
			<h3>The job card</h3>
			<Blank label="Client" />
			<Blank label="Event" />
			<Blank label="Location" />
			<Blank label="Urgency" />
		</div>
		<Prose blocks={paragraphs(under('the-job', 'The Job Card')).slice(-1)} />
	</Sheet>
{:else if id === 'client'}
	<Sheet part="job" title="Who's hiring?" number={n} kicker="Flip 1: the client">
		<Prose blocks={lead('the-job', 'Flip 1: Client')} />
		<CardTable id="client" />
	</Sheet>
{:else if id === 'event'}
	<Sheet part="job" title="What's the occasion?" number={n} kicker="Flip 2: the event">
		<Prose blocks={lead('the-job', 'Flip 2: Event')} />
		<CardTable id="event" />
		<h3>Flip 4: how much time?</h3>
		<Prose blocks={lead('the-job', 'Flip 4: Urgency')} />
		<ul class="clocks">
			{#each TABLES.urgency.rows as [range, flips], i (i)}
				<li><span>{range}</span><b>{flips}</b><small>flips</small></li>
			{/each}
		</ul>
	</Sheet>
{:else if id === 'location'}
	<Sheet part="job" title="Where are you?" number={n} kicker="Flip 3: the location">
		<Prose blocks={lead('the-job', 'Flip 3: Location')} />
		<CardTable id="location" />
	</Sheet>
{:else if id === 'job-names'}
	<Sheet part="job" title="Give them a name" number={n} kicker="One more flip. The suit picks the column.">
		<Names id="clientName" title="Your client" />
		<Names id="placeName" title="The place" />
	</Sheet>
{:else if id === 'explore'}
	{@const guide = under('explore', 'Suit Guide').find((b) => b.kind === 'table')}
	<Sheet part="explore" title="Into the unknown" number={n}>
		<Prose blocks={under('explore', 'Into the Unknown')} />
		<h3>How it works</h3>
		<Prose blocks={under('explore', 'How It Works')} className="two" />
		{#if guide?.kind === 'table'}
			<ul class="suit-guide">
				{#each guide.rows as [suit, type, state], i (i)}
					<li><b><Line text={suit} /></b><span>{type}</span><small>{state}</small></li>
				{/each}
			</ul>
		{/if}
	</Sheet>
{:else if id === 'red-1'}
	<Sheet part="explore" title="Red cards: something alive" number={n} kicker="Hearts are friendly. Diamonds are guarded.">
		<Encounters id="exploreRed" suits={['H', 'D']} from={0} to={7} />
	</Sheet>
{:else if id === 'red-2'}
	<Sheet part="explore" title="Red cards, continued" number={n} kicker="Hearts are friendly. Diamonds are guarded.">
		<Encounters id="exploreRed" suits={['H', 'D']} from={7} to={13} />
		<Scene rank={4} className="foot-art" />
	</Sheet>
{:else if id === 'black-1'}
	<Sheet part="explore" title="Black cards: something built" number={n} kicker="Spades are thriving. Clubs are ruined.">
		<Encounters id="exploreBlack" suits={['S', 'C']} from={0} to={7} />
	</Sheet>
{:else if id === 'black-2'}
	<Sheet part="explore" title="Black cards, continued" number={n} kicker="Spades are thriving. Clubs are ruined.">
		<Encounters id="exploreBlack" suits={['S', 'C']} from={7} to={13} />
		<Scene rank={7} className="foot-art" />
	</Sheet>
{:else if id === 'ingredients'}
	<Sheet part="explore" title="Your bag" number={n} kicker="Name what you find">
		<Names id="ingredientName" title="Stuck for a name? Flip one" />
		<h3>In the bag today</h3>
		<ol class="bag-lines">
			{#each Array.from({ length: 12 }, (_, i) => i) as i (i)}
				<li></li>
			{/each}
		</ol>
	</Sheet>
{:else if id === 'cook'}
	<Sheet part="cook" title="The cook-down" number={n}>
		<Prose blocks={under('cook', 'The Cook-Down')} />
		<div class="big-thirty">
			<Icon name="cook" />
			<p><b>30</b> seconds each</p>
		</div>
		<h3>Cooking</h3>
		<Prose blocks={lead('cook', 'Cooking')} />
	</Sheet>
{:else if id === 'cook-red'}
	<Sheet part="cook" title="Red cards: something edible" number={n} kicker="Rank: what you draw. Suit: how much.">
		<Prose blocks={lead('cook', 'Red Cards: Edible Components')} />
		<CardTable id="cookRed" className="wide" />
		<Scene rank={11} className="foot-art" />
	</Sheet>
{:else if id === 'cook-black'}
	<Sheet part="cook" title="Black cards: the finish" number={n} kicker="Rank: what you draw. Suit: how boldly.">
		<Prose blocks={lead('cook', 'Black Cards: Presentational')} />
		<CardTable id="cookBlack" className="wide" />
		<Scene rank={12} className="foot-art" />
	</Sheet>
{:else if id === 'present'}
	<Sheet part="present" title="Sell it" number={n} kicker="Hold up what you made">
		<Prose blocks={under('present', 'The Moment')} />
		<h3>The pitch</h3>
		<Prose blocks={under('present', 'The Pitch')} />
		<CardTable id="reaction" title="One flip: the client reacts" />
		<Prose blocks={paragraphs(under('present', 'The Reaction')).slice(-1)} />
		<h3>After</h3>
		<Prose blocks={under('present', 'After')} />
	</Sheet>
{:else if id === 'extras'}
	<Sheet part="extras" title="Name that dish" number={n} kicker="When you want more">
		<Prose blocks={lead('extras', 'Dish Name Generator')} />
		<CardTable id="dishName" className="roomy" />
		<Scene rank={0} className="foot-art" />
	</Sheet>
{:else if id === 'sideways'}
	<Sheet part="extras" title="Something went sideways" number={n} kicker="Any time, in any phase">
		<Prose blocks={lead('extras', 'Complication Table')} />
		<CardTable id="complication" className="roomy" />
		<Scene rank={8} className="foot-art" />
	</Sheet>
{:else if id === 'worlds'}
	<Sheet part="extras" title="One game, three worlds" number={n}>
		<Prose blocks={under('extras', 'Play examples in different worlds')} className="two examples" />
	</Sheet>
{:else if id === 'job-cards'}
	<Sheet part="cut" number={n} className="cutouts">
		{#each [0, 1, 2] as i (i)}
			<div class="cut-card">
				<h3>Job card</h3>
				<Blank label="Client" />
				<Blank label="Event" />
				<Blank label="Location" />
				<Blank label="Urgency" />
				<p class="boxes"><span>Flips</span>{#each Array.from({ length: 11 }, (_, b) => b) as b (b)}<i>{b + 1}</i>{/each}</p>
			</div>
		{/each}
	</Sheet>
{:else if id === 'cook-cards'}
	<Sheet part="cut" number={n} className="cutouts">
		{#each [0, 1, 2] as i (i)}
			<div class="cut-card cook-card">
				<h3>Cook</h3>
				<div class="portrait">Draw yourself</div>
				<Blank label="Name" />
				<Blank label="Class" />
				<Blank label="Personality" />
				<Blank label="Calling" />
				<Blank label="Why I cook" />
			</div>
		{/each}
	</Sheet>
{:else if id === 'house'}
	<Sheet part="cut" number={n} className="cutouts">
		<div class="cut-card house-card">
			<h3>Our restaurant</h3>
			<Blank label="Name" />
			<Blank label="Tagline" />
			<div class="portrait">The front, with its sign</div>
		</div>
		<div class="menu-sheet">
			<h3>The Menu</h3>
			{#each Array.from({ length: 7 }, (_, i) => i) as i (i)}
				<div class="menu-line">
					<Blank label="Dish" />
					<Blank label="For" />
				</div>
			{/each}
		</div>
	</Sheet>
{:else if id === 'dish'}
	<Sheet part="cut" number={n} className="dish-page">
		<h2>Today's special</h2>
		<Blank label="Dish name" tall />
		<div class="plate-area">
			<svg viewBox="0 0 400 400" aria-hidden="true">
				<ellipse cx="200" cy="200" rx="192" ry="186" />
				<ellipse cx="200" cy="203" rx="148" ry="141" />
			</svg>
		</div>
		<div class="after-dish">
			<Blank label="For" />
			<Blank label="Ingredients" />
			<Blank label="" />
			<Blank label="The client..." />
		</div>
	</Sheet>
{/if}
