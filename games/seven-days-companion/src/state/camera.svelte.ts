// What one finger does on the 3D view: it turns the view, or it moves over the base. A mouse has a button for each.
let fingerMoves = $state(false);

export const cameraChoice = {
	get fingerMoves(): boolean {
		return fingerMoves;
	},
	set fingerMoves(next: boolean) {
		fingerMoves = next;
	},
};
