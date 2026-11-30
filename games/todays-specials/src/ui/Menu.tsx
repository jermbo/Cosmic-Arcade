/** The Menu: the restaurant's history is its dish list. */
import { useEffect, useState } from 'react';
import { deleteDrawing, getDrawing } from '../app/drawings.ts';
import { download, makePoster } from '../app/poster.ts';
import type { Dish } from '../core/book.ts';
import { cookingOf, reactionOf } from '../core/tables.ts';
import { shortDate, useApp } from './app-context.ts';
import { Confirm, Page, PlayingCard, Sheet } from './bits.tsx';
import { JobCard } from './JobCard.tsx';
import { DrawingView, useDrawing } from './Sketch.tsx';

function Thumb({ dish }: { dish: Dish }) {
	const [strokes] = useDrawing(dish.id);
	if (dish.canvas === 'paper' || (strokes && !strokes.length)) return <span className="plate" aria-hidden="true" />;
	return <span className="thumb">{strokes && <DrawingView strokes={strokes} label="" />}</span>;
}

export function Menu() {
	const { data, go } = useApp();
	return (
		<Page title="The Menu" wide>
			<p className="kicker">{data.restaurant.name || 'Your restaurant'}</p>
			{!data.menu.length && <p>The menu starts empty. Finish a session and add the dish you love.</p>}
			<div className="cards-grid">
				{data.menu.map((dish) => (
					<button type="button" key={dish.id} className="note menu-item" onClick={() => go({ name: 'dish', id: dish.id })}>
						<Thumb dish={dish} />
						<span>
							<strong>{dish.name}</strong>
							<em>{reactionOf(dish.reaction)}</em>
							<small>{shortDate(dish.date)}</small>
						</span>
					</button>
				))}
			</div>
		</Page>
	);
}

export function DishPage({ id }: { id: string }) {
	const { data, update, go } = useApp();
	const [removing, setRemoving] = useState(false);
	const dish = data.menu.find((d) => d.id === id);
	const [strokes] = useDrawing(id);
	if (!dish) return <Page title="The Menu">That dish is not on the Menu.</Page>;
	return (
		<Page title={dish.name} wide>
			<p className="kicker">
				{shortDate(dish.date)} · {dish.players.join(', ')}
			</p>
			<div className="split">
			<div className="stack">
			{dish.canvas === 'screen' ? <div className="dish-art">{strokes && <DrawingView strokes={strokes} />}</div> : <p className="paper-note">Drawn on paper.</p>}
			<PosterButton dish={dish} />
			</div>
			<div className="stack">
			<h2>The client's reaction</h2>
			<p className="big-text">{reactionOf(dish.reaction)}</p>
			{dish.reactionNote && <p className="twist">{dish.reactionNote}</p>}
			<h2>The job</h2>
			<JobCard job={dish.job} />
			<h2>What went in</h2>
			<ul className="cooked">
				{dish.cards.map((card, i) => {
					const c = cookingOf(card);
					return (
						<li key={i}>
							<PlayingCard card={card} small />
							<span>
								{dish.ingredients[i] && <strong className="ingredient">{dish.ingredients[i]}</strong>} <strong>{c.prompt}</strong> {c.how}
							</span>
						</li>
					);
				})}
			</ul>
			<button type="button" className="btn danger" onClick={() => setRemoving(true)}>
				Take it off the Menu
			</button>
			</div>
			</div>
			{removing && (
				<Confirm
					title="Take it off?"
					text={`${dish.name} and its drawing will be gone for good.`}
					yes="Take it off"
					onClose={() => setRemoving(false)}
					onYes={() => {
						go({ name: 'menu' });
						void deleteDrawing(dish.id);
						update((d) => ({ ...d, menu: d.menu.filter((x) => x.id !== dish.id) }));
					}}
				/>
			)}
		</Page>
	);
}

const fileName = (dish: Dish) => `${dish.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'dish'}.png`;

export function PosterButton({ dish }: { dish: Dish }) {
	const [open, setOpen] = useState(false);
	return (
		<>
			<button type="button" className="btn" onClick={() => setOpen(true)}>
				Make a poster
			</button>
			{open && <PosterSheet dish={dish} onClose={() => setOpen(false)} />}
		</>
	);
}

function PosterSheet({ dish, onClose }: { dish: Dish; onClose: () => void }) {
	const [poster, setPoster] = useState<{ blob: Blob; url: string } | null>(null);
	const [failed, setFailed] = useState(false);
	useEffect(() => {
		let url = '';
		let gone = false;
		void getDrawing(dish.id)
			.then((strokes) => makePoster(dish, strokes))
			.then((blob) => {
				if (gone) return;
				url = URL.createObjectURL(blob);
				setPoster({ blob, url });
			})
			.catch(() => !gone && setFailed(true));
		return () => {
			gone = true;
			if (url) URL.revokeObjectURL(url);
		};
	}, [dish]);

	const file = poster && new File([poster.blob], fileName(dish), { type: 'image/png' });
	const canShare = !!file && !!navigator.canShare?.({ files: [file] });

	return (
		<Sheet title="Dish poster" onClose={onClose}>
			{poster ? <img className="poster" src={poster.url} alt={`Poster of ${dish.name}`} /> : <p>{failed ? 'The poster could not be made on this device.' : 'Drawing the poster…'}</p>}
			{poster && file && (
				<div className="row">
					{canShare && (
						<button type="button" className="btn primary" onClick={() => void navigator.share({ files: [file], title: dish.name }).catch(() => {})}>
							Share
						</button>
					)}
					<button type="button" className={canShare ? 'btn' : 'btn primary'} onClick={() => download(poster.blob, file.name)}>
						Save image
					</button>
				</div>
			)}
		</Sheet>
	);
}
