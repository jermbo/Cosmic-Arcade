/**
 * Road trip routes. A trip follows one route: a list of places, each some stops
 * after the last. Reaching a place gives its postcard. Reaching the last place
 * ends the trip, and the next trip takes the next route.
 *
 * Add a route: add it to ROUTES. Add a scene: add it to Scene, SCENE_GROUND
 * here and the scenes in src/ui/Postcard.svelte. All of this is data: tune here.
 */

export type Scene = 'meadow' | 'forest' | 'coast' | 'hills' | 'desert' | 'mountains' | 'lake' | 'snow' | 'town';

export interface Place {
	id: string;
	name: string;
	scene: Scene;
	/** Stops from the last place (or the start) to here. */
	stops: number;
	/** Board size on the way here: at the first stop of the leg, and at the last. */
	sizes: [number, number];
	/** How the postcard differs from others of its scene: the time of day, a mirror, an accent color. */
	sky?: SkyTime;
	flip?: boolean;
	accent?: string;
}

export type SkyTime = 'dawn' | 'dusk' | 'night';

export interface Route {
	id: string;
	name: string;
	places: Place[];
}

export const ROUTES: Route[] = [
	{
		id: 'coast',
		name: 'The Coast Road',
		places: [
			{ id: 'clover', name: 'Clover Green', scene: 'meadow', stops: 25, sizes: [5, 6] },
			{ id: 'pinewood', name: 'Pinewood', scene: 'forest', stops: 25, sizes: [5, 6] },
			{ id: 'saltwater', name: 'Saltwater Bay', scene: 'coast', stops: 25, sizes: [5, 7] },
			{ id: 'downs', name: 'Rolling Downs', scene: 'hills', stops: 25, sizes: [6, 7] },
			{ id: 'mesa', name: 'Sunset Mesa', scene: 'desert', stops: 25, sizes: [6, 7] },
			{ id: 'lantern', name: 'Lantern Town', scene: 'town', stops: 25, sizes: [6, 8] },
		],
	},
	{
		id: 'mountain',
		name: 'The Mountain Way',
		places: [
			{ id: 'brookside', name: 'Brookside', scene: 'meadow', stops: 25, sizes: [5, 6], sky: 'dawn', flip: true, accent: '#b48cff' },
			{ id: 'mirror', name: 'Mirror Lake', scene: 'lake', stops: 25, sizes: [5, 6] },
			{ id: 'fernhollow', name: 'Fernhollow', scene: 'forest', stops: 25, sizes: [5, 7], sky: 'dawn', flip: true },
			{ id: 'granite', name: 'Granite Pass', scene: 'mountains', stops: 25, sizes: [6, 7] },
			{ id: 'frost', name: 'Frost Peak', scene: 'snow', stops: 25, sizes: [6, 7] },
			{ id: 'starlight', name: 'Starlight Lodge', scene: 'town', stops: 25, sizes: [6, 8], sky: 'night', flip: true, accent: '#ffb36b' },
		],
	},
	{
		id: 'south',
		name: 'The Long South',
		places: [
			{ id: 'poppy', name: 'Poppy Fields', scene: 'meadow', stops: 25, sizes: [5, 6], sky: 'dusk', accent: '#e4574c' },
			{ id: 'driftwood', name: 'Driftwood Beach', scene: 'coast', stops: 25, sizes: [5, 6], sky: 'dusk', flip: true, accent: '#5bb6dc' },
			{ id: 'redrock', name: 'Red Rock', scene: 'desert', stops: 25, sizes: [5, 7], sky: 'dusk', flip: true },
			{ id: 'oasis', name: 'Palm Oasis', scene: 'lake', stops: 25, sizes: [6, 7], sky: 'dawn', flip: true },
			{ id: 'highmoor', name: 'High Moor', scene: 'hills', stops: 25, sizes: [6, 7], sky: 'dusk', flip: true, accent: '#5bb6dc' },
			{ id: 'harbor', name: 'Harbor Lights', scene: 'town', stops: 25, sizes: [6, 8], sky: 'night', accent: '#8fe0ff' },
		],
	},
];

/** The ground color of each scene on the road map. It is mixed with the theme's board color. */
export const SCENE_GROUND: Record<Scene, string> = {
	meadow: '#8fcf6f',
	forest: '#4f9a62',
	coast: '#5bb6dc',
	hills: '#a6cf6a',
	desert: '#e8a05e',
	mountains: '#8a9cc4',
	lake: '#6cc3c9',
	snow: '#c9d8f0',
	town: '#9a86c9',
};

export const routeOf = (trip: number): Route => ROUTES[((trip % ROUTES.length) + ROUTES.length) % ROUTES.length];

/** The stop count at which each place of a route is reached. */
export const arrivals = (route: Route): number[] => {
	let at = 0;
	return route.places.map((p) => (at += p.stops));
};

export const tripLength = (route: Route): number => arrivals(route).at(-1) ?? 0;

/** The place the road is heading to after `stops` stops, and how far along that leg it is. */
export function legOf(route: Route, stops: number) {
	const at = arrivals(route);
	let i = at.findIndex((a) => stops < a);
	if (i < 0) i = route.places.length - 1;
	const to = at[i];
	const from = to - route.places[i].stops;
	return { place: route.places[i], index: i, from, to, left: Math.max(0, to - stops), done: Math.min(route.places[i].stops, stops - from) };
}

/** Board size of stop n (from 0) on this trip. */
export function roadSize(trip: number, n: number): number {
	const route = routeOf(trip);
	const { place, done } = legOf(route, n);
	const [a, b] = place.sizes;
	return Math.min(b, a + Math.floor((done * (b - a + 1)) / place.stops));
}

export const postcardId = (route: Route, place: Place) => `${route.id}/${place.id}`;

/** Places reached after `stops` stops. */
export const reached = (route: Route, stops: number): Place[] => {
	const at = arrivals(route);
	return route.places.filter((_, i) => at[i] <= stops);
};

/** Every postcard, for the album. */
export const ALL_POSTCARDS = ROUTES.flatMap((route) => route.places.map((place, i) => ({ route, place, id: postcardId(route, place), at: arrivals(route)[i] })));
