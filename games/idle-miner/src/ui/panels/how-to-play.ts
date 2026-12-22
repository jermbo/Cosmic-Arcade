// The how-to-play panel.

import { closePanel, openPanel } from '../modal.ts';

export function openHow() {
	openPanel({
		id: 'how',
		title: 'How to play',
		render: () => `<ul class="how">
			<li><b>Tap a planet</b> on the space map to open it. Use the arrows by its name to go to the next planet.</li>
			<li><b>Tap glowing ore</b> to mine by hand. Pick a tool and put <b>drills</b> on ore.</li>
			<li><b>Belts:</b> pick the Belt, tap where the line starts, then tap where it ends. Keep tapping to go on. Tap the last tile again to stop. Start on a drill and end on the <b>launch pad</b>.</li>
			<li><b>Drag</b> to look around. Pinch to zoom.</li>
			<li>Tap a <b>smelter</b> onto a belt to turn ore into bars. Bars sell for more. Items a machine cannot use pass straight through it.</li>
			<li>Some planets have a <b>second ore</b> in some patches. It is ore from another planet, and sells for more.</li>
			<li><b>Rocks</b> block building. Put a <b>Grinder bot</b> on a rock: it grinds the rock into stone, and then the rock is gone. Or research <b>Blast Charges</b> and tap a rock with <b>Remove</b>.</li>
			<li>Research <b>Belt Bridges</b> to cross lines. Lay a belt line straight across another belt to make a <b>crossing</b>. With the <b>Bridge</b> tool, tap one end, then the other, to hop over up to 3 tiles.</li>
			<li><b>Tap a machine</b> to upgrade, turn or remove it.</li>
			<li><b>Ships</b> fly cargo home. Each ship has its own <b>launch pad</b>, with its own storage. Belts can come into a pad on any side. When you buy a ship, pick the Pad tool to place its pad.</li>
			<li><b>Crew</b> boost the planet they work on. Hire them once and keep them for good. Stardust buys more crew slots.</li>
			<li>Follow the <b>Next</b> bar at the top when you are not sure what to do.</li>
			<li>The game keeps working while you are away, up to a time limit.</li>
			<li>Keys: <b>1–9</b> tools, <b>0</b> remove, <b>R</b> turn, <b>Del</b> remove, <b>Esc</b> back, <b>[ ]</b> other planet, <b>Tab</b> map / planet.</li>
		</ul><button class="btn" style="width:100%" data-act="ok">Got it</button>`,
		act: (name) => name === 'ok' && closePanel(),
	});
}
