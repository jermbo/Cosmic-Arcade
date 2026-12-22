// What each game may add to the View. A game view is one object, and it starts from BASIC_VIEW:
// a game writes over only the parts that it has. The three are colors-view.js, lines-view.js and rise-view.js.
//
// Every game view also has layout({ width, height, cols, rows, slotCount, shadowOffset, game }), which says where things go.
//
// A game with a tray also has:
//   dragPlace(view, piece, spot)    where a dragged piece would go: { col, row?, over, valid }
//   keyPlace(game, piece, cursor)   where the keyboard selection would go: { col, row?, valid }
//   restingCells(game, target)      where each cell of the piece comes to rest: [{ cell, x, y }]
//   preview(game, target)           what would clear: { cells, ghost } (see ghost.js)
//   drawGhost(view, target)

const nothing = () => {};
const no = () => false;

export const BASIC_VIEW = {
	update: nothing, // (view, dt) moves what only this game has
	drawBehindBlocks: nothing, // (view)
	drawInWell: nothing, // (view) over the blocks
	drawBesideWell: nothing, // (view)
	drawGhost: nothing,
	isMoving: no, // (view) true while the main loop must draw every frame
	isGlowing: no, // (view) true while a slow pulse shows on a still board
};
