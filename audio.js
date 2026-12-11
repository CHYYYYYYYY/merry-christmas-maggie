/**
 * Maggie's Music Box ("Soft Kitty" × "Silent Night") + Physically Modeled Wood Door Knocks
 * + Authentic Sheldon Cooper AI Voice Clips ("Maggie!", "Merry Christmas, Maggie!", "Bazinga!")
 * with automatic gentle music ducking so every spoken word is crystal clear.
 */
export class MaggieMusicBox {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.timer = null;
    this.stepIndex = 0;

    this.buffers = {
      knock: null,
      sheldonMaggie: null,
      sheldonMerryChristmas: null,
      sheldonBazinga: null
    };
    this.assetsLoaded = false;

    const N = {
      C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
      C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
      C6: 1046.50, D6: 1174.66
    };

    // [melody, gentleHarmony | null, beats]
    this.score = [
      // "Soft Kitty, Warm Kitty, Little Ball of Fur"
      [N.G5, N.C5, 1.0], [N.E5, null, 0.5], [N.E5, null, 1.5],
      [N.F5, N.G4, 1.0], [N.D5, null, 0.5], [N.D5, null, 1.5],
      [N.C5, N.E4, 0.5], [N.D5, null, 0.5], [N.E5, null, 0.5], [N.F5, null, 0.5], [N.G5, N.C5, 2.0],
      [N.G5, N.C5, 1.0], [N.E5, null, 0.5], [N.E5, null, 1.5],
      [N.F5, N.G4, 1.0], [N.D5, null, 0.5], [N.D5, null, 1.5],
      [N.C5, N.G4, 1.0], [N.E5, N.G4, 1.0], [N.C5, N.E4, 2.5],
      [null, null, 0.8],

      // "Silent Night"
      [N.G5, N.C5, 1.5], [N.A5, null, 0.5], [N.G5, null, 1.0],
      [N.E5, N.C5, 3.0],
      [N.G5, N.C5, 1.5], [N.A5, null, 0.5], [N.G5, null, 1.0],
      [N.E5, N.C5, 3.0],
      [N.D6, N.G4, 2.0], [N.D6, null, 1.0],
      [N.B5, N.G4, 3.0],
      [N.C6, N.C5, 2.0], [N.C6, null, 1.0],
      [N.G5, N.E5, 3.0],
      [N.A5, N.F4, 2.0], [N.A5, null, 1.0],
      [N.C6, N.F4, 1.5], [N.B5, null, 0.5], [N.A5, null, 1.0],
      [N.G5, N.C5, 1.5], [N.A5, null, 0.5], [N.G5, null, 1.0],
      [N.E5, N.C5, 3.0],
      [N.D6, N.G4, 2.0], [N.D6, null, 1.0],
      [N.F5, N.G4, 1.5], [N.D5, null, 0.5], [N.B4, null, 1.0],
      [N.C5, N.E4, 3.0], [N.E5, N.G4, 3.0],
      [N.C5, N.E4, 1.5], [N.G4, null, 0.5], [N.E4, null, 1.0],
      [N.G4, N.C4, 1.5], [N.F4, null, 0.5], [N.D4, null, 1.0],
      [N.C4, N.C5, 3.5],
      [null, null, 1.2]
    ];
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.24;

      const delayL = this.ctx.createDelay();
      delayL.delayTime.value = 0.30;
      const delayR = this.ctx.createDelay();
      delayR.delayTime.value = 0.46;
      const fbL = this.ctx.createGain();
      fbL.gain.value = 0.28;
      const fbR = this.ctx.createGain();
      fbR.gain.value = 0.25;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2400;

      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(delayL);
      this.masterGain.connect(delayR);
      delayL.connect(lp);
      delayR.connect(lp);
      lp.connect(fbL);
      fbL.connect(delayR);
      lp.connect(fbR);
      fbR.connect(delayL);
      lp.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (!this.assetsLoaded) {
      this.assetsLoaded = true;
      this.preloadAudioAssets();
    }
  }

  async tryLoadBuffer(urls) {
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const ab = await res.arrayBuffer();
        return await this.ctx.decodeAudioData(ab);
      } catch (_) {}
    }
    return null;
  }

  async preloadAudioAssets() {
    const [knock, maggie, merry, bazinga] = await Promise.all([
      this.tryLoadBuffer(['./audio/door_knock.wav']),
      this.tryLoadBuffer(['./audio/sheldon_maggie.wav', './audio/sheldon_maggie.mp3']),
      this.tryLoadBuffer(['./audio/sheldon_merry_christmas.wav', './audio/sheldon_merry_christmas.mp3']),
      this.tryLoadBuffer(['./audio/sheldon_bazinga.wav', './audio/sheldon_bazinga.mp3'])
    ]);
    this.buffers.knock = knock;
    this.buffers.sheldonMaggie = maggie;
    this.buffers.sheldonMerryChristmas = merry;
    this.buffers.sheldonBazinga = bazinga;
  }

  // Gently duck background music box while Sheldon speaks so his voice pops cleanly
  duckMusic(durationSec = 1.4) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.08, now, 0.06);
    this.masterGain.gain.setTargetAtTime(0.24, now + durationSec, 0.35);
  }

  playBuffer(buf, gainVal = 0.95, playbackRate = 1.0) {
    if (!buf || !this.ctx) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = playbackRate;
    const g = this.ctx.createGain();
    g.gain.value = gainVal;
    src.connect(g);
    g.connect(this.ctx.destination);
    src.start(0);
    return true;
  }

  playTripleKnock() {
    this.ensureContext();
    this.duckMusic(1.35);
    if (this.buffers.knock) {
      this.playBuffer(this.buffers.knock, 0.96, 0.98 + Math.random() * 0.04);
      return;
    }
    [0.0, 0.165, 0.33].forEach((off) => {
      const now = this.ctx.currentTime + off;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.065);
      g.gain.setValueAtTime(0.45, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    });
  }

  speakMaggie(round = 1) {
    this.ensureContext();
    this.duckMusic(1.1);
    if (this.buffers.sheldonMaggie) {
      const rate = round === 2 ? 1.02 : 0.99;
      this.playBuffer(this.buffers.sheldonMaggie, 0.98, rate);
    }
  }

  speakMerryChristmasMaggie() {
    this.ensureContext();
    this.duckMusic(1.85);
    if (this.buffers.sheldonMerryChristmas) {
      this.playBuffer(this.buffers.sheldonMerryChristmas, 1.0, 1.0);
    }
  }

  speakBazinga() {
    this.ensureContext();
    this.duckMusic(1.25);
    if (this.buffers.sheldonBazinga) {
      this.playBuffer(this.buffers.sheldonBazinga, 0.98, 1.0);
    }
  }

  playNote(freq, volume = 0.32, duration = 2.6, offset = 0) {
    if (!freq || !this.ctx) return;
    const now = this.ctx.currentTime + offset;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g1 = this.ctx.createGain();
    const g2 = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(volume, now + 0.015);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.linearRampToValueAtTime(volume * 0.16, now + 0.008);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.35);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(this.masterGain);
    g2.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.06);
    osc2.stop(now + duration * 0.4 + 0.06);
  }

  playBigBangSwell() {
    try {
      this.ensureContext();
      const now = this.ctx.currentTime;
      const sub = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(110, now);
      sub.frequency.exponentialRampToValueAtTime(48, now + 1.4);
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(0.28, now + 0.12);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
      sub.connect(sg);
      sg.connect(this.masterGain);
      sub.start(now);
      sub.stop(now + 1.7);

      const arp = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
      arp.forEach((f, i) => this.playNote(f, 0.14, 2.2, 0.08 + i * 0.075));
    } catch (_) {}
  }

  playBazingaChime() {
    try {
      this.ensureContext();
      const notes = [783.99, 987.77, 1174.66, 1567.98, 1975.53];
      notes.forEach((f, i) => this.playNote(f, 0.15, 1.5, i * 0.055));
    } catch (_) {}
  }

  scheduleNext() {
    if (!this.isPlaying) return;
    const [melody, harmony, beats] = this.score[this.stepIndex];
    const beatMs = 470;
    if (melody) this.playNote(melody, 0.28, 2.6);
    if (harmony) this.playNote(harmony, 0.15, 3.0, 0.02);
    this.stepIndex = (this.stepIndex + 1) % this.score.length;
    this.timer = setTimeout(() => this.scheduleNext(), beats * beatMs);
  }

  start() {
    this.ensureContext();
    if (!this.isPlaying) {
      this.isPlaying = true;
      this.stepIndex = 0;
      this.scheduleNext();
    }
    return true;
  }

  toggle() {
    this.ensureContext();
    if (this.isPlaying) {
      this.isPlaying = false;
      clearTimeout(this.timer);
      return false;
    } else {
      this.isPlaying = true;
      this.scheduleNext();
      return true;
    }
  }
}
