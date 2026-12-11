/**
 * Maggie's Music Box ("Soft Kitty" × "Silent Night") + Physically Modeled Wood Door Knocks
 * + Authentic Sheldon Cooper AI Voice Clips ("Maggie!", "Merry Christmas, Maggie!", "Bazinga!")
 * with automatic gentle music ducking so every spoken word is crystal clear.
 */
export class MaggieMusicBox {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.anthemGain = null;
    this.analyser = null;
    this.freqData = null;
    this.anthemStartCtxTime = null;
    this.noiseBuffer = null;
    this.driveCurve = null;
    this.isPlaying = false;
    this.anthemSource = null;
    this.anthemAudioEl = null;
    this.anthemPlaying = false;
    this.anthemTimers = [];
    this.timer = null;
    this.stepIndex = 0;

    this.buffers = {
      knock: null,
      sheldonMaggie: null,
      sheldonMerryChristmas: null,
      sheldonBazinga: null,
      tbbtTheme: null
    };
    this.rawThemeBytes = null;
    this.rawThemePromise = this.prefetchThemeBytes();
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

      // Dedicated punchy bus with mastering compressor for the high-energy Big Bang opening rock BGM
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4.5;
      comp.attack.value = 0.004;
      comp.release.value = 0.16;
      this.anthemGain = this.ctx.createGain();
      this.anthemGain.gain.value = 0.42;
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.72;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      this.anthemGain.connect(this.analyser);
      this.analyser.connect(comp);
      comp.connect(this.ctx.destination);

      // Reusable crisp noise buffer for punchy rock snare, hi-hats & crash cymbals
      const sr = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, sr * 2, sr);
      const nd = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

      // Warm soft-clipping guitar amp overdrive curve
      this.driveCurve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i * 2) / 256 - 1;
        this.driveCurve[i] = Math.tanh(x * 3.4);
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (!this.assetsLoaded) {
      this.assetsLoaded = true;
      this.preloadAudioAssets();
    }
  }

  async prefetchThemeBytes() {
    for (const url of ['./audio/tbbt_theme.m4a?v=20261211c', './audio/tbbt_theme.mp3', './audio/tbbt_theme.wav']) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        this.rawThemeBytes = await res.arrayBuffer();
        return this.rawThemeBytes;
      } catch (_) {}
    }
    return null;
  }

  getAnthemElapsed() {
    if (!this.anthemPlaying) return null;
    if (this.anthemAudioEl && !this.anthemAudioEl.paused) {
      return this.anthemAudioEl.currentTime;
    }
    if (this.ctx && this.anthemStartCtxTime !== null) {
      return Math.max(0, this.ctx.currentTime - this.anthemStartCtxTime);
    }
    return null;
  }

  getBeatEnergy() {
    if (!this.anthemPlaying || !this.analyser || !this.freqData) return 0;
    this.analyser.getByteFrequencyData(this.freqData);
    // Focus on kick drum, bass & rock guitar punch (bins 1..12 ≈ 170Hz..2kHz)
    let sum = 0;
    for (let i = 1; i <= 12; i++) sum += this.freqData[i];
    const avg = sum / (12 * 255);
    // Contrast curve so quiet pauses sit near 0 and punchy drum hits snap up cleanly to ~1.0
    return Math.min(1, Math.max(0, (avg - 0.24) * 2.35));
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

  // ==================== HIGH-ENERGY BIG BANG THEORY OPENING ROCK BGM (~28s) ====================
  _kick(t, vol = 0.85) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(155, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.095);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    o.connect(g);
    g.connect(this.anthemGain);
    o.start(t);
    o.stop(t + 0.26);
  }

  _snare(t, vol = 0.52) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2200;
    bp.Q.value = 0.75;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(vol, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(this.anthemGain);
    src.start(t);
    src.stop(t + 0.18);

    const body = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(215, t);
    body.frequency.exponentialRampToValueAtTime(118, t + 0.065);
    bg.gain.setValueAtTime(vol * 0.72, t);
    bg.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    body.connect(bg);
    bg.connect(this.anthemGain);
    body.start(t);
    body.stop(t + 0.1);
  }

  _hat(t, vol = 0.16, open = false) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7200;
    const g = this.ctx.createGain();
    const dur = open ? 0.24 : 0.055;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.anthemGain);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  _crash(t, vol = 0.34, dur = 1.45) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.anthemGain);
    src.start(t);
    src.stop(t + dur + 0.04);
  }

  _powerChord(rootFreq, t, dur = 0.22, vol = 0.22) {
    // Crunchy rock power chord: Root + 5th + Octave through soft-clip guitar amp + cab LP filter
    const shaper = this.ctx.createWaveShaper();
    shaper.curve = this.driveCurve;
    const cab = this.ctx.createBiquadFilter();
    cab.type = 'lowpass';
    cab.frequency.setValueAtTime(2900, t);
    cab.frequency.exponentialRampToValueAtTime(1650, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    [1.0, 1.498, 2.0].forEach((mult, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(rootFreq * mult * (idx === 2 ? 1.003 : 1.0), t);
      osc.connect(shaper);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    });
    shaper.connect(cab);
    cab.connect(g);
    g.connect(this.anthemGain);
  }

  _bass(freq, t, dur = 0.24, vol = 0.42) {
    const o = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq, t);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(720, t);
    lp.frequency.exponentialRampToValueAtTime(210, t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(lp);
    lp.connect(g);
    g.connect(this.anthemGain);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  _lead(freq, t, dur = 0.22, vol = 0.24, bright = false) {
    if (!freq) return;
    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o1.type = 'sawtooth';
    o2.type = 'triangle';
    o1.frequency.setValueAtTime(freq, t);
    o2.frequency.setValueAtTime(freq * (bright ? 2.002 : 1.004), t);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(bright ? 4800 : 3200, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o1.connect(lp);
    o2.connect(lp);
    lp.connect(g);
    g.connect(this.anthemGain);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.03);
    o2.stop(t + dur + 0.03);
  }

  stopAnthem(fadeSec = 0.8) {
    this.anthemPlaying = false;
    this.anthemStartCtxTime = null;
    this.anthemTimers.forEach(clearTimeout);
    this.anthemTimers = [];
    if (this.ctx && this.anthemGain) {
      const now = this.ctx.currentTime;
      this.anthemGain.gain.cancelScheduledValues(now);
      this.anthemGain.gain.setTargetAtTime(0.0001, now, Math.max(0.05, fadeSec * 0.35));
    }
    if (this.anthemSource) {
      const oldSrc = this.anthemSource;
      this.anthemSource = null;
      setTimeout(() => {
        try { oldSrc.stop(); } catch (_) {}
      }, Math.max(80, fadeSec * 1000));
    }
    if (this.anthemAudioEl) {
      const el = this.anthemAudioEl;
      this.anthemAudioEl = null;
      try {
        el.pause();
        el.currentTime = 0;
      } catch (_) {}
    }
  }

  // Plays user-provided ./audio/tbbt_theme.(m4a|mp3|wav) if present; otherwise falls back to our 168 BPM TBBT rock tribute!
  async startBigBangAnthem() {
    this.ensureContext();
    this.stopMusicBoxOnly();
    this.stopAnthem(0.08);

    this.anthemPlaying = true;
    if (this.ctx && this.ctx.state === 'suspended') {
      try { await this.ctx.resume(); } catch (_) {}
    }

    // Try user's local TBBT theme track first (prefetched on page load for instant start!)
    if (!this.buffers.tbbtTheme) {
      if (!this.rawThemeBytes && this.rawThemePromise) {
        await this.rawThemePromise;
      }
      if (this.rawThemeBytes) {
        try {
          this.buffers.tbbtTheme = await this.ctx.decodeAudioData(this.rawThemeBytes.slice(0));
        } catch (_) {}
      }
    }

    if (!this.anthemPlaying) return;

    if (this.buffers.tbbtTheme) {
      const now = this.ctx.currentTime;
      this.anthemGain.gain.cancelScheduledValues(now);
      this.anthemGain.gain.setValueAtTime(0.001, now);
      this.anthemGain.gain.linearRampToValueAtTime(0.62, now + 0.12);

      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers.tbbtTheme;
      src.connect(this.anthemGain);
      src.start(now, 0);
      this.anthemSource = src;
      this.anthemStartCtxTime = now;
      return;
    }

    // Bulletproof fallback: HTMLAudioElement if decodeAudioData wasn't supported for M4A
    if (this.rawThemeBytes) {
      try {
        const el = new Audio('./audio/tbbt_theme.m4a?v=20261211c');
        el.volume = 0.62;
        this.anthemAudioEl = el;
        await el.play();
        return;
      } catch (_) {}
    }

    const now = this.ctx.currentTime;
    this.anthemStartCtxTime = now;
    this.anthemGain.gain.cancelScheduledValues(now);
    this.anthemGain.gain.setValueAtTime(0.44, now);

    // Frequencies in A Major (classic TBBT TV intro key!)
    const F = {
      E2: 82.41, Fs2: 92.50, G2: 98.00, Gs2: 103.83, A2: 110.00, B2: 123.47, Cs3: 138.59, D3: 146.83, E3: 164.81, Fs3: 185.00,
      A3: 220.00, B3: 246.94, Cs4: 277.18, D4: 293.66, E4: 329.63, Fs4: 369.99, Gs4: 415.30,
      A4: 440.00, B4: 493.88, Cs5: 554.37, D5: 587.33, E5: 659.25, Fs5: 739.99, Gs5: 830.61, A5: 880.00
    };

    // --- PART 1 (0.0s - 3.0s): Singularity Tension Pulse + Accelerating Rock Snare Build ---
    const riser = this.ctx.createOscillator();
    const rg = this.ctx.createGain();
    riser.type = 'sawtooth';
    riser.frequency.setValueAtTime(110, now);
    riser.frequency.exponentialRampToValueAtTime(440, now + 2.95);
    const rlp = this.ctx.createBiquadFilter();
    rlp.type = 'lowpass';
    rlp.frequency.setValueAtTime(320, now);
    rlp.frequency.exponentialRampToValueAtTime(3800, now + 2.95);
    rg.gain.setValueAtTime(0.01, now);
    rg.gain.linearRampToValueAtTime(0.24, now + 2.85);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 3.08);
    riser.connect(rlp);
    rlp.connect(rg);
    rg.connect(this.anthemGain);
    riser.start(now);
    riser.stop(now + 3.12);

    // Accelerating snare roll + muted A-chord chugs into the 3.0s BIG BANG!
    const buildTimes = [0.2, 0.55, 0.9, 1.25, 1.55, 1.8, 2.0, 2.18, 2.34, 2.48, 2.60, 2.70, 2.79, 2.87, 2.94];
    buildTimes.forEach((off, i) => {
      const intensity = 0.22 + (i / buildTimes.length) * 0.52;
      this._snare(now + off, intensity * 0.72);
      if (i % 2 === 0) this._kick(now + off, intensity * 0.7);
      if (i >= 8) this._powerChord(F.E3, now + off, 0.12, 0.14 + (i - 8) * 0.02);
    });

    // --- PART 2 (3.0s - 27.9s): Full-Throttle 168 BPM TBBT Pop-Rock Anthem! ---
    const B = 60 / 168; // ~0.357s per beat (8th note = 0.1785s)
    const dropT = now + 3.0;
    this._crash(dropT, 0.45, 1.7);
    this._kick(dropT, 1.0);

    // 16 energetic bars = 64 beats (~22.85s: 3.0s -> 25.85s) + 2 climax bars (~2.85s -> 28.7s)!
    // Classic TBBT A-Major progression:
    // Bars 0-3 (Verse A): A | E | F#m | D
    // Bars 4-7 (Verse B): A | E | F#m | D -> E push
    // Bars 8-11 (Pre-Chorus / "Math, science, history..."): D | A | Bm -> E | A
    // Bars 12-17 (Climax Chorus synced to Star Topper & Fast-Spin!): A | E | F#m | D | D -> E | A! (BIG BANG!)
    const barChords = [
      F.A2, F.E2, F.Fs2, F.D3,
      F.A2, F.E2, F.Fs2, F.D3,
      F.D3, F.A2, F.B2,  F.E2,
      F.A2, F.E2, F.Fs2, F.D3,
      F.D3, F.E2
    ];

    // Driving pop-rock rhythm section across all 18 bars (scheduled via chunks so stopAnthem cancels cleanly!)
    const scheduleBar = (barIdx) => {
      if (!this.anthemPlaying) return;
      const barStart = dropT + barIdx * 4 * B;
      const root = barChords[barIdx];
      const isClimax = barIdx >= 12;
      const gtrRoot = root < 120 ? root * 2 : root;

      if (barIdx % 4 === 0 || isClimax) {
        this._crash(barStart, isClimax ? 0.34 : 0.24, isClimax ? 1.3 : 1.0);
      }

      // 8 eighth-notes per bar: rock drums + palm-muted driving power chords + bouncing bass
      for (let e = 0; e < 8; e++) {
        const et = barStart + e * (B * 0.5);
        // Kick on 1, 2.5, 3 (classic upbeat punk/pop-rock bounce!)
        if (e === 0 || e === 3 || e === 4 || (isClimax && e === 6)) {
          this._kick(et, isClimax ? 0.86 : 0.74);
        }
        // Punchy snare on beats 2 & 4 (e === 2, 6), plus energetic fill on turnaround bars
        if (e === 2 || e === 6) {
          this._snare(et, isClimax ? 0.58 : 0.48);
        } else if ((barIdx === 7 || barIdx === 11 || barIdx === 17) && e >= 5) {
          this._snare(et, 0.44 + (e - 5) * 0.08);
        }
        // Crisp 8th-note hi-hats
        this._hat(et, e % 2 === 0 ? 0.16 : 0.10, isClimax && e === 7);

        // Driving 8th-note guitar power chords & bass
        const accent = (e === 0 || e === 3 || e === 6);
        this._powerChord(gtrRoot, et, accent ? B * 0.72 : B * 0.38, (isClimax ? 0.23 : 0.17) * (accent ? 1.15 : 0.8));
        if (e % 2 === 0 || e === 3) {
          this._bass(root, et, B * 0.48, isClimax ? 0.44 : 0.36);
        }
      }
    };

    // Catchy, rapid-fire TBBT-inspired lead melody motifs across all 18 bars!
    // [barBeatOffset, freq, durBeats, bright]
    const melody = [
      // Bars 0-3: "Our whole universe was in a hot dense state / expansion started, wait!"
      [0.0, F.E5, 0.5, false], [0.5, F.E5, 0.5, false], [1.0, F.E5, 0.5, false], [1.5, F.Fs5, 0.5, false], [2.0, F.E5, 0.5, false], [2.5, F.Cs5, 0.5, false], [3.0, F.A4, 0.8, false],
      [4.0, F.B4, 0.5, false], [4.5, F.B4, 0.5, false], [5.0, F.Cs5, 0.5, false], [5.5, F.D5, 0.5, false], [6.0, F.E5, 1.0, false], [7.0, F.B4, 0.8, false],
      [8.0, F.Cs5, 0.5, false], [8.5, F.Cs5, 0.5, false], [9.0, F.D5, 0.5, false], [9.5, F.E5, 0.5, false], [10.0, F.Fs5, 0.8, false], [11.0, F.E5, 0.8, false],
      [12.0, F.D5, 0.5, false], [12.5, F.Cs5, 0.5, false], [13.0, F.B4, 0.5, false], [13.5, F.A4, 0.5, false], [14.0, F.D5, 1.2, false], [15.5, F.E5, 0.5, false],

      // Bars 4-7: Bouncy rapid-fire ascent (Spiral Galaxy -> Giant 3D Bohr Atom!)
      [16.0, F.A5, 0.5, true], [16.5, F.A5, 0.5, false], [17.0, F.Gs5, 0.5, false], [17.5, F.Fs5, 0.5, false], [18.0, F.E5, 0.8, false], [19.0, F.Cs5, 0.8, false],
      [20.0, F.Gs5, 0.5, true], [20.5, F.Gs5, 0.5, false], [21.0, F.Fs5, 0.5, false], [21.5, F.E5, 0.5, false], [22.0, F.B4, 1.0, false], [23.0, F.E5, 0.8, false],
      [24.0, F.Fs5, 0.5, true], [24.5, F.Fs5, 0.5, false], [25.0, F.E5, 0.5, false], [25.5, F.Cs5, 0.5, false], [26.0, F.A4, 0.8, false], [27.0, F.Cs5, 0.8, false],
      [28.0, F.D5, 0.5, false], [28.5, F.E5, 0.5, false], [29.0, F.Fs5, 0.5, false], [29.5, F.Gs5, 0.5, false], [30.0, F.A5, 1.6, true],

      // Bars 8-11: "Math, science, history, unraveling the mystery..." (3D Heart -> Tree Rising!)
      [32.0, F.Fs5, 0.75, true], [32.75, F.E5, 0.75, true], [33.5, F.D5, 0.5, true], [34.0, F.D5, 0.5, false], [34.5, F.E5, 0.5, false], [35.0, F.Fs5, 0.8, true],
      [36.0, F.E5, 0.75, true], [36.75, F.Cs5, 0.75, true], [37.5, F.A4, 0.5, false], [38.0, F.Cs5, 0.5, false], [38.5, F.E5, 0.5, false], [39.0, F.A5, 0.9, true],
      [40.0, F.D5, 0.5, false], [40.5, F.E5, 0.5, false], [41.0, F.Fs5, 0.5, true], [41.5, F.Fs5, 0.5, true], [42.0, F.E5, 0.5, true], [42.5, F.D5, 0.5, false], [43.0, F.B4, 0.8, false],
      [44.0, F.E5, 0.5, true], [44.5, F.E5, 0.5, true], [45.0, F.Fs5, 0.5, true], [45.5, F.Gs5, 0.5, true], [46.0, F.A5, 1.8, true],

      // Bars 12-17: SOARING CLIMAX ANTHEM (DNA Peak -> 3D Star Ignition -> Fast-Spin Fly-Around -> "BIG BANG! BANG!!")
      [48.0, F.A5, 0.75, true], [48.75, F.Gs5, 0.5, true], [49.25, F.Fs5, 0.75, true], [50.0, F.E5, 0.75, true], [50.75, F.Cs5, 0.5, true], [51.25, F.E5, 0.75, true],
      [52.0, F.Gs5, 0.75, true], [52.75, F.Fs5, 0.5, true], [53.25, F.E5, 0.75, true], [54.0, F.B4, 0.75, false], [54.75, F.E5, 1.0, true],
      [56.0, F.Fs5, 0.75, true], [56.75, F.E5, 0.5, true], [57.25, F.Cs5, 0.75, true], [58.0, F.A4, 0.5, false], [58.5, F.Cs5, 0.5, true], [59.0, F.E5, 0.9, true],
      [60.0, F.D5, 0.5, true], [60.5, F.E5, 0.5, true], [61.0, F.Fs5, 0.75, true], [61.75, F.E5, 0.5, true], [62.25, F.D5, 0.75, true], [63.0, F.E5, 0.9, true],
      // Final "...that all started with the BIG BANG!! BANG!!"
      [64.0, F.Fs5, 0.65, true], [64.75, F.Fs5, 0.65, true], [65.5, F.E5, 0.65, true], [66.25, F.D5, 0.65, true], [67.0, F.E5, 0.9, true],
      [68.0, F.Gs5, 0.5, true], [68.5, F.Gs5, 0.5, true], [69.0, F.A5, 0.75, true], [70.0, F.Gs5, 0.75, true], [71.0, F.A5, 1.2, true]
    ];

    // Schedule bars dynamically right before each bar starts so stopAnthem() can immediately halt playback
    for (let b = 0; b < barChords.length; b++) {
      const delayMs = Math.max(0, (3.0 + b * 4 * B - 0.15) * 1000);
      this.anthemTimers.push(setTimeout(() => scheduleBar(b), delayMs));
    }

    // Schedule lead melody notes in matching bar chunks
    for (let b = 0; b < barChords.length; b++) {
      const bMin = b * 4;
      const bMax = bMin + 4;
      const chunk = melody.filter(([beat]) => beat >= bMin && beat < bMax);
      const delayMs = Math.max(0, (3.0 + b * 4 * B - 0.15) * 1000);
      this.anthemTimers.push(setTimeout(() => {
        if (!this.anthemPlaying) return;
        chunk.forEach(([beat, freq, durBeats, bright]) => {
          this._lead(freq, dropT + beat * B, durBeats * B * 0.96, bright ? 0.25 : 0.20, bright);
        });
      }, delayMs));
    }

    // Triumphant final A-Major power chord + crash cymbal ("...BIG BANG!") right at ~28.7s before Soft Kitty enters!
    const finaleOffsetSec = 3.0 + barChords.length * 4 * B;
    this.anthemTimers.push(setTimeout(() => {
      if (!this.anthemPlaying) return;
      const ft = dropT + barChords.length * 4 * B;
      this._crash(ft, 0.44, 2.0);
      this._kick(ft, 1.0);
      this._powerChord(F.A2 * 2, ft, 1.9, 0.28);
      this._bass(F.A2, ft, 1.9, 0.48);
      this._lead(F.A5, ft, 1.8, 0.26, true);
      this._lead(F.E5, ft, 1.8, 0.18, false);
    }, Math.max(0, (finaleOffsetSec - 0.12) * 1000)));
  }

  stopMusicBoxOnly() {
    this.isPlaying = false;
    clearTimeout(this.timer);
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
    this.stopAnthem(1.8);
    if (!this.isPlaying) {
      this.isPlaying = true;
      this.stepIndex = 0;
      this.scheduleNext();
    }
    return true;
  }

  toggle() {
    this.ensureContext();
    if (this.isPlaying || this.anthemPlaying) {
      this.stopAnthem(0.35);
      this.stopMusicBoxOnly();
      return false;
    } else {
      this.isPlaying = true;
      this.scheduleNext();
      return true;
    }
  }
}
