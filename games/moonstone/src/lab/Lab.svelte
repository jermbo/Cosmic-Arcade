<!-- The lab: try the places, the sounds and the motion on a real board, mix new ones, and mark the good ones. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { Sfx } from '../app/audio.ts';
	import { audio } from '../app/audio.ts';
	import { feel, goToPlace, isInPlace, isInUse, MOTION_OPTIONS, setBackdrop, setMotion, setSound, slowMotion, SOUND_OPTIONS } from '../feel/feel.svelte.ts';
	import type { MotionValues } from '../feel/motion-sets.ts';
	import { MOTION_SETS } from '../feel/motion-sets.ts';
	import type { BackdropId, Place } from '../feel/places.ts';
	import { BACKDROPS, PLACES } from '../feel/places.ts';
	import { PHASE_COUNT } from '../core/rooms.ts';
	import { ROOMS } from '../feel/rooms.ts';
	import type { SoundValues } from '../feel/sound-sets.ts';
	import { SOUND_SETS } from '../feel/sound-sets.ts';
	import { enterRoom, setMoonlight, temple } from '../feel/temple.svelte.ts';
	import Screen from '../ui/Screen.svelte';
	import Choices from './Choices.svelte';
	import LabStage from './LabStage.svelte';
	import type { SceneId } from './scenes.ts';
	import { SCENE_IDS, SCENES } from './scenes.ts';
	import SetList from './SetList.svelte';

	let { calm, looks, muted, onBack }: { calm: boolean; looks: string; muted: boolean; onBack: () => void } = $props();

	/** With real stones, the parts that only shape notes do nothing, so they are not shown. */
	const STONE_LABELS = { hits: 'What you hear', instrument: 'What the moon sings with', mood: 'Mood', room: 'Echo' };
	const NOTE_LABELS: Record<keyof SoundValues, string> = { hits: 'What you hear', instrument: 'Instrument', match: 'A match', chain: 'A chain', mood: 'Mood', touch: 'Taps and landings', room: 'Echo' };
	const soundLabels = $derived(feel.sound.hits === 'stones' ? STONE_LABELS : NOTE_LABELS);
	const MOTION_LABELS: Record<keyof MotionValues, string> = { swap: 'A swap', clear: 'Stones leave', fall: 'Stones fall', light: 'Light', shake: 'Shake', pace: 'Speed' };
	const SINGLE_SOUNDS: { name: Sfx; label: string }[] = [
		{ name: 'swap', label: 'Swap' },
		{ name: 'blocked', label: 'No' },
		{ name: 'land', label: 'Land' },
		{ name: 'made', label: 'Special made' },
		{ name: 'comet', label: 'Comet' },
		{ name: 'supernova', label: 'Supernova' },
		{ name: 'moonstone', label: 'Moonstone' },
		{ name: 'moon', label: 'Full moon' },
		{ name: 'end', label: 'Game over' },
		{ name: 'coin', label: 'Coins' },
	];
	const SLOW_TIMES = 3;

	let tab = $state<'place' | 'sound' | 'motion'>('place');
	let scene = $state<SceneId>('chain');
	let loops = $state(false);
	let stage: LabStage;
	/** What the copy button says after a tap, and the text itself when the browser cannot copy. */
	let copyNote = $state('');
	let copyText = $state('');

	onMount(() => () => (slowMotion.times = 1));

	const nameOf = <Values extends object>(sets: { name: string; values: Values }[], inUse: Values) => sets.find((set) => isInUse(inUse, set.values))?.name ?? 'Your own mix';
	const inUseText = $derived(PLACES.find(isInPlace)?.name ?? `${nameOf(SOUND_SETS, feel.sound)} + ${nameOf(MOTION_SETS, feel.motion)}`);

	function playScene(id: SceneId) {
		scene = id;
		void stage.play();
	}

	function usePlace(place: Place) {
		goToPlace(place);
		void stage.play();
	}

	function fly(room: number) {
		setBackdrop('temple');
		void stage.visit(room);
	}

	/** Goes to a room at once, with every layer of its music. */
	function listen(room: number) {
		setBackdrop('temple');
		enterRoom({ floor: room + 1, room }, PHASE_COUNT - 1);
		setMoonlight(1);
	}

	function useSound(values: Partial<SoundValues>) {
		setSound(values);
		void stage.play();
	}

	function useMotion(values: Partial<MotionValues>) {
		setMotion(values);
		void stage.play();
	}

	function toggleLoop() {
		loops = !loops;
		if (loops) void stage.play();
	}

	async function copyPicks() {
		const liked = [...PLACES, ...SOUND_SETS, ...MOTION_SETS].filter((set) => feel.liked.includes(set.id)).map((set) => set.name);
		const text = JSON.stringify({ sound: feel.sound, motion: feel.motion, backdrop: feel.backdrop, keep: liked }, null, '\t');
		try {
			await navigator.clipboard.writeText(text);
			copyNote = 'Copied';
			setTimeout(() => (copyNote = ''), 1500);
		} catch {
			// A phone on the local network has no clipboard: show the text instead.
			copyText = text;
		}
	}
</script>

{#snippet singleSounds()}
	<h2>One sound at a time</h2>
	<div class="lab-options">
		{#each SINGLE_SOUNDS as { name, label } (name)}
			<button type="button" onclick={() => audio.play(name)}>{label}</button>
		{/each}
	</div>
{/snippet}

<Screen title="Lab" {onBack}>
	<div class="lab">
		<section class="lab-top" aria-label="Try it">
			<LabStage bind:this={stage} {scene} {loops} {calm} {looks} />
			<div class="lab-options lab-scenes" role="group" aria-label="Scenes">
				<button type="button" class="tool" aria-pressed={loops} onclick={toggleLoop}>Loop</button>
				<button type="button" class="tool" aria-pressed={slowMotion.times !== 1} onclick={() => (slowMotion.times = slowMotion.times === 1 ? SLOW_TIMES : 1)}>Slow</button>
				{#each SCENE_IDS as id (id)}
					<button type="button" aria-pressed={scene === id} onclick={() => playScene(id)}>{SCENES[id].label}</button>
				{/each}
			</div>
		</section>

		<section class="lab-panel" aria-label="Sets">
			<div class="tabs" role="tablist">
				<button type="button" role="tab" aria-selected={tab === 'place'} onclick={() => (tab = 'place')}>Places</button>
				<button type="button" role="tab" aria-selected={tab === 'sound'} onclick={() => (tab = 'sound')}>Sounds</button>
				<button type="button" role="tab" aria-selected={tab === 'motion'} onclick={() => (tab = 'motion')}>Motion</button>
			</div>
			<p class="muted lab-now">In the game now: <b>{inUseText}</b></p>
			{#if muted}<p class="lab-note">Sounds are off in the settings.</p>{/if}
			{#if calm}<p class="lab-note">Motion is set to Calm, so most of the motion will not show.</p>{/if}
			{#if tab === 'place'}
				<SetList items={PLACES} isOn={isInPlace} onUse={usePlace} />
				<h2>Listen to a room</h2>
				<p class="muted lab-now">Music now: <b>{feel.backdrop === 'temple' ? ROOMS[temple.room].name : 'the old slow chords'}</b></p>
				<div class="lab-options">
					{#each ROOMS as room, index (room.id)}
						<button type="button" aria-pressed={temple.room === index && feel.backdrop === 'temple'} onclick={() => listen(index)}>{room.name}</button>
					{/each}
				</div>
				<h2>Fly to a room</h2>
				<div class="lab-options">
					{#each ROOMS as room, index (room.id)}
						<button type="button" aria-pressed={temple.room === index} onclick={() => fly(index)}>{room.name}</button>
					{/each}
				</div>
				<h2>Moon phases</h2>
				<div class="lab-options">
					<button type="button" onclick={() => void stage.goAhead()}>Next phase</button>
				</div>
				<label class="lab-wake">
					<span>Slide to fill the moon</span>
					<input type="range" min={0} max={1} step={0.01} value={temple.light} oninput={(event) => setMoonlight(Number(event.currentTarget.value))} />
				</label>
				<h2>Behind the board</h2>
				<div class="lab-options">
					{#each Object.entries(BACKDROPS) as [id, { label }] (id)}
						<button type="button" aria-pressed={feel.backdrop === id} onclick={() => setBackdrop(id as BackdropId)}>{label}</button>
					{/each}
				</div>
				{@render singleSounds()}
			{:else if tab === 'sound'}
				<SetList items={SOUND_SETS} isOn={(set) => isInUse(feel.sound, set.values)} onUse={(set) => useSound(set.values)} />
				{@render singleSounds()}
				<h2>Mix your own</h2>
				<Choices labels={soundLabels} options={SOUND_OPTIONS} inUse={feel.sound} onPick={useSound} />
			{:else}
				<SetList items={MOTION_SETS} isOn={(set) => isInUse(feel.motion, set.values)} onUse={(set) => useMotion(set.values)} />
				<h2>Mix your own</h2>
				<Choices labels={MOTION_LABELS} options={MOTION_OPTIONS} inUse={feel.motion} onPick={useMotion} />
			{/if}
			<button type="button" class="btn wide" onclick={copyPicks}>{copyNote || 'Copy my picks'}</button>
			{#if copyText}<textarea class="lab-copy" readonly rows="8" aria-label="Your picks">{copyText}</textarea>{/if}
		</section>
	</div>
</Screen>
