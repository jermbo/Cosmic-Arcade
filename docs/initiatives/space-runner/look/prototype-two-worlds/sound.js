// Soft sound: a slow chord under the run, and electric piano notes for what happens.
const CHORDS = { ring: [146.8, 220, 277.2, 329.6], temple: [110, 164.8, 220, 246.9] };
const SCALES = {
  ring: [587.3, 659.3, 740, 880, 987.8, 1174.7],
  temple: [440, 523.3, 587.3, 659.3, 784, 880],
};

export function createSound() {
  let context, output, chordLevel, chord = [];
  let world = "ring", isOn = true, step = 0, lastShardAt = 0;

  function build() {
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine) return;
    context = new AudioEngine();
    output = new GainNode(context, { gain: isOn ? 0.6 : 0 });
    const room = new ConvolverNode(context, { buffer: roomEcho() });
    output.connect(context.destination);
    output.connect(room).connect(new GainNode(context, { gain: 0.4 })).connect(context.destination);
    const softener = new BiquadFilterNode(context, { type: "lowpass", frequency: 520 });
    chordLevel = new GainNode(context, { gain: 0 });
    softener.connect(chordLevel).connect(output);
    chord = CHORDS[world].flatMap((frequency) => [-4, 4].map((detune) => {
      const voice = new OscillatorNode(context, { type: "triangle", frequency, detune });
      voice.connect(new GainNode(context, { gain: 0.06 })).connect(softener);
      voice.start();
      return voice;
    }));
  }

  function roomEcho() {
    const size = Math.floor(context.sampleRate * 2.4);
    const buffer = context.createBuffer(2, size, context.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const samples = buffer.getChannelData(channel);
      for (let index = 0; index < size; index++) samples[index] = (Math.random() * 2 - 1) * (1 - index / size) ** 3 * 0.25;
    }
    return buffer;
  }

  function note(frequency, level, seconds = 0.7, delay = 0) {
    if (!context || !isOn) return;
    const start = context.currentTime + delay;
    const tone = new OscillatorNode(context, { frequency });
    const shimmer = new OscillatorNode(context, { frequency: frequency * 2 });
    const depth = new GainNode(context, { gain: frequency * 0.7 });
    const envelope = new GainNode(context, { gain: 0 });
    shimmer.connect(depth).connect(tone.frequency);
    tone.connect(envelope).connect(output);
    depth.gain.setTargetAtTime(0, start, 0.08);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(level, start + 0.01);
    envelope.gain.setTargetAtTime(0, start + 0.02, seconds / 4);
    for (const voice of [tone, shimmer]) { voice.start(start); voice.stop(start + seconds + 0.3); }
  }

  function thud(level, from = 120) {
    if (!context || !isOn) return;
    const start = context.currentTime;
    const tone = new OscillatorNode(context, { frequency: from });
    const envelope = new GainNode(context, { gain: level });
    tone.frequency.exponentialRampToValueAtTime(38, start + 0.25);
    envelope.gain.setTargetAtTime(0, start + 0.04, 0.09);
    tone.connect(envelope).connect(output);
    tone.start(start);
    tone.stop(start + 0.6);
  }

  const cues = {
    shard() {
      const isLinked = context && context.currentTime - lastShardAt < 0.5;
      step = isLinked ? Math.min(step + 1, SCALES[world].length - 1) : 0;
      lastShardAt = context?.currentTime ?? 0;
      note(SCALES[world][step], 0.07, 0.5);
    },
    jump() { note(SCALES[world][0] / 2, 0.08, 0.35); },
    ramp() { [0, 2, 4].forEach((index, order) => note(SCALES[world][index] / 2, 0.09, 0.6, order * 0.06)); },
    flip() { [4, 2, 0, 2, 4].forEach((index, order) => note(SCALES[world][index] / 2, 0.09, 0.8, order * 0.07)); },
    land() { thud(0.16, 90); },
    hit() { thud(0.6, 170); },
    over() { [3, 1, 0].forEach((index, order) => note(SCALES[world][index] / 4, 0.14, 1.4, order * 0.2)); },
  };

  return {
    wake() { if (!context) build(); context?.resume().catch(() => {}); },
    rest() { context?.suspend().catch(() => {}); },
    play(type) { cues[type]?.(); },
    setWorld(next) {
      world = next;
      chord.forEach((voice, index) => voice.frequency.setTargetAtTime(CHORDS[world][index >> 1], context.currentTime, 0.4));
    },
    setChord(isPlaying) { chordLevel?.gain.setTargetAtTime(isPlaying ? 0.55 : 0, context.currentTime, 0.6); },
    toggle() {
      isOn = !isOn;
      if (output) output.gain.value = isOn ? 0.6 : 0;
      return isOn;
    },
  };
}
