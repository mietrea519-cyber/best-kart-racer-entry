// All sound is synthesised live with WebAudio: a puttering engine whose
// pitch follows your speed, item chimes, boost whooshes and a finish fanfare.

export class KartAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 520;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(this.engineFilter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();
  }

  engine(speedRatio, boosting, running) {
    if (!this.ctx || !this.engineOsc) return;
    const t = this.ctx.currentTime;
    const freq = 62 + speedRatio * 168 + (boosting ? 46 : 0);
    this.engineOsc.frequency.setTargetAtTime(freq, t, 0.06);
    this.engineFilter.frequency.setTargetAtTime(420 + speedRatio * 900, t, 0.08);
    this.engineGain.gain.setTargetAtTime(running && !this.muted ? 0.045 + speedRatio * 0.05 : 0, t, 0.09);
  }

  tone(freq, dur = 0.14, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  noise(dur = 0.3, vol = 0.12, freq = 900) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = freq;
    const gain = this.ctx.createGain(); gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
  }

  pickup() { this.tone(880, 0.1, 'sine', 0.14); this.tone(1318, 0.16, 'sine', 0.14, null, 0.08); }
  itemReady() { this.tone(1174, 0.12, 'triangle', 0.18); this.tone(1568, 0.2, 'triangle', 0.18, null, 0.09); }
  boost() { this.noise(0.45, 0.16, 1400); this.tone(392, 0.4, 'sawtooth', 0.05, 784); }
  pad() { this.tone(659, 0.16, 'square', 0.07, 1046); }
  spin() { this.tone(720, 0.5, 'triangle', 0.16, 180); this.noise(0.3, 0.08, 600); }
  shieldPop() { this.tone(1568, 0.18, 'sine', 0.16, 2093); }
  count(final) { this.tone(final ? 1046 : 523, final ? 0.5 : 0.18, 'square', 0.13); }
  lap() { this.tone(784, 0.12, 'triangle', 0.15); this.tone(1046, 0.2, 'triangle', 0.15, null, 0.1); }
  fanfare(win) {
    const notes = win ? [523, 659, 784, 1046, 784, 1046] : [392, 370, 349, 311];
    notes.forEach((n, i) => this.tone(n, 0.34, 'triangle', 0.17, null, i * 0.17));
  }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
