/**
 * The pocket guide: eight small pages on one sheet. Printed, folded and cut once, it becomes a
 * tiny book. The grid lies on its side on the paper, and the top row prints upside down, so
 * that every page reads the right way up after folding.
 */
import type { ReactNode } from 'react';
import { SuitMark } from '../ui/art.tsx';
import { Icon, Scene } from './parts.tsx';
import type { Suit } from '../core/deck.ts';
import { TABLES } from '../core/tables.ts';

const Suits = ({ rows }: { rows: [Suit, string][] }) => (
	<ul className="mini-suits">
		{rows.map(([suit, text]) => (
			<li key={suit}>
				<SuitMark suit={suit} />
				{text}
			</li>
		))}
	</ul>
);

function Mini({ at, title, icon, children }: { at: number; title?: string; icon?: Parameters<typeof Icon>[0]['name']; children: ReactNode }) {
	return (
		<div className={`mini mini-${at}`}>
			{title && (
				<h3>
					{icon && <Icon name={icon} />}
					{title}
				</h3>
			)}
			{children}
		</div>
	);
}

export function Pocket() {
	return (
		<section className="sheet pocket" aria-label="Pocket guide">
			<div className="spread">
				<Mini at={1}>
					<h2>
						Today's <span>Specials</span>
					</h2>
					<Scene rank={2} />
					<p className="center">Pocket guide</p>
				</Mini>
				<Mini at={2} title="You need" icon="deck">
					<p>A deck of cards. A sketchbook. Pencils and markers. An index card.</p>
					<p>
						<b>Red or black</b> picks a column. <b>Rank</b> picks the row. <b>Suit</b> says how.
					</p>
					<p>Deck empty? Shuffle and keep going.</p>
					<p>Playing alone? Decide everything yourself.</p>
				</Mini>
				<Mini at={3} title="1. Job" icon="job">
					<p>Four flips: who is hiring, the occasion, the place and the time.</p>
					<p>Time is your exploring flips:</p>
					<ul className="mini-clock">
						{TABLES.urgency.rows.map(([range, flips]) => (
							<li key={range}>
								<span>{range}</span>
								<b>{flips}</b>
							</li>
						))}
					</ul>
				</Mini>
				<Mini at={4} title="2. Explore" icon="explore">
					<p>One flip, one situation.</p>
					<Suits
						rows={[
							['H', 'alive, friendly'],
							['D', 'alive, guarded'],
							['S', 'built, thriving'],
							['C', 'built, ruined'],
						]}
					/>
					<p>Decide what happens. Answer the card’s question. Got an ingredient? Write its name.</p>
				</Mini>
				<Mini at={5} title="3. Cook" icon="cook">
					<p>One card per ingredient, one cook at a time. No ingredients? One card.</p>
					<p>
						<b>30 seconds.</b> Draw. Pass.
					</p>
					<Suits
						rows={[
							['H', 'a lot'],
							['D', 'a trace'],
							['S', 'front and center'],
							['C', 'barely there'],
						]}
					/>
					<p>Red is food. Black is the finish.</p>
				</Mini>
				<Mini at={6} title="4. Present" icon="present">
					<p>Hold up the dish. Pitch it in character. Justify every strange thing.</p>
					<p>Flip once for the client’s reaction and tell what happens.</p>
					<p>
						<b>It is a punchline, not a score.</b>
					</p>
					<p>Loved it? Put it on the Menu.</p>
				</Mini>
				<Mini at={7} title="Uh oh" icon="bubble">
					<p>Something went sideways? Flip one card.</p>
					<p>
						<b>Red:</b> a person problem.
						<br />
						<b>Black:</b> a thing problem.
					</p>
					<p>For example, a red 3: someone disagrees. Loudly.</p>
					<p>A black 2: something spilled.</p>
				</Mini>
				<Mini at={8}>
					<div className="slate">
						<p>Print another.</p>
						<p>Somebody at your table wants one.</p>
					</div>
					<p className="center">Today's Specials</p>
				</Mini>
				<div className="cut-line" aria-hidden="true">
					<span>cut</span>
				</div>
			</div>
		</section>
	);
}
