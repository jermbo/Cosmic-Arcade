// The handles as small pictures that always face the player.
import { CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace } from 'three';
import { HANDLE_COLORS, paintMove, paintPlus } from '../map/handle-marks.ts';

const SIZE = 128;

type Look = 'move' | 'chosen' | 'dot' | 'plus';
type Paint = (context: CanvasRenderingContext2D) => void;

const MIDDLE = SIZE / 2;
const RING = '#1b8ae6';
const PAINTS: Record<Look, Paint> = {
	move: (context) => paintMove(context, MIDDLE, MIDDLE, SIZE * 0.38),
	chosen: (context) => paintMove(context, MIDDLE, MIDDLE, SIZE * 0.38, RING),
	dot(context) {
		context.beginPath();
		context.arc(MIDDLE, MIDDLE, SIZE * 0.36, 0, Math.PI * 2);
		context.fillStyle = HANDLE_COLORS.change;
		context.fill();
		context.lineWidth = SIZE * 0.14;
		context.strokeStyle = HANDLE_COLORS.edge;
		context.stroke();
	},
	plus: (context) => paintPlus(context, MIDDLE, MIDDLE, SIZE * 0.4),
};

const materials = new Map<Look, SpriteMaterial>();

function materialOf(look: Look): SpriteMaterial {
	const known = materials.get(look);
	if (known) return known;
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = SIZE;
	PAINTS[look](canvas.getContext('2d')!);
	const map = new CanvasTexture(canvas);
	map.colorSpace = SRGBColorSpace;
	const material = new SpriteMaterial({ map, depthTest: false, transparent: true });
	materials.set(look, material);
	return material;
}

/** Always in sight, also behind blocks. */
export function handleSprite(look: Look): Sprite {
	const sprite = new Sprite(materialOf(look));
	sprite.renderOrder = look === 'plus' ? 14 : 13;
	return sprite;
}
