import * as Tone from 'tone';
import { BELL_NOTES, DEFAULT_FX, STEPS } from '../score.js';

const bassNotes = { 4: 'C2', 5: 'Ab1', 6: 'Bb1' };
const chords = { 7: ['C4', 'Eb4', 'G4'], 8: ['Ab3', 'C4', 'Eb4'] };
const upper = { 9: 'C5', 0: 'Eb5' };
let rig,
  opening,
  clockId,
  generation = 0;

// The first gesture unlocks the context. Concurrent gestures share one instrument.
export async function prepare() {
  await Tone.start();
  if (!opening)
    opening = makeRig().catch((error) => {
      opening = null;
      throw error;
    });
  return opening;
}
async function makeRig() {
  const master = new Tone.Limiter(-2).toDestination();
  const warm = new Tone.Filter(DEFAULT_FX.cutoff, 'lowpass'),
    bright = new Tone.Filter(DEFAULT_FX.cutoff, 'lowpass');
  const echo = new Tone.FeedbackDelay({
    delayTime: '8n.',
    feedback: 0.28,
    wet: DEFAULT_FX.delay,
  });
  const hall = new Tone.Reverb({
    decay: 2.4,
    preDelay: 0.025,
    wet: DEFAULT_FX.room,
  });
  warm.chain(echo, new Tone.Panner(-0.55), master);
  bright.chain(hall, new Tone.Panner(0.55), master);
  const kick = new Tone.MembraneSynth({
    volume: -10,
    pitchDecay: 0.045,
    octaves: 4,
    envelope: { attack: 0.004, decay: 0.35, sustain: 0, release: 0.12 },
  }).connect(warm);
  const bass = new Tone.PolySynth(Tone.Synth, {
    volume: -16,
    oscillator: { type: 'sawtooth' },
    envelope: { attack: 0.025, decay: 0.22, sustain: 0.35, release: 0.32 },
  }).connect(warm);
  const pad = new Tone.PolySynth(Tone.Synth, {
    volume: -21,
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.18, decay: 0.5, sustain: 0.6, release: 1.2 },
  }).connect(bright);
  const lead = new Tone.PolySynth(Tone.Synth, {
    volume: -15,
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.012, decay: 0.22, sustain: 0.38, release: 0.4 },
  }).connect(bright);
  const bell = new Tone.FMSynth({
    volume: -14,
    harmonicity: 2.7,
    modulationIndex: 4,
    envelope: { attack: 0.003, decay: 0.65, sustain: 0, release: 0.3 },
    modulationEnvelope: {
      attack: 0.002,
      decay: 0.22,
      sustain: 0,
      release: 0.12,
    },
  }).connect(bright);
  const fire = new Tone.NoiseSynth({
    volume: -29,
    noise: { type: 'pink' },
    envelope: { attack: 0.09, decay: 0.3, sustain: 0.85, release: 0.22 },
  }).connect(warm);
  const wind = new Tone.NoiseSynth({
    volume: -29,
    noise: { type: 'white' },
    envelope: { attack: 0.18, decay: 0.3, sustain: 0.7, release: 0.4 },
  }).connect(bright);
  const flash = new Tone.Synth({
    volume: -18,
    oscillator: { type: 'sine' },
    envelope: { attack: 0.003, decay: 0.9, sustain: 0, release: 0.4 },
  }).connect(bright);
  await hall.ready;
  rig = {
    master,
    warm,
    bright,
    echo,
    hall,
    kick,
    bass,
    pad,
    lead,
    bell,
    fire,
    wind,
    flash,
  };
  return rig;
}
export function effects(values) {
  if (!rig) return;
  rig.echo.wet.rampTo(values.delay, 0.05);
  rig.hall.wet.rampTo(values.room, 0.06);
  for (const filter of [rig.warm, rig.bright])
    filter.frequency.rampTo(values.cutoff, 0.06);
}
export function tempo(bpm) {
  Tone.Transport.bpm.value = bpm;
}
export function press(key) {
  if (key === '1') rig.kick.triggerAttackRelease('C1', '8n');
  if (key === '3') rig.wind.triggerAttack();
  if (bassNotes[key]) rig.bass.triggerAttack(bassNotes[key]);
  if (chords[key]) rig.pad.triggerAttack(chords[key]);
  if (upper[key]) rig.lead.triggerAttack(upper[key]);
  if (key === 'Space') rig.flash.triggerAttackRelease('C6', '8n');
}
export function release(key) {
  if (!rig) return;
  if (key === '3') rig.wind.triggerRelease();
  if (bassNotes[key]) rig.bass.triggerRelease(bassNotes[key]);
  if (chords[key]) rig.pad.triggerRelease(chords[key]);
  if (upper[key]) rig.lead.triggerRelease(upper[key]);
}
export function flame(on) {
  if (rig) {
    if (on) rig.fire.triggerAttack();
    else rig.fire.triggerRelease();
  }
}
export function startClock(read, draw) {
  stopClock();
  const epoch = generation;
  let cursor = 0;
  clockId = Tone.Transport.scheduleRepeat((time) => {
    const { score, offset } = read(),
      step = cursor++ % STEPS,
      source = (step - offset + STEPS) % STEPS;
    if (score.pulse.includes(step))
      rig.kick.triggerAttackRelease('C1', '16n', time);
    if (score.bell.includes(source))
      rig.bell.triggerAttackRelease(BELL_NOTES[source], '8n', time, 0.84);
    Tone.Draw.schedule(() => {
      if (generation === epoch) draw(step);
    }, time);
  }, '8n');
  Tone.Transport.start('+0.06');
}
export function stopClock() {
  generation++;
  Tone.Transport.stop();
  if (clockId !== undefined) {
    Tone.Transport.clear(clockId);
    clockId = undefined;
  }
}
