import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

interface SoundAPI {
  enabled: boolean;
  toggleSound: () => void;
  unlockAudio: () => void;
  playClick: () => void;
  playLampToggle: (isOn: boolean) => void;
  playMoonChime: () => void;
  playWishLaunch: () => void;
  playBakeryBell: () => void;
  playOvenDing: () => void;
  playCarHorn: () => void;
  playWaterLantern: () => void;
  playHeartFound: () => void;
  playConstellationChime: () => void;
  playCountdownTick: (step: number) => void;
  playMidnightBell: () => void;
  playFireworkLaunch: () => void;
  playFireworkBurst: (intensity?: number) => void;
}

const SoundContext = createContext<SoundAPI>({
  enabled: false,
  toggleSound: () => {},
  unlockAudio: () => {},
  playClick: () => {},
  playLampToggle: () => {},
  playMoonChime: () => {},
  playWishLaunch: () => {},
  playBakeryBell: () => {},
  playOvenDing: () => {},
  playCarHorn: () => {},
  playWaterLantern: () => {},
  playHeartFound: () => {},
  playConstellationChime: () => {},
  playCountdownTick: () => {},
  playMidnightBell: () => {},
  playFireworkLaunch: () => {},
  playFireworkBurst: () => {},
});

export function useSound() {
  return useContext(SoundContext);
}

// Magical warm midnight pentatonic chords (C4, D4, E4, G4, A4, B4, C5, D5, E5, G5)
const CHORD_PROG: number[][] = [
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 261.63, 329.63, 392.0], // Am7
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [196.0, 246.94, 293.66, 392.0], // G6
];

const MELODY_NOTES = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 493.88, 523.25, 659.25, 783.99, 987.77, 783.99];

export function SoundController({ children }: { children: React.ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const ambienceStartedRef = useRef(false);
  const loopTimerRef = useRef<number | null>(null);
  const stepRef = useRef(0);
  const enabledRef = useRef(false);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  const ensureContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!ctxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = enabledRef.current ? 0.42 : 0.0;
      master.connect(ctx.destination);
      ctxRef.current = ctx;
      masterGainRef.current = master;
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  }, []);

  const startAmbience = useCallback(() => {
    const ctx = ensureContext();
    const master = masterGainRef.current;
    if (!ctx || !master || ambienceStartedRef.current) return;
    ambienceStartedRef.current = true;

    // Gentle filtered noise night hush (city ambience)
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.25;
    }
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.7;

    const hushGain = ctx.createGain();
    hushGain.gain.value = 0.055;

    noiseSource.connect(filter);
    filter.connect(hushGain);
    hushGain.connect(master);
    noiseSource.start();

    // Soft music-box + warm pad sequencer
    const scheduleTick = () => {
      if (!ctxRef.current || !masterGainRef.current) return;
      const c = ctxRef.current;
      const m = masterGainRef.current;
      if (enabledRef.current && c.state === 'running') {
        const now = c.currentTime;
        const s = stepRef.current++;
        const chordIdx = Math.floor(s / 4) % CHORD_PROG.length;
        const chord = CHORD_PROG[chordIdx];

        // Warm low pad on each chord change
        if (s % 4 === 0) {
          chord.slice(0, 3).forEach((freq) => {
            const osc = c.createOscillator();
            const g = c.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq * 0.5;
            g.gain.setValueAtTime(0.0001, now);
            g.gain.exponentialRampToValueAtTime(0.045, now + 0.9);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);
            osc.connect(g);
            g.connect(m);
            osc.start(now);
            osc.stop(now + 4.5);
          });
        }

        // Delicate celesta arpeggio note
        const noteFreq = MELODY_NOTES[s % MELODY_NOTES.length];
        const bellOsc = c.createOscillator();
        const overtoneOsc = c.createOscillator();
        const bg = c.createGain();
        bellOsc.type = 'sine';
        bellOsc.frequency.value = noteFreq;
        overtoneOsc.type = 'triangle';
        overtoneOsc.frequency.value = noteFreq * 2;
        const og = c.createGain();
        og.gain.value = 0.18;

        bg.gain.setValueAtTime(0.0001, now);
        bg.gain.linearRampToValueAtTime(0.075, now + 0.03);
        bg.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

        bellOsc.connect(bg);
        overtoneOsc.connect(og);
        og.connect(bg);
        bg.connect(m);

        bellOsc.start(now);
        overtoneOsc.start(now);
        bellOsc.stop(now + 2.3);
        overtoneOsc.stop(now + 2.3);
      }
      loopTimerRef.current = window.setTimeout(scheduleTick, 1050);
    };

    scheduleTick();
  }, [ensureContext]);

  const unlockAudio = useCallback(() => {
    setEnabled((prev) => {
      if (prev) return prev;
      enabledRef.current = true;
      const ctx = ensureContext();
      if (ctx && masterGainRef.current) {
        masterGainRef.current.gain.setTargetAtTime(0.42, ctx.currentTime, 0.25);
        startAmbience();
      }
      return true;
    });
  }, [ensureContext, startAmbience]);

  const toggleSound = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      enabledRef.current = next;
      const ctx = ensureContext();
      if (ctx && masterGainRef.current) {
        masterGainRef.current.gain.setTargetAtTime(
          next ? 0.42 : 0.0,
          ctx.currentTime,
          0.18,
        );
        if (next) startAmbience();
      }
      return next;
    });
  }, [ensureContext, startAmbience]);

  const playTone = useCallback(
    (freq: number, dur = 0.35, peak = 0.14, type: OscillatorType = 'sine', delay = 0) => {
      if (!enabledRef.current) return;
      const ctx = ensureContext();
      const master = masterGainRef.current;
      if (!ctx || !master) return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    },
    [ensureContext],
  );

  const playClick = useCallback(() => {
    playTone(880, 0.18, 0.09, 'sine');
    playTone(1320, 0.14, 0.04, 'triangle', 0.02);
  }, [playTone]);

  const playLampToggle = useCallback(
    (isOn: boolean) => {
      playTone(isOn ? 740 : 420, 0.16, 0.11, 'triangle');
      playTone(isOn ? 1108 : 310, 0.22, 0.06, 'sine', 0.03);
    },
    [playTone],
  );

  const playMoonChime = useCallback(() => {
    const arp = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    arp.forEach((f, idx) => {
      playTone(f, 1.35, 0.09, 'sine', idx * 0.085);
    });
  }, [playTone]);

  const playWishLaunch = useCallback(() => {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((f, idx) => {
      playTone(f, 1.2, 0.085, 'sine', idx * 0.09);
    });
  }, [playTone]);

  const playBakeryBell = useCallback(() => {
    // Cheerful two-tone brass shop door bell
    playTone(1396.91, 0.55, 0.11, 'sine', 0);
    playTone(2793.83, 0.35, 0.05, 'triangle', 0);
    playTone(1760.0, 0.72, 0.11, 'sine', 0.12);
    playTone(3520.0, 0.4, 0.045, 'triangle', 0.12);
  }, [playTone]);

  const playOvenDing = useCallback(() => {
    // Classic bright bakery oven timer ding
    playTone(2093.0, 1.15, 0.14, 'sine', 0);
    playTone(4186.0, 0.75, 0.06, 'sine', 0);
    playTone(2637.02, 0.9, 0.05, 'triangle', 0.06);
  }, [playTone]);

  const playCarHorn = useCallback(() => {
    // Cute playful double beep-beep miniature horn
    playTone(523.25, 0.11, 0.08, 'triangle', 0);
    playTone(659.25, 0.11, 0.06, 'sine', 0);
    playTone(523.25, 0.13, 0.09, 'triangle', 0.16);
    playTone(659.25, 0.13, 0.065, 'sine', 0.16);
  }, [playTone]);

  const playWaterLantern = useCallback(() => {
    // Soft glowing plip + ripple chime
    playTone(392.0, 0.55, 0.1, 'sine', 0);
    playTone(587.33, 0.85, 0.08, 'sine', 0.08);
    playTone(783.99, 1.1, 0.05, 'triangle', 0.16);
  }, [playTone]);

  const playHeartFound = useCallback(() => {
    // Sparkly ascending discovery chime
    [659.25, 783.99, 987.77, 1318.51].forEach((f, i) => {
      playTone(f, 0.9, 0.1, 'sine', i * 0.065);
    });
  }, [playTone]);

  const playConstellationChime = useCallback(() => {
    // Shimmering starry harp chord
    [440, 554.37, 659.25, 880, 1108.73, 1318.51, 1760].forEach((f, i) => {
      playTone(f, 1.8, 0.065, 'sine', i * 0.08);
    });
  }, [playTone]);

  const playCountdownTick = useCallback(
    (step: number) => {
      const pitch = 392 + (5 - step) * 65;
      playTone(pitch, 0.42, 0.2, 'triangle');
      playTone(pitch * 2, 0.28, 0.09, 'sine', 0.01);
    },
    [playTone],
  );

  const playMidnightBell = useCallback(() => {
    const freqs = [261.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    freqs.forEach((f, idx) => {
      playTone(f, 2.8, idx === 0 ? 0.24 : 0.12, idx % 2 === 0 ? 'sine' : 'triangle', idx * 0.04);
    });
  }, [playTone]);

  const playFireworkLaunch = useCallback(() => {
    if (!enabledRef.current) return;
    const ctx = ensureContext();
    const master = masterGainRef.current;
    if (!ctx || !master) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.55);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.06, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.58);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 0.62);
  }, [ensureContext]);

  const playFireworkBurst = useCallback(
    (intensity = 1) => {
      if (!enabledRef.current) return;
      const ctx = ensureContext();
      const master = masterGainRef.current;
      if (!ctx || !master) return;
      const t = ctx.currentTime;

      // Filtered noise pop + sparkle crackle
      const len = Math.floor(ctx.sampleRate * 0.85);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 2.2);
        d[i] = (Math.random() * 2 - 1) * env;
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100, t);
      filter.frequency.exponentialRampToValueAtTime(240, t + 0.7);
      filter.Q.value = 0.8;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24 * intensity, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(t);

      // Soft low boom thump
      const boom = ctx.createOscillator();
      const bg = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(125, t);
      boom.frequency.exponentialRampToValueAtTime(36, t + 0.45);
      bg.gain.setValueAtTime(0.22 * intensity, t);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);
      boom.connect(bg);
      bg.connect(master);
      boom.start(t);
      boom.stop(t + 0.48);
    },
    [ensureContext],
  );

  useEffect(() => {
    return () => {
      if (loopTimerRef.current) clearTimeout(loopTimerRef.current);
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
      }
    };
  }, []);

  return (
    <SoundContext.Provider
      value={{
        enabled,
        toggleSound,
        unlockAudio,
        playClick,
        playLampToggle,
        playMoonChime,
        playWishLaunch,
        playBakeryBell,
        playOvenDing,
        playCarHorn,
        playWaterLantern,
        playHeartFound,
        playConstellationChime,
        playCountdownTick,
        playMidnightBell,
        playFireworkLaunch,
        playFireworkBurst,
      }}
    >
      {children}
    </SoundContext.Provider>
  );
}
