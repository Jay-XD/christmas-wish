(() => {
  'use strict';

  const App = window.XmasApp;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  let context;
  let master;
  let melodyGain;
  let timer;
  let beat = 0;
  let next;
  let playing = false;

  // 《We Wish You a Merry Christmas》。每行是一个乐句，时值以拍为单位。
  const song = [
    [67, 1, 48], [72, 1.5, 48], [72, .5], [74, .5], [72, .5], [71, 1, 43],
    [69, 1.5, 53], [69, .5], [69, 1], [74, 1.5, 50], [74, .5], [76, .5], [74, .5], [72, 1, 48],
    [71, 1.5, 43], [67, .5], [67, 1], [76, 1.5, 52], [76, .5], [77, .5], [76, .5], [74, 1, 50],
    [72, 1.5, 53], [69, .5], [67, .5], [67, .5], [69, 1, 43], [74, 1], [71, 1], [72, 2.4, 48]
  ];
  const seconds = .42;

  function setup() {
    if (!AudioContext) return false;
    if (!context) {
      context = new AudioContext();
      master = context.createGain();
      melodyGain = context.createGain();
      master.gain.value = .58;
      melodyGain.gain.value = .58;
      melodyGain.connect(master);
      master.connect(context.destination);
    }
    return true;
  }

  function bell(note, when, strength = .11, length = .8, channel = master) {
    const frequency = 440 * 2 ** ((note - 69) / 12);
    for (const [ratio, level, decay] of [[1, 1, 1], [2, .24, .53], [3.01, .09, .27]]) {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.frequency.value = frequency * ratio;
      envelope.gain.setValueAtTime(.0001, when);
      envelope.gain.exponentialRampToValueAtTime(strength * level, when + .009);
      envelope.gain.exponentialRampToValueAtTime(.0001, when + length * decay);
      oscillator.connect(envelope);
      envelope.connect(channel);
      oscillator.start(when);
      oscillator.stop(when + length + .02);
    }
  }

  function schedule() {
    if (!playing || context.state !== 'running') return;
    if (next < context.currentTime) next = context.currentTime + .05;
    while (next < context.currentTime + .18) {
      const [note, length, bass] = song[beat];
      bell(note + 7, next, .095, .85, melodyGain);
      if (bass) {
        const minorThird = bass === 50 ? 3 : 4;
        bell(bass + 7, next, .051, 1.1, melodyGain);
        bell(bass + 7 + minorThird, next + .08, .022, .85, melodyGain);
        bell(bass + 14, next + .16, .026, .75, melodyGain);
      }
      next += length * seconds;
      beat = (beat + 1) % song.length;
    }
  }

  async function play() {
    try {
      if (!setup()) return false;
      if (context.state !== 'running') await context.resume();
      if (playing) return true;
      playing = true;
      master.gain.setTargetAtTime(.58, context.currentTime, .12);
      melodyGain.gain.setTargetAtTime(.58, context.currentTime, .24);
      next = context.currentTime + .08;
      timer = setInterval(schedule, 60);
      schedule();
      return true;
    } catch {
      return false;
    }
  }

  function pause() {
    if (!context) return;
    playing = false;
    clearInterval(timer);
    master.gain.setTargetAtTime(.0001, context.currentTime, .055);
  }

  function sound(kind, index = 0) {
    if (!playing || context.state !== 'running') return;
    const now = context.currentTime + .01;
    if (kind === 'chime') {
      bell(88, now, .069, .63);
      bell(95, now + .045, .031, .49);
    } else if (kind === 'tick') {
      const notes = [76, 79, 81, 83, 86, 88, 91];
      bell(notes[Math.min(index, notes.length - 1)], now, .085, .32);
    } else {
      const notes = kind === 'reveal' ? [72, 79, 84, 88, 91, 96, 100] : [79, 84, 91];
      notes.forEach((note, position) => bell(note, now + position * .071, .10 - position * .007, 1.32));
    }
  }

  App.audio = { play, pause, sound, isPlaying: () => playing };
})();
