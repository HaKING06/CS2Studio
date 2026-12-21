/**
 * CS2Studio Tactical Web Audio Engine (v2.0)
 * Uses 28 verified CC0 real-world recordings in /audio/*.ogg routed through a
 * Web Audio DynamicsCompressor + per-weapon caliber EQ / tail shaper so every
 * CS2 rifle, silenced weapon, SMG, pistol, and AWP hits cleanly without clipping.
 */

const SOUND_MANIFEST = {
  ak47_fire: ['ak47_fire'],
  ak47_distant: ['ak47_distant_a', 'ak47_distant_b'],
  reload_1: ['ak47_reload_1'],
  reload_2: ['ak47_reload_2'],
  reload_3: ['ak47_reload_3'],
  awp_fire: ['awp_fire'],
  awp_bolt_1: ['awp_bolt_1'],
  awp_bolt_2: ['awp_bolt_2'],
  headshot: ['headshot'],
  impact_flesh: ['impact_flesh_1', 'impact_flesh_2', 'impact_flesh_3'],
  impact_concrete: ['impact_concrete_1', 'impact_concrete_2', 'impact_concrete_3', 'impact_concrete_4'],
  ricochet: ['ricochet_1', 'ricochet_2'],
  brass: ['brass_1', 'brass_2', 'brass_3', 'brass_4', 'brass_5'],
  step_concrete: ['step_concrete_1', 'step_concrete_2', 'step_concrete_3', 'step_concrete_4'],
};

// Caliber-authentic acoustic shaping on top of real CC0 rifle/sniper impulses
const WEAPON_AUDIO_PROFILES = {
  ak47: { src: 'ak47_fire', rate: 0.99, jitter: 0.035, vol: 0.95, hp: 70, peakFreq: 1900, peakGain: 3.5, tail: 0.25, tailRate: 0.96 },
  m4a4: { src: 'ak47_fire', rate: 1.24, jitter: 0.03, vol: 0.85, hp: 185, peakFreq: 2650, peakGain: 4.5, tail: 0.18, tailRate: 1.15 },
  m4a1s: { src: 'ak47_fire', rate: 1.62, jitter: 0.025, vol: 0.42, silenced: true, bpFreq: 1780, bpQ: 1.25, durCap: 0.072 },
  galil: { src: 'ak47_fire', rate: 1.12, jitter: 0.03, vol: 0.86, hp: 140, peakFreq: 2300, peakGain: 3.2, tail: 0.19, tailRate: 1.06 },
  famas: { src: 'ak47_fire', rate: 1.31, jitter: 0.03, vol: 0.82, hp: 210, peakFreq: 2900, peakGain: 4.0, tail: 0.16, tailRate: 1.18 },
  aug: { src: 'ak47_fire', rate: 1.16, jitter: 0.025, vol: 0.85, hp: 155, peakFreq: 2200, peakGain: 3.0, tail: 0.18, tailRate: 1.08 },
  sg553: { src: 'ak47_fire', rate: 0.93, jitter: 0.03, vol: 0.9, hp: 90, peakFreq: 1750, peakGain: 3.5, tail: 0.22, tailRate: 0.94 },
  mp9: { src: 'ak47_fire', rate: 1.54, jitter: 0.04, vol: 0.68, hp: 310, peakFreq: 3100, peakGain: 3.0, durCap: 0.088, tail: 0.08, tailRate: 1.35 },
  mac10: { src: 'ak47_fire', rate: 1.46, jitter: 0.04, vol: 0.72, hp: 260, peakFreq: 2600, peakGain: 2.5, durCap: 0.095, tail: 0.09, tailRate: 1.28 },
  p90: { src: 'ak47_fire', rate: 1.58, jitter: 0.035, vol: 0.66, hp: 320, peakFreq: 3400, peakGain: 3.2, durCap: 0.085, tail: 0.07, tailRate: 1.38 },
  ump45: { src: 'ak47_fire', rate: 1.28, jitter: 0.03, vol: 0.78, hp: 170, peakFreq: 2100, peakGain: 2.8, durCap: 0.11, tail: 0.11, tailRate: 1.12 },
  mp7: { src: 'ak47_fire', rate: 1.48, jitter: 0.03, vol: 0.7, hp: 280, peakFreq: 2950, peakGain: 3.0, durCap: 0.09, tail: 0.08, tailRate: 1.3 },
  awp: { src: 'awp_fire', rate: 0.97, jitter: 0.02, vol: 1.05, lowShelfFreq: 95, lowShelfGain: 5.5, tail: 0.34, tailRate: 0.8 },
  deagle: { src: 'awp_fire', rate: 1.34, jitter: 0.025, vol: 0.94, hp: 135, peakFreq: 2150, peakGain: 4.5, durCap: 0.22, tail: 0.24, tailRate: 1.12 },
  usps: { src: 'ak47_fire', rate: 1.78, jitter: 0.025, vol: 0.34, silenced: true, bpFreq: 1950, bpQ: 1.35, durCap: 0.06 },
  glock: { src: 'ak47_fire', rate: 1.48, jitter: 0.035, vol: 0.66, hp: 290, peakFreq: 2800, peakGain: 2.5, durCap: 0.09, tail: 0.07, tailRate: 1.3 },
};

export class TacticalArenaAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.comp = null;
    this.buffers = new Map();
    this.lastVariant = {};
    this.muted = false;
    this.volume = 0.78;
    this.loadingPromise = null;
    this.ready = false;
  }

  ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      const c = new AC({ latencyHint: 'interactive' });
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 12;
      comp.ratio.value = 4.5;
      comp.attack.value = 0.002;
      comp.release.value = 0.11;

      const master = c.createGain();
      master.gain.value = this.muted ? 0 : this.volume;
      master.connect(comp);
      comp.connect(c.destination);

      this.ctx = c;
      this.comp = comp;
      this.master = master;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.loadingPromise) {
      this.preload();
    }
    return this.ctx;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.015);
    }
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.015);
    }
  }

  async preload() {
    if (this.loadingPromise) return this.loadingPromise;
    const decoder = this.ctx || (typeof OfflineAudioContext !== 'undefined' ? new OfflineAudioContext(1, 1, 48000) : null);
    if (!decoder) return;

    const entries = Object.entries(SOUND_MANIFEST).flatMap(([id, files]) => files.map((f) => [id, f]));
    this.loadingPromise = (async () => {
      const BATCH_SIZE = 6;
      for (let i = 0; i < entries.length; i += BATCH_SIZE) {
        const chunk = entries.slice(i, i + BATCH_SIZE);
        await Promise.all(
          chunk.map(async ([id, file]) => {
            try {
              const res = await fetch(`/audio/${file}.ogg`);
              if (!res.ok) return;
              const arr = await res.arrayBuffer();
              const buf = await decoder.decodeAudioData(arr);
              if (!this.buffers.has(id)) this.buffers.set(id, []);
              this.buffers.get(id).push(buf);
            } catch {
              // Graceful fallback handled per-sound
            }
          }),
        );
      }
      this.ready = this.buffers.size > 0;
    })();
    return this.loadingPromise;
  }

  _pick(id) {
    const list = this.buffers.get(id);
    if (!list || !list.length) return null;
    if (list.length === 1) return list[0];
    let idx = Math.floor(Math.random() * list.length);
    if (idx === this.lastVariant[id]) idx = (idx + 1) % list.length;
    this.lastVariant[id] = idx;
    return list[idx];
  }

  _playSimple(id, { vol = 0.5, rate = 1, jitter = 0.04, delay = 0, pan = 0, lp = 0 } = {}) {
    if (this.muted) return false;
    const c = this.ensureCtx();
    if (!c || !this.master) return false;
    const buf = this._pick(id);
    if (!buf) return false;

    const now = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate * (jitter ? 1 + (Math.random() - 0.5) * 2 * jitter : 1);

    let node = src;
    if (lp > 0) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(lp, now);
      node.connect(f);
      node = f;
    }
    const g = c.createGain();
    g.gain.setValueAtTime(vol, now);
    node.connect(g);

    if (pan !== 0 && typeof c.createStereoPanner === 'function') {
      const p = c.createStereoPanner();
      p.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
      g.connect(p);
      p.connect(this.master);
    } else {
      g.connect(this.master);
    }
    src.start(now);
    return true;
  }

  playShot(weaponId = 'ak47') {
    if (this.muted) return;
    const c = this.ensureCtx();
    if (!c || !this.master) return;
    const prof = WEAPON_AUDIO_PROFILES[weaponId] || WEAPON_AUDIO_PROFILES.ak47;
    const buf = this._pick(prof.src);

    if (!buf) {
      this._synthFallbackShot(weaponId);
      return;
    }

    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = prof.rate * (1 + (Math.random() - 0.5) * 2 * (prof.jitter || 0.03));

    let node = src;
    if (prof.silenced) {
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(prof.bpFreq || 1800, now);
      bp.Q.setValueAtTime(prof.bpQ || 1.3, now);
      node.connect(bp);
      node = bp;

      // Subtle silenced bolt-carrier mechanical snap
      this._playSimple('reload_3', { vol: 0.14, rate: 1.55, jitter: 0.06 });
    } else {
      if (prof.hp) {
        const hp = c.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(prof.hp, now);
        node.connect(hp);
        node = hp;
      }
      if (prof.lowShelfFreq) {
        const ls = c.createBiquadFilter();
        ls.type = 'lowshelf';
        ls.frequency.setValueAtTime(prof.lowShelfFreq, now);
        ls.gain.setValueAtTime(prof.lowShelfGain || 4, now);
        node.connect(ls);
        node = ls;
      }
      if (prof.peakFreq) {
        const pk = c.createBiquadFilter();
        pk.type = 'peaking';
        pk.frequency.setValueAtTime(prof.peakFreq, now);
        pk.Q.setValueAtTime(1.1, now);
        pk.gain.setValueAtTime(prof.peakGain || 3, now);
        node.connect(pk);
        node = pk;
      }
    }

    const gain = c.createGain();
    gain.gain.setValueAtTime(prof.vol, now);
    if (prof.durCap) {
      gain.gain.setValueAtTime(prof.vol, now + prof.durCap * 0.45);
      gain.gain.exponentialRampToValueAtTime(0.001, now + prof.durCap);
      src.stop(now + prof.durCap + 0.02);
    }

    node.connect(gain);
    gain.connect(this.master);
    src.start(now);

    // Outdoor Dust2 open-air acoustic canyon tail for unsuppressed weapons
    if (!prof.silenced && prof.tail) {
      this._playSimple('ak47_distant', {
        vol: prof.tail,
        rate: prof.tailRate || 1.0,
        jitter: 0.05,
        delay: 0.022,
        lp: 2600,
      });
    }
  }

  playHeadshot() {
    if (!this._playSimple('headshot', { vol: 0.72, rate: 1.04, jitter: 0.03 })) {
      this._synthHeadshot();
    }
  }

  playBodyHit() {
    this._playSimple('impact_flesh', { vol: 0.42, rate: 1.0, jitter: 0.08 });
  }

  playConcreteImpact(distanceM = 20) {
    const distAtten = Math.max(0.16, Math.min(0.45, 7 / Math.max(6, distanceM)));
    const lp = Math.max(2200, 9000 - distanceM * 160);
    this._playSimple('impact_concrete', { vol: distAtten, rate: 1.0, jitter: 0.08, delay: distanceM * 0.0022, lp });
    if (Math.random() < 0.16) {
      this._playSimple('ricochet', { vol: distAtten * 0.5, rate: 1.05, jitter: 0.09, delay: distanceM * 0.0025 + 0.015 });
    }
  }

  playBrassDrop(leftHanded = false) {
    this._playSimple('brass', {
      vol: 0.24,
      rate: 1.02,
      jitter: 0.08,
      pan: leftHanded ? -0.35 : 0.35,
    });
  }

  playReloadStage(stage) {
    const id = stage === 1 ? 'reload_1' : stage === 2 ? 'reload_2' : 'reload_3';
    if (!this._playSimple(id, { vol: 0.55, rate: 1.0, jitter: 0.03 })) {
      this.playMechanicalClick(stage === 1 ? 540 : stage === 2 ? 410 : 1180, 0.045, 0.08);
    }
  }

  playAwpBolt(stage) {
    const id = stage === 1 ? 'awp_bolt_1' : 'awp_bolt_2';
    this._playSimple(id, { vol: 0.62, rate: 1.0, jitter: 0.025 });
  }

  playScopeZoom(zoomLevel = 1) {
    this.playMechanicalClick(zoomLevel === 2 ? 1650 : 1220, 0.032, 0.075);
  }

  playFootstep() {
    this._playSimple('step_concrete', { vol: 0.22, rate: 1.0, jitter: 0.08, lp: 4200 });
  }

  playDraw() {
    if (!this._playSimple('reload_3', { vol: 0.34, rate: 1.18, jitter: 0.04 })) {
      this.playMechanicalClick(920, 0.04, 0.07);
    }
  }

  playMechanicalClick(pitch = 680, duration = 0.045, vol = 0.08) {
    if (this.muted) return;
    const c = this.ensureCtx();
    if (!c || !this.master) return;
    const now = c.currentTime;
    const bufSize = Math.floor(c.sampleRate * duration);
    const buffer = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.18));
    }
    const noise = c.createBufferSource();
    noise.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(pitch, now);
    filter.Q.setValueAtTime(3.2, now);
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    noise.start(now);
  }

  _synthFallbackShot(weaponId) {
    const c = this.ctx;
    if (!c || !this.master) return;
    const now = c.currentTime;
    const isSilenced = weaponId === 'm4a1s' || weaponId === 'usps';
    const isHeavy = weaponId === 'awp' || weaponId === 'deagle' || weaponId === 'ak47';
    const duration = isSilenced ? 0.065 : isHeavy ? 0.16 : 0.1;
    const bufSize = Math.floor(c.sampleRate * duration);
    const buffer = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.24));
    }
    const noise = c.createBufferSource();
    noise.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = isSilenced ? 'bandpass' : 'lowpass';
    filter.frequency.setValueAtTime(isSilenced ? 1750 : isHeavy ? 1450 : 2300, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + duration);
    const gain = c.createGain();
    gain.gain.setValueAtTime(isSilenced ? 0.14 : isHeavy ? 0.28 : 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    noise.start(now);
  }

  _synthHeadshot() {
    const c = this.ctx;
    if (!c || !this.master) return;
    const now = c.currentTime;
    for (const [freq, vol] of [[2480, 0.14], [3720, 0.08]]) {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.82, now + 0.085);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.095);
    }
  }
}
