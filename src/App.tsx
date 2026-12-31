import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CityScene } from './scene/CityScene';
import type { WalkTarget } from './scene/WalkingCollector';
import { INTERACTIVE_LOCATIONS, SECRET_HEARTS, STREET_LAMPS } from './scene/cityLayout';
import { GreetingOverlay } from './components/GreetingOverlay';
import { CountdownSequence } from './components/CountdownSequence';
import { SoundController, useSound } from './audio/SoundController';
import {
  CelebrationPhase,
  DrinkId,
  ExperiencePhase,
  LocationId,
  PastryId,
  PersonalizationConfig,
  SecretHeartDef,
  SkyMood,
  WaterLantern,
  WeatherMode,
  WishEntry,
} from './types/city';
import { DEFAULT_PERSONALIZATION } from './utils/personalization';
import {
  detectSoftwareWebGL,
  detectWebGLSupport,
  getInitialReducedMotion,
} from './utils/webgl';

const WISH_STORAGE_KEY = 'alittleworld_wishes_2027';
const HEARTS_STORAGE_KEY = 'alittleworld_hearts_2027';
const WISH_COLORS = ['#ffe08a', '#f59bb8', '#56e0f5', '#ffd166', '#b8a6ff'];
const WATER_LANTERN_COLORS = ['#ffd166', '#f59bb8', '#ffe8b5', '#78e6f5'];

function loadSavedWishes(): WishEntry[] {
  try {
    const raw = window.localStorage.getItem(WISH_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(-12);
  } catch {
    return [];
  }
}

function loadSavedHearts(): string[] {
  try {
    const raw = window.localStorage.getItem(HEARTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = new Set(SECRET_HEARTS.map((h) => h.id));
    return parsed.filter((id): id is string => typeof id === 'string' && valid.has(id));
  } catch {
    return [];
  }
}

function LittleWorldApp() {
  const sound = useSound();
  const [webglOk] = useState(() => detectWebGLSupport());
  const [isSoftwareGl] = useState(() => detectSoftwareWebGL());
  const [reducedMotion, setReducedMotion] = useState(() => getInitialReducedMotion());

  const [loadProgress, setLoadProgress] = useState(14);
  const [sceneReady, setSceneReady] = useState(false);
  const [phase, setPhase] = useState<ExperiencePhase>('loading');
  const [celebrationPhase, setCelebrationPhase] = useState<CelebrationPhase>('idle');
  const [countdownVal, setCountdownVal] = useState<number | null>(null);
  const [showFinaleCard, setShowFinaleCard] = useState(false);

  const [selectedLocationId, setSelectedLocationId] = useState<LocationId | null>(null);
  const [lampStates, setLampStates] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    STREET_LAMPS.forEach((l) => {
      init[l.id] = true;
    });
    return init;
  });
  const [clockSpinTrigger, setClockSpinTrigger] = useState(0);
  const [moonBurstTrigger, setMoonBurstTrigger] = useState(0);
  const [bakeryBurstTrigger, setBakeryBurstTrigger] = useState(0);
  const [bakeryBellTrigger, setBakeryBellTrigger] = useState(0);
  const [bakeryBaking, setBakeryBaking] = useState(false);
  const [bakeProgress, setBakeProgress] = useState(0);
  const [activePastry, setActivePastry] = useState<PastryId>('strawberry-cake');
  const [treatsServed, setTreatsServed] = useState(0);
  const [activeDrink, setActiveDrink] = useState<DrinkId>('rose-latte');
  const [cafeSteamTrigger, setCafeSteamTrigger] = useState(0);
  const [ferrisSpinTrigger, setFerrisSpinTrigger] = useState(0);
  const [skyMood, setSkyMood] = useState<SkyMood>('midnight');
  const [weatherMode, setWeatherMode] = useState<WeatherMode>('fireflies');
  const [constellationLit, setConstellationLit] = useState(false);
  const [waterLanterns, setWaterLanterns] = useState<WaterLantern[]>([]);
  const [foundHeartIds, setFoundHeartIds] = useState<string[]>(() => loadSavedHearts());
  const [recentHeartMessage, setRecentHeartMessage] = useState<{
    heart: SecretHeartDef;
    index: number;
  } | null>(null);
  const [walkTarget, setWalkTarget] = useState<WalkTarget | null>(null);
  const [walkerCelebrateTrigger, setWalkerCelebrateTrigger] = useState(0);
  const [showSecretNote, setShowSecretNote] = useState(false);
  const bakeIntervalRef = useRef<number | null>(null);
  const secretTimerRef = useRef<number | null>(null);
  const [wishes, setWishes] = useState<WishEntry[]>(() => loadSavedWishes());
  const personalization: PersonalizationConfig = DEFAULT_PERSONALIZATION;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const celebrationTimersRef = useRef<number[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  }, []);

  // Loading progress simulation tied to actual WebGL scene mount
  useEffect(() => {
    if (phase !== 'loading') return;
    const t = window.setInterval(() => {
      setLoadProgress((prev) => {
        if (sceneReady) return 100;
        return Math.min(92, prev + 11);
      });
    }, 120);
    return () => clearInterval(t);
  }, [phase, sceneReady]);

  // Trigger cinematic intro sequence once scene is warmed up
  useEffect(() => {
    if (!sceneReady || phase !== 'loading') return;
    setLoadProgress(100);
    const t0 = window.setTimeout(() => setPhase('intro-stars'), 260);
    return () => clearTimeout(t0);
  }, [sceneReady, phase]);

  useEffect(() => {
    if (phase === 'intro-stars') {
      const t = window.setTimeout(
        () => setPhase('intro-reveal'),
        reducedMotion ? 850 : 2100,
      );
      return () => clearTimeout(t);
    }
    if (phase === 'intro-reveal') {
      const t = window.setTimeout(
        () => setPhase('intro-ready'),
        reducedMotion ? 900 : 2600,
      );
      return () => clearTimeout(t);
    }
  }, [phase, reducedMotion]);

  // Track fullscreen changes
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      celebrationTimersRef.current.forEach((id) => clearTimeout(id));
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (secretTimerRef.current) clearTimeout(secretTimerRef.current);
    };
  }, []);

  const handleEnterWorld = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    setPhase('explore');
  }, [sound]);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleSelectLocation = useCallback(
    (id: LocationId | null) => {
      if (celebrationPhase === 'dimming' || celebrationPhase === 'countdown') return;
      if (id) {
        if (id === 'bakery') {
          sound.playBakeryBell();
          setBakeryBellTrigger((n) => n + 1);
        } else {
          sound.playClick();
        }
        if (id === 'clock-tower') {
          setClockSpinTrigger((n) => n + 1);
          sound.playCountdownTick(3);
        }
      }
      setSelectedLocationId(id);
    },
    [celebrationPhase, sound],
  );

  const handleToggleLamp = useCallback(
    (id: string) => {
      setLampStates((prev) => {
        const nextVal = !(prev[id] ?? true);
        sound.playLampToggle(nextVal);
        showToast(nextVal ? 'Street lamp lit' : 'Street lamp dimmed');
        return { ...prev, [id]: nextVal };
      });
    },
    [sound, showToast],
  );

  const handleMoonClick = useCallback(() => {
    sound.playMoonChime();
    setMoonBurstTrigger((n) => n + 1);
    showToast('Stardust drifts down from the moon');
  }, [sound, showToast]);

  const handleServePastry = useCallback(
    (id: PastryId, name: string, note: string) => {
      sound.playWishLaunch();
      setActivePastry(id);
      setBakeryBurstTrigger((n) => n + 1);
      setBakeryBellTrigger((n) => n + 1);
      setTreatsServed((c) => c + 1);
      showToast(`${name} ready — ${note}`);
    },
    [sound, showToast],
  );

  const handleRingBell = useCallback(() => {
    sound.playBakeryBell();
    setBakeryBellTrigger((n) => n + 1);
    showToast("Ding-dong! Welcome to Vaishnavee's Bakery");
  }, [sound, showToast]);

  const handleBakeBatch = useCallback(() => {
    if (bakeryBaking) return;
    sound.playClick();
    setBakeryBaking(true);
    setBakeProgress(6);
    if (bakeIntervalRef.current) clearInterval(bakeIntervalRef.current);

    let p = 6;
    bakeIntervalRef.current = window.setInterval(() => {
      p += 8;
      if (p >= 100) {
        if (bakeIntervalRef.current) clearInterval(bakeIntervalRef.current);
        bakeIntervalRef.current = null;
        setBakeProgress(100);
        setBakeryBaking(false);
        setBakeryBurstTrigger((n) => n + 1);
        setBakeryBellTrigger((n) => n + 1);
        setTreatsServed((c) => c + 4);
        sound.playOvenDing();
        showToast("Fresh warm batch out of Vaishnavee's oven!");
      } else {
        setBakeProgress(p);
      }
    }, 115);
  }, [bakeryBaking, sound, showToast]);

  useEffect(() => {
    return () => {
      if (bakeIntervalRef.current) clearInterval(bakeIntervalRef.current);
    };
  }, []);

  const handleServeDrink = useCallback(
    (id: DrinkId, label: string, note: string) => {
      sound.playWishLaunch();
      setActiveDrink(id);
      setCafeSteamTrigger((n) => n + 1);
      showToast(`${label} served — ${note}`);
    },
    [sound, showToast],
  );

  const handleSpinFerris = useCallback(() => {
    sound.playMoonChime();
    setFerrisSpinTrigger((n) => n + 1);
    showToast('Starlight Ferris Wheel spinning faster!');
  }, [sound, showToast]);

  const handleCarHonk = useCallback(() => {
    sound.playCarHorn();
    showToast('Beep beep! Happy 2027!');
  }, [sound, showToast]);

  const handleBoatClick = useCallback(
    (angle: number, radius: number) => {
      sound.playWaterLantern();
      const lantern: WaterLantern = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        angle,
        radius: radius + (Math.random() - 0.5) * 0.9,
        createdAt: Date.now(),
        color: WATER_LANTERN_COLORS[Math.floor(Math.random() * WATER_LANTERN_COLORS.length)],
      };
      setWaterLanterns((prev) => [...prev.slice(-13), lantern]);
      showToast('A glowing lantern drifts across the harbor');
    },
    [sound, showToast],
  );

  const handleConstellationClick = useCallback(() => {
    sound.playConstellationChime();
    setConstellationLit(true);
    showToast('V & P shine together in the sky');
  }, [sound, showToast]);

  const walkTargetIdRef = useRef(0);

  const handleWalkTo = useCallback((x: number, z: number) => {
    walkTargetIdRef.current += 1;
    setWalkTarget({ x, z, id: walkTargetIdRef.current });
  }, []);

  const handleClearWalkTarget = useCallback(() => {
    setWalkTarget(null);
  }, []);

  const handleGuideToNextHeart = useCallback(() => {
    const next = SECRET_HEARTS.find((h) => !foundHeartIds.includes(h.id));
    if (!next) {
      setShowSecretNote(true);
      return;
    }
    setSelectedLocationId(null);
    walkTargetIdRef.current += 1;
    setWalkTarget({ x: next.position[0], z: next.position[2], id: walkTargetIdRef.current });
    showToast(`Walking toward heart: ${next.hint}`);
  }, [foundHeartIds, showToast]);

  const handleSelectWalker = useCallback(() => {
    sound.playClick();
    if (foundHeartIds.length < SECRET_HEARTS.length) {
      handleGuideToNextHeart();
    } else {
      setShowSecretNote(true);
    }
  }, [foundHeartIds.length, handleGuideToNextHeart, sound]);

  // Clicking a glowing heart directly sends the little walker straight over to collect it
  const handleFindHeart = useCallback(
    (heart: SecretHeartDef) => {
      if (foundHeartIds.includes(heart.id)) return;
      sound.playClick();
      setSelectedLocationId(null);
      walkTargetIdRef.current += 1;
      setWalkTarget({ x: heart.position[0], z: heart.position[2], id: walkTargetIdRef.current });
      showToast('Walking over to collect this heart...');
    },
    [foundHeartIds, sound, showToast],
  );

  // Triggered when the little walker physically reaches a heart
  const handleCollectHeart = useCallback(
    (heart: SecretHeartDef) => {
      if (foundHeartIds.includes(heart.id)) return;
      const next = [...foundHeartIds, heart.id];
      setFoundHeartIds(next);
      try {
        window.localStorage.setItem(HEARTS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      sound.playHeartFound();
      setWalkerCelebrateTrigger((n) => n + 1);
      setSelectedLocationId(null);
      setRecentHeartMessage({ heart, index: next.length });

      if (next.length >= SECRET_HEARTS.length) {
        showToast('All 5 hearts collected!');
        if (secretTimerRef.current) clearTimeout(secretTimerRef.current);
        secretTimerRef.current = window.setTimeout(() => {
          sound.playMidnightBell();
          setShowSecretNote(true);
        }, 2600);
      }
    },
    [foundHeartIds, sound, showToast],
  );

  const handleResetHearts = useCallback(() => {
    setFoundHeartIds([]);
    setRecentHeartMessage(null);
    setShowSecretNote(false);
    setWalkTarget(null);
    try {
      window.localStorage.removeItem(HEARTS_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    showToast('All 5 secret hearts are hidden again!');
  }, [showToast]);

  const handleSubmitWish = useCallback(
    (text: string) => {
      const entry: WishEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
        createdAt: Date.now(),
        origin: [7.6, 0, -7.6],
        color: WISH_COLORS[Math.floor(Math.random() * WISH_COLORS.length)],
      };
      sound.playWishLaunch();
      setWishes((prev) => {
        const next = [...prev.slice(-11), entry];
        try {
          window.localStorage.setItem(WISH_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
      showToast('Your wish lantern is rising into the sky');
    },
    [sound, showToast],
  );

  const startCelebrationSequence = useCallback(() => {
    if (
      celebrationPhase === 'dimming' ||
      celebrationPhase === 'countdown' ||
      celebrationPhase === 'finale'
    ) {
      return;
    }

    celebrationTimersRef.current.forEach((id) => clearTimeout(id));
    celebrationTimersRef.current = [];

    sound.unlockAudio();
    sound.playClick();
    setSelectedLocationId(null);
    setShowFinaleCard(false);
    setCelebrationPhase('dimming');

    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      celebrationTimersRef.current.push(id);
    };

    // 1. Dim lights briefly (1.4s), then start 5..4..3..2..1 countdown
    const dimLead = reducedMotion ? 600 : 1400;
    const stepMs = reducedMotion ? 650 : 1000;

    schedule(() => {
      setCelebrationPhase('countdown');
      setCountdownVal(5);
      sound.playCountdownTick(5);
    }, dimLead);

    [4, 3, 2, 1].forEach((num, idx) => {
      schedule(() => {
        setCountdownVal(num);
        sound.playCountdownTick(num);
      }, dimLead + (idx + 1) * stepMs);
    });

    // 2. Zero! Light up every building, fire the fireworks, float HAPPY NEW YEAR 2027
    const finaleAt = dimLead + 5 * stepMs;
    schedule(() => {
      setCountdownVal(null);
      setCelebrationPhase('finale');
      sound.playMidnightBell();
      // Turn all street lamps back on for the celebration!
      setLampStates((prev) => {
        const allOn: Record<string, boolean> = {};
        Object.keys(prev).forEach((k) => {
          allOn[k] = true;
        });
        return allOn;
      });
    }, finaleAt);

    // 3. Reveal personalized greeting card after fireworks bloom overhead
    schedule(() => {
      setShowFinaleCard(true);
      setCelebrationPhase('complete');
    }, finaleAt + 3400);
  }, [celebrationPhase, reducedMotion, sound]);

  const selectedLocation = useMemo(
    () => INTERACTIVE_LOCATIONS.find((l) => l.id === selectedLocationId) ?? null,
    [selectedLocationId],
  );

  // Decorative DOM stars for the loading/intro veil
  const introStars = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        id: i,
        left: `${(i * 37) % 100}%`,
        top: `${(i * 53) % 100}%`,
        size: i % 5 === 0 ? 3 : 2,
        dur: `${3 + (i % 4)}s`,
        delay: `${(i % 7) * 0.4}s`,
      })),
    [],
  );

  if (!webglOk) {
    return (
      <div className="relative flex h-screen w-screen items-center justify-center bg-gradient-to-b from-[#060918] via-[#121030] to-[#0a0f28] p-6 text-center">
        <div className="glass-panel max-w-md rounded-3xl p-8">
          <p className="text-xs tracking-[0.22em] text-[#ffd166]">
            {personalization.greeting}
          </p>
          <h1 className="font-display mt-3 text-3xl text-[#fff5da]">
            Happy New Year, {personalization.to}!
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#d7dced]">
            {personalization.customMessage}
          </p>
          <p className="mt-6 text-xs text-[#c7cde4]">
            With love, <strong className="text-[#fff5da]">{personalization.from}</strong>
          </p>
        </div>
      </div>
    );
  }

  const isIntro = phase === 'loading' || phase === 'intro-stars' || phase === 'intro-reveal' || phase === 'intro-ready';

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#060918]">
      {/* Dedicated Full-Viewport 3D Miniature City Canvas */}
      <div className="absolute inset-0">
        <CityScene
          experiencePhase={phase}
          celebrationPhase={celebrationPhase}
          selectedLocation={selectedLocationId}
          onSelectLocation={handleSelectLocation}
          lampStates={lampStates}
          onToggleLamp={handleToggleLamp}
          clockSpinTrigger={clockSpinTrigger}
          moonBurstTrigger={moonBurstTrigger}
          bakeryBurstTrigger={bakeryBurstTrigger}
          bakeryBellTrigger={bakeryBellTrigger}
          bakeryBaking={bakeryBaking}
          activePastry={activePastry}
          cafeSteamTrigger={cafeSteamTrigger}
          ferrisSpinTrigger={ferrisSpinTrigger}
          skyMood={skyMood}
          weatherMode={weatherMode}
          constellationLit={constellationLit}
          onConstellationClick={handleConstellationClick}
          waterLanterns={waterLanterns}
          onBoatClick={handleBoatClick}
          onCarHonk={handleCarHonk}
          foundHeartIds={foundHeartIds}
          onFindHeart={handleFindHeart}
          onCollectHeart={handleCollectHeart}
          walkTarget={walkTarget}
          onWalkTo={handleWalkTo}
          onClearWalkTarget={handleClearWalkTarget}
          walkerCelebrateTrigger={walkerCelebrateTrigger}
          onSelectWalker={handleSelectWalker}
          onMoonClick={handleMoonClick}
          wishes={wishes}
          reducedMotion={reducedMotion}
          isSoftwareGl={isSoftwareGl}
          onSceneReady={() => setSceneReady(true)}
          onLaunchSound={sound.playFireworkLaunch}
          onBurstSound={sound.playFireworkBurst}
        />
      </div>

      {/* Cinematic Opening Sequence */}
      <AnimatePresence>
        {isIntro && (
          <motion.div
            key="intro-veil"
            initial={{ opacity: 1 }}
            animate={{
              backgroundColor:
                phase === 'loading' || phase === 'intro-stars'
                  ? 'rgba(5, 8, 22, 0.96)'
                  : phase === 'intro-reveal'
                  ? 'rgba(5, 8, 22, 0.42)'
                  : 'rgba(5, 8, 22, 0.24)',
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-40 flex flex-col items-center justify-center p-6 text-center"
          >
            {/* Soft twinkling overlay stars during initial darkness */}
            {(phase === 'loading' || phase === 'intro-stars') && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {introStars.map((s) => (
                  <span
                    key={s.id}
                    className="star-twinkle absolute rounded-full bg-[#fff5d6]"
                    style={
                      {
                        left: s.left,
                        top: s.top,
                        width: s.size,
                        height: s.size,
                        '--twinkle-dur': s.dur,
                        '--twinkle-delay': s.delay,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>
            )}

            <div className="relative z-10 flex max-w-xl flex-col items-center">
              {phase === 'loading' && (
                <div className="flex flex-col items-center gap-4">
                  <p className="font-display text-lg tracking-[0.22em] text-[#fff4d4]">
                    A LITTLE WORLD
                  </p>
                  <div className="h-[2px] w-48 overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      className="h-full bg-gradient-to-r from-[#56e0f5] via-[#ffd166] to-[#f59bb8]"
                      initial={{ width: '0%' }}
                      animate={{ width: `${loadProgress}%` }}
                      transition={{ duration: 0.2 }}
                    />
                  </div>
                </div>
              )}

              {phase === 'intro-stars' && (
                <motion.p
                  key="line-1"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
                  className="font-display text-2xl font-light tracking-wide text-[#fff4d8] sm:text-4xl"
                >
                  Somewhere in a little world...
                </motion.p>
              )}

              {(phase === 'intro-reveal' || phase === 'intro-ready') && (
                <motion.div
                  key="line-2"
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col items-center"
                >
                  <h1
                    className="font-display text-3xl font-medium text-[#fff6df] sm:text-5xl"
                    style={{
                      textWrap: 'balance',
                      textShadow: '0 4px 32px rgba(4, 6, 20, 0.85)',
                    }}
                  >
                    A new year is almost here.
                  </h1>

                  <AnimatePresence>
                    {phase === 'intro-ready' && (
                      <motion.button
                        type="button"
                        initial={{ opacity: 0, y: 14, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                        onClick={handleEnterWorld}
                        className="gold-cta mt-8 h-12 rounded-full px-8 text-xs font-semibold tracking-[0.16em] uppercase whitespace-nowrap sm:text-sm"
                      >
                        Enter the Little World
                      </motion.button>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dramatic 5..4..3..2..1 Countdown Overlay */}
      <CountdownSequence value={countdownVal} />

      {/* Minimal Interactive HUD */}
      <GreetingOverlay
        visible={phase === 'explore'}
        soundEnabled={sound.enabled}
        onToggleSound={sound.toggleSound}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        reducedMotion={reducedMotion}
        onToggleReducedMotion={() => setReducedMotion((v) => !v)}
        celebrationPhase={celebrationPhase}
        onStartCelebration={startCelebrationSequence}
        onReplayCelebration={startCelebrationSequence}
        onDismissFinale={() => setShowFinaleCard(false)}
        showFinaleCard={showFinaleCard}
        selectedLocation={selectedLocation}
        onSelectLocation={handleSelectLocation}
        personalization={personalization}
        wishes={wishes}
        onSubmitWish={handleSubmitWish}
        treatsServed={treatsServed}
        activePastry={activePastry}
        bakeryBaking={bakeryBaking}
        bakeProgress={bakeProgress}
        onServePastry={handleServePastry}
        onBakeBatch={handleBakeBatch}
        onRingBell={handleRingBell}
        activeDrink={activeDrink}
        onServeDrink={handleServeDrink}
        onSpinFerris={handleSpinFerris}
        skyMood={skyMood}
        onChangeSkyMood={(mood) => {
          setSkyMood(mood);
          showToast(
            mood === 'aurora'
              ? 'Aurora lights ripple overhead'
              : mood === 'twilight'
              ? 'Soft twilight settles over the city'
              : 'Midnight stars return',
          );
        }}
        weatherMode={weatherMode}
        onChangeWeatherMode={(mode) => {
          setWeatherMode(mode);
          showToast(
            mode === 'snow'
              ? 'Gentle snowfall drifts down'
              : mode === 'sakura'
              ? 'Sakura petals float on the breeze'
              : 'Warm fireflies twinkle above the square',
          );
        }}
        constellationLit={constellationLit}
        onLightConstellation={handleConstellationClick}
        foundHeartIds={foundHeartIds}
        recentHeartMessage={recentHeartMessage}
        onDismissHeartMessage={() => setRecentHeartMessage(null)}
        onGuideToNextHeart={handleGuideToNextHeart}
        showSecretNote={showSecretNote}
        onOpenSecretNote={() => setShowSecretNote(true)}
        onDismissSecretNote={() => setShowSecretNote(false)}
        onResetHearts={handleResetHearts}
        toastMessage={toastMessage}
        onPlayClick={sound.playClick}
      />
    </main>
  );
}

export default function App() {
  return (
    <SoundController>
      <LittleWorldApp />
    </SoundController>
  );
}
