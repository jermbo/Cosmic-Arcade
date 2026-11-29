/** The shop: themes and paint sets. Every item shows a live preview. */
import { useState } from 'react';
import { audio } from '../app/audio.ts';
import type { Item, Kind, Looks } from '../app/shop.ts';
import { CATALOG, LOOK_KEY, paintOf } from '../app/shop.ts';
import { Boat } from './Boat.tsx';
import { CoinChip, CoinIcon, Icon } from './bits.tsx';

const TABS: { kind: Kind; name: string }[] = [
	{ kind: 'theme', name: 'Themes' },
	{ kind: 'paint', name: 'Paint' },
];

interface ShopProps {
	coins: number;
	owned: string[];
	looks: Looks;
	onBuy: (item: Item) => boolean;
	onUse: (item: Item) => void;
	onBack: () => void;
}

export function Shop({ coins, owned, looks, onBuy, onUse, onBack }: ShopProps) {
	const [tab, setTab] = useState<Kind>('theme');
	const [short, setShort] = useState<string | null>(null);
	const items = CATALOG.filter((i) => i.kind === tab);

	const preview = (item: Item) => {
		const paint = paintOf(item.kind === 'paint' ? item.id : looks.paint);
		return (
			<div className="pv" data-theme={item.kind === 'theme' ? item.id : undefined}>
				<div className="pv-sea">
					<span className="pv-boat b1">
						<Boat id="tug" dir="h" paint={paint} />
					</span>
					<span className="pv-boat b2">
						<Boat id="dinghy" dir="h" paint={paint} />
					</span>
					<span className="pv-boat b3">
						<Boat id="sailboat" dir="h" paint={paint} />
					</span>
				</div>
			</div>
		);
	};

	return (
		<main className="menu page shop">
			<header className="bar">
				<button type="button" className="icon-btn" onClick={onBack} aria-label="Back">
					<Icon name="back" />
				</button>
				<div className="bar-title">
					<b>Shop</b>
				</div>
				<CoinChip coins={coins} />
			</header>
			<div className="tabs" role="tablist">
				{TABS.map((t) => (
					<button
						key={t.kind}
						type="button"
						role="tab"
						aria-selected={tab === t.kind}
						className={tab === t.kind ? 'on' : ''}
						onClick={() => {
							setTab(t.kind);
							audio.play('ui');
						}}
					>
						{t.name}
					</button>
				))}
			</div>
			<ul className="shop-grid">
				{items.map((item) => {
					const has = owned.includes(item.id);
					const using = looks[LOOK_KEY[item.kind]] === item.id;
					return (
						<li key={item.id} className={`shop-item${using ? ' using' : ''}`}>
							{preview(item)}
							<div className="shop-text">
								<b>
									{item.name}
									{item.tone && <span className="tone">{item.tone}</span>}
								</b>
								<span>{item.blurb}</span>
							</div>
							<div className="shop-actions">
								{using ? (
									<span className="in-use">
										<Icon name="check" size={16} /> In use
									</span>
								) : has ? (
									<button type="button" className="btn small" onClick={() => onUse(item)}>
										Use
									</button>
								) : (
									<button
										type="button"
										className={`btn small primary${short === item.id ? ' shake' : ''}`}
										onClick={() => {
											if (!onBuy(item)) {
												setShort(item.id);
												window.setTimeout(() => setShort(null), 500);
											}
										}}
										aria-label={`Buy ${item.name} for ${item.price} coins`}
									>
										<CoinIcon size={16} /> {item.price}
									</button>
								)}
							</div>
						</li>
					);
				})}
			</ul>
			<p className="muted center">Sink boats and win to earn Coins. Hard pays the most.</p>
		</main>
	);
}
