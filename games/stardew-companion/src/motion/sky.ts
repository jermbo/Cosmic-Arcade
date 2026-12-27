// A clear layer above the whole app. Things that fly are drawn here, and they remove themselves.

export const sky = document.createElement('div');
sky.className = 'sky';
sky.setAttribute('aria-hidden', 'true');
document.body.append(sky);

export function addToSky(element: HTMLElement | SVGElement, { left, top, width, height }: { left: number; top: number; width: number; height: number }) {
	Object.assign(element.style, { position: 'absolute', left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
	sky.append(element);
}

/** Runs the animation and takes the element away after it. */
export function flyAway(element: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
	const flight = element.animate(frames, options);
	const remove = () => element.remove();
	flight.finished.then(remove, remove);
}
