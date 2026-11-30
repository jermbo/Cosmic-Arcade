/** The chalkboard writes itself. Nobody knows who holds the chalk. */
import type { ChalkEntry } from '../core/chalk.ts';
import { isScrambled, scramble } from '../core/chalk.ts';
import { CODE_WAIT } from '../data/chalk.ts';
import { shortDate, useApp } from './app-context.ts';
import { Page } from './bits.tsx';

const HEADING = { special: "Today's special", name: 'For the crew', warning: 'Warning', code: '???' };

export function Board({ entries, sessions }: { entries: ChalkEntry[]; sessions: number }) {
	return (
		<ol className="board">
			{entries.map((entry) => {
				const hidden = isScrambled(entry, sessions);
				const wait = entry.n + CODE_WAIT - sessions;
				return (
					<li key={entry.n} className={`chalk ${entry.kind}`}>
						<h3>
							{HEADING[entry.kind]} <small>{shortDate(entry.date)}</small>
						</h3>
						<p lang={hidden ? 'zxx' : undefined}>{hidden ? scramble(entry.text) : entry.text}</p>
						{hidden && (
							<small>
								The letters will not hold still. Come back after {wait} more {wait === 1 ? 'session' : 'sessions'}.
							</small>
						)}
					</li>
				);
			})}
		</ol>
	);
}

export function Chalkboard() {
	const { data } = useApp();
	return (
		<Page title="Chalkboard" wide>
			{data.chalk.length ? (
				<Board entries={[...data.chalk].reverse()} sessions={data.history.length} />
			) : (
				<div className="board">
					<p className="chalk">The chalk is blank. Finish a session.</p>
				</div>
			)}
		</Page>
	);
}
