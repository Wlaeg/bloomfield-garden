// Zero-asset WebAudio synthesizer for pastoral gardening sound effects.

export function createGardenAudio() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        ctx = new AudioCtor();
      } catch {
        return null;
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freqStart, freqEnd, duration, type = 'triangle', gainPeak = 0.08, delay = 0) {
    const ac = ensureContext();
    if (!ac) return;
    try {
      const startAt = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, startAt);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), startAt + duration);
      }
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(gainPeak, startAt + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(startAt);
      osc.stop(startAt + duration + 0.02);
    } catch {
      // Ignore audio failures under restricted autoplay policies.
    }
  }

  function playFilteredNoise(duration, cutoffHz, gainPeak = 0.06) {
    const ac = ensureContext();
    if (!ac) return;
    try {
      const length = Math.max(1, Math.floor(ac.sampleRate * duration));
      const buffer = ac.createBuffer(1, length, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = cutoffHz;
      filter.Q.value = 1.6;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(gainPeak, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start();
    } catch {
      // Ignore audio failures cleanly.
    }
  }

  return {
    unlock() {
      ensureContext();
    },
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (!muted) playTone(523, 659, 0.08, 'sine', 0.05);
      return muted;
    },
    playHoeSound() {
      playTone(150, 72, 0.11, 'triangle', 0.09);
      playFilteredNoise(0.07, 650, 0.045);
    },
    playWaterSplashSound() {
      playFilteredNoise(0.18, 1200, 0.07);
      playTone(440, 620, 0.07, 'sine', 0.035, 0.03);
      playTone(540, 740, 0.08, 'sine', 0.03, 0.08);
    },
    playPlantSeedSound() {
      playTone(392, 523, 0.09, 'sine', 0.05);
    },
    playHarvestChime() {
      playTone(523.25, 523.25, 0.09, 'triangle', 0.06, 0);
      playTone(659.25, 659.25, 0.09, 'triangle', 0.06, 0.06);
      playTone(783.99, 783.99, 0.14, 'triangle', 0.07, 0.12);
    },
    playWeedClearSound() {
      playFilteredNoise(0.09, 1750, 0.05);
      playTone(320, 440, 0.07, 'sine', 0.04);
    },
    playCoinSound() {
      playTone(987.77, 987.77, 0.06, 'square', 0.03, 0);
      playTone(1318.51, 1318.51, 0.14, 'square', 0.035, 0.05);
    },
    playDayEndLullaby() {
      playTone(392, 392, 0.18, 'sine', 0.05, 0);
      playTone(493.88, 493.88, 0.18, 'sine', 0.05, 0.12);
      playTone(587.33, 587.33, 0.28, 'sine', 0.055, 0.24);
    },
    playSeasonFanfare() {
      playTone(523.25, 523.25, 0.12, 'triangle', 0.06, 0);
      playTone(659.25, 659.25, 0.12, 'triangle', 0.06, 0.1);
      playTone(783.99, 783.99, 0.12, 'triangle', 0.06, 0.2);
      playTone(1046.5, 1046.5, 0.34, 'triangle', 0.075, 0.3);
    },
  };
}
