/** Title, new game, how to play, and settings. */
import type { ReactNode } from 'react';
import { useState } from 'react';
import { audio } from '../app/audio.ts';
import type { SaveData, Settings } from '../app/save.ts';
import { LEVEL_NAME } from '../app/save.ts';
import type { Paint } from '../app/shop.ts';
import { EARN } from '../app/shop.ts';
import type { Level } from '../core/game.ts';
import { LEVELS } from '../core/game.ts';
import { Boat } from './Boat.tsx';
import { CoinChip, Icon, RivalFace } from './bits.tsx';

export const LEVEL_BLURB: Record<Level, string> = {
	easy: 'Takes sleepy guesses. A gentle first game.',
	medium: 'Hunts around every hit.',
	hard: 'Reads every ripple and plays the odds.',
};

/** The logo: the two b's sit on the water, and the o is a striped life ring that bobs. */
function Logo() {
	return (
		<h1 className="logo" aria-label="Bobble">
			<span aria-hidden="true">
				B<span className="logo-ring" />bble
			</span>
		</h1>
	);
}

/** The hero: a strip of harbor where the Tug bobs along. Tap it for a splash. */
function Hero({ paint, calm }: { paint: Paint; calm: boolean }) {
	const [splash, setSplash] = useState(0);
	return (
		<div className="hero-sea" aria-hidden="true">
			<span className="wave w1" />
			<span className="wave w2" />
			<button
				type="button"
				tabIndex={-1}
				className="hero-boat"
				onClick={() => {
					setSplash((s) => s + 1);
					audio.play('splash');
				}}
			>
				<Boat id="tug" dir="h" paint={paint} />
			</button>
			<span className="hero-dinghy">
				<Boat id="dinghy" dir="h" paint={paint} />
			</span>
			<span className="hero-lantern">
				<span className="lantern">
					<span className="glow" />
					<span className="flame" />
				</span>
			</span>
			{splash > 0 && !calm && <span className="hero-ring" key={splash} />}
		</div>
	);
}

interface TitleProps {
	data: SaveData;
	paint: Paint;
	calm: boolean;
	onContinue: () => void;
	onNew: () => void;
	onRules: () => void;
	onShop: () => void;
	onSettings: () => void;
	onInstall?: () => void;
}

export function Title(props: TitleProps) {
	const { data } = props;
	const g = data.game;
	return (
		<main className="menu title">
			<div className="top-row">
				<CoinChip coins={data.coins} />
				<button type="button" className="icon-btn" onClick={props.onSettings} aria-label="Settings">
					<Icon name="gear" />
				</button>
			</div>
			<div className="hero">
				<Logo />
				<p className="tagline">Hide your boats. Read the ripples.</p>
				<Hero paint={props.paint} calm={props.calm} />
			</div>

			{g && (
				<button type="button" className="big-card continue" onClick={props.onContinue}>
					<span className="big-face">
						<RivalFace level={g.level} size={54} />
					</span>
					<span className="big-text">
						<span className="eyebrow">Continue</span>
						<b>Vs {LEVEL_NAME[g.level]}</b>
						<span className="muted">
							Shot {g.shots.you} · You sank {g.seas.rival.sunk.length}, lost {g.seas.you.sunk.length}
						</span>
					</span>
					<Icon name="play" />
				</button>
			)}

			<button type="button" className={`big-card new${g ? ' quiet' : ''}`} onClick={props.onNew}>
				<span className="big-face">
					<span className="big-boat">
						<Boat id="sailboat" dir="h" paint={props.paint} />
					</span>
				</span>
				<span className="big-text">
					<b>New game</b>
					<span className="muted">Easy, Medium or Hard rival</span>
				</span>
				<Icon name="play" />
			</button>

			<nav className="menu-grid">
				<button type="button" className="tile-btn" onClick={props.onShop}>
					<Icon name="shop" />
					<b>Shop</b>
					<span>Themes and paint</span>
				</button>
				<button type="button" className="tile-btn" onClick={props.onRules}>
					<Icon name="book" />
					<b>How to play</b>
					<span>Ripples and charms</span>
				</button>
			</nav>

			<div className="foot-row">
				{props.onInstall && (
					<button type="button" className="btn ghost" onClick={props.onInstall}>
						<Icon name="download" size={18} /> Install
					</button>
				)}
				<a className="btn ghost" href="../">
					<Icon name="home" size={18} /> Arcade
				</a>
			</div>
		</main>
	);
}

function Screen({ title, onBack, children, right }: { title: string; onBack: () => void; children: ReactNode; right?: ReactNode }) {
	return (
		<main className="menu page">
			<header className="bar">
				<button type="button" className="icon-btn" onClick={onBack} aria-label="Back">
					<Icon name="back" />
				</button>
				<div className="bar-title">
					<b>{title}</b>
				</div>
				{right}
			</header>
			{children}
		</main>
	);
}

interface NewGameProps {
	data: SaveData;
	onPick: (level: Level) => void;
	onNext: () => void;
	onBack: () => void;
}

export function NewGame({ data, onPick, onNext, onBack }: NewGameProps) {
	const level = data.setup.level;
	return (
		<Screen title="New game" onBack={onBack} right={<CoinChip coins={data.coins} />}>
			{data.game && <p className="lead warn">Starting a new game ends the one in progress.</p>}
			<section className="pick">
				<h2 className="pick-title">Pick your rival</h2>
				<ul className="list" role="radiogroup" aria-label="Rival">
					{LEVELS.map((l) => {
						const st = data.stats[l];
						return (
							<li key={l}>
								<button
									type="button"
									role="radio"
									aria-checked={level === l}
									className={`row-btn opp${level === l ? ' on' : ''}`}
									onClick={() => {
										audio.play('ui');
										onPick(l);
									}}
								>
									<span className="opp-face">
										<RivalFace level={l} size={48} />
									</span>
									<span className="row-mid">
										<b>{LEVEL_NAME[l]}</b>
										<span>{LEVEL_BLURB[l]}</span>
									</span>
									<span className="row-end">
										<span>{st.wins} won</span>
										<small>{st.best !== null ? `Best ${st.best} shots` : `Win +${EARN.win[l]}`}</small>
									</span>
								</button>
							</li>
						);
					})}
				</ul>
			</section>
			<button type="button" className="btn primary wide start-btn" onClick={onNext}>
				<Icon name="play" size={18} /> Place your fleet
			</button>
		</Screen>
	);
}

export function Rules({ onBack }: { onBack: () => void }) {
	return (
		<Screen title="How to play" onBack={onBack}>
			<section className="prose">
				<h2>The game</h2>
				<ul>
					<li>You and the rival each hide five toy boats on a 10×10 harbor: a Ferry (5), a Trawler (4), a Sailboat (3), a Tug (3) and a Dinghy (2).</li>
					<li>Boats lie across or up and down. They may touch, but not overlap.</li>
					<li>Take turns. Tap a cell in their harbor to cast a lantern there. A hit lets you shoot again. A miss passes the turn.</li>
					<li>A hit lights a lantern. When every cell of a boat is hit, it sinks.</li>
					<li>Sink all five of their boats before they sink yours.</li>
				</ul>
				<h2>Ripples</h2>
				<p>A miss sends out a ripple. Its number is how many boat cells are in the 8 cells around it. A ripple of 0 means all 8 are water, and Bobble shades them for you (you can turn this off in Settings).</p>
				<h2>Charms</h2>
				<p>Each boat you sink gives you a random charm. Tap a charm, then tap their harbor.</p>
				<ul>
					<li>
						<b>Flare</b> shoots a whole 3×3 area. It always ends your turn, even if it hits.
					</li>
					<li>
						<b>Spyglass</b> sees a cell and the 4 cells beside it, and marks each one boat or water. Try it on a lone hit to see which way the boat runs. It keeps your turn, so you still shoot after it.
					</li>
					<li>
						<b>Gull</b> counts the boat cells in one row. It keeps your turn too. The row stays tinted, and the gull perched at its end counts down as you find them. A check means the row is done.
					</li>
				</ul>
				<p>The rival plays by the same rules and finds charms too.</p>
				<h2>Coins</h2>
				<p>
					Each boat you sink earns {EARN.sink} Coins, win or lose. A win earns {EARN.win.easy} on Easy, {EARN.win.medium} on Medium and {EARN.win.hard} on Hard. A win in few shots earns a little more. Spend Coins on themes and paint sets in the shop.
				</p>
				<h2>Keys</h2>
				<p>Arrows move around their harbor, and Enter shoots. F, S and G pick a charm. Esc goes back.</p>
			</section>
		</Screen>
	);
}

function Toggle({ label, on, onChange, hint }: { label: string; on: boolean; onChange: (v: boolean) => void; hint?: string }) {
	return (
		<label className="setting toggle">
			<span>
				{label}
				{hint && <small>{hint}</small>}
			</span>
			<input type="checkbox" role="switch" checked={on} onChange={(e) => onChange(e.target.checked)} />
		</label>
	);
}

interface SettingsProps {
	settings: Settings;
	onChange: (s: Settings) => void;
	onClose: () => void;
	onShop: () => void;
	onWipe: () => void;
}

export function SettingsModal({ settings: s, onChange, onClose, onShop, onWipe }: SettingsProps) {
	const [wipeAsk, setWipeAsk] = useState(false);
	const set = <K extends keyof Settings>(k: K, v: Settings[K]) => onChange({ ...s, [k]: v });
	return (
		<div className="sheet-back" data-layer onClick={onClose}>
			<div className="sheet settings" role="dialog" aria-modal="true" aria-label="Settings" onClick={(e) => e.stopPropagation()}>
				<header className="sheet-head">
					<h2>Settings</h2>
					<button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
						<Icon name="close" />
					</button>
				</header>
				<label className="setting">
					<span>Sounds</span>
					<input type="range" min={0} max={1} step={0.05} value={s.sound} onChange={(e) => set('sound', Number(e.target.value))} />
				</label>
				<label className="setting">
					<span>Music</span>
					<input type="range" min={0} max={1} step={0.05} value={s.music} onChange={(e) => set('music', Number(e.target.value))} />
				</label>
				<div className="setting">
					<span>
						Style
						<small>Soft clay or bold ink</small>
					</span>
					<span className="seg" role="group" aria-label="Style">
						{(['soft', 'bold'] as const).map((st) => (
							<button key={st} type="button" aria-pressed={s.style === st} onClick={() => set('style', st)}>
								{st === 'soft' ? 'Soft' : 'Bold'}
							</button>
						))}
					</span>
				</div>
				<Toggle label="Vibration" on={s.haptics} onChange={(v) => set('haptics', v)} />

				<h3 className="setting-group">Help</h3>
				<Toggle label="Shade clear water" hint="Shade the cells a ripple of 0 proves empty" on={s.clearWater} onChange={(v) => set('clearWater', v)} />
				<label className="setting">
					<span>Motion</span>
					<select value={s.motion} onChange={(e) => set('motion', e.target.value as Settings['motion'])}>
						<option value="auto">Follow device</option>
						<option value="full">Full</option>
						<option value="reduced">Calm</option>
					</select>
				</label>

				<div className="row wrap">
					<button type="button" className="btn" onClick={onShop}>
						<Icon name="shop" size={18} /> Shop
					</button>
				</div>
				{wipeAsk ? (
					<div className="danger">
						<p>Delete all progress, Coins and shop items? This can't be undone.</p>
						<div className="row">
							<button type="button" className="btn" onClick={() => setWipeAsk(false)}>
								Keep it
							</button>
							<button type="button" className="btn bad" onClick={onWipe}>
								Delete
							</button>
						</div>
					</div>
				) : (
					<button type="button" className="btn ghost small-text" onClick={() => setWipeAsk(true)}>
						Reset all progress
					</button>
				)}
			</div>
		</div>
	);
}
