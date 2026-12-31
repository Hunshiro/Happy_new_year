import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  X,
  Send,
  Sparkles,
  RotateCcw,
  EyeOff,
  Eye,
  Bell,
  Heart,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Coffee,
  Star,
  Footprints,
} from 'lucide-react';
import {
  CelebrationPhase,
  DrinkId,
  LocationDefinition,
  LocationId,
  PastryId,
  PersonalizationConfig,
  SecretHeartDef,
  SkyMood,
  WeatherMode,
  WishEntry,
} from '../types/city';
import { SECRET_HEARTS } from '../scene/cityLayout';

interface GreetingOverlayProps {
  visible: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  celebrationPhase: CelebrationPhase;
  onStartCelebration: () => void;
  onReplayCelebration: () => void;
  onDismissFinale: () => void;
  showFinaleCard: boolean;
  selectedLocation: LocationDefinition | null;
  onSelectLocation: (id: LocationId | null) => void;
  personalization: PersonalizationConfig;
  wishes: WishEntry[];
  onSubmitWish: (text: string) => void;
  treatsServed: number;
  activePastry: PastryId;
  bakeryBaking: boolean;
  bakeProgress: number;
  onServePastry: (id: PastryId, name: string, note: string) => void;
  onBakeBatch: () => void;
  onRingBell: () => void;
  activeDrink: DrinkId;
  onServeDrink: (id: DrinkId, label: string, note: string) => void;
  onSpinFerris: () => void;
  skyMood: SkyMood;
  onChangeSkyMood: (mood: SkyMood) => void;
  weatherMode: WeatherMode;
  onChangeWeatherMode: (mode: WeatherMode) => void;
  constellationLit: boolean;
  onLightConstellation: () => void;
  foundHeartIds: string[];
  recentHeartMessage: { heart: SecretHeartDef; index: number } | null;
  onDismissHeartMessage: () => void;
  onGuideToNextHeart: () => void;
  showSecretNote: boolean;
  onOpenSecretNote: () => void;
  onDismissSecretNote: () => void;
  onResetHearts: () => void;
  toastMessage: string | null;
  onPlayClick: () => void;
}

const BAKERY_MENU: { id: PastryId; label: string; note: string }[] = [
  { id: 'strawberry-cake', label: 'Strawberry Cake', note: 'Sweetest slice in town, reserved just for Vaishnavee.' },
  { id: 'croissant', label: 'Butter Croissant', note: 'Warm, golden, and comforting — like your smile.' },
  { id: 'macaron', label: 'Rose Macaron', note: 'A little bite of happiness for your best year yet.' },
  { id: 'cupcake', label: 'Choco Cupcake', note: 'Extra sprinkles, extra love, straight from the oven.' },
];

const CAFE_DRINKS: { id: DrinkId; label: string; note: string }[] = [
  { id: 'hot-chocolate', label: 'Hot Chocolate', note: 'Rich, warm, and topped with marshmallows — just for cozy evenings.' },
  { id: 'rose-latte', label: 'Rose Latte', note: 'Soft floral foam with a little extra sweetness for Vaishnavee.' },
  { id: 'matcha-cloud', label: 'Matcha Cloud', note: 'Light, calm, and dreaming about our next little adventure.' },
];

const CAFE_MEMORIES: { title: string; text: string }[] = [
  {
    title: 'First Long Laugh',
    text: 'I still think about how effortlessly time disappears whenever you start laughing.',
  },
  {
    title: 'Quiet Conversations',
    text: 'My favorite nights are simply talking about everything and nothing with you.',
  },
  {
    title: 'The Little Details',
    text: 'The way you notice small joyful things makes the whole world feel brighter.',
  },
  {
    title: 'Here’s to 2027',
    text: 'More coffee dates, softer mornings, louder laughter, and endless memories together.',
  },
];

const SKY_OPTIONS: { id: SkyMood; label: string }[] = [
  { id: 'midnight', label: 'Midnight' },
  { id: 'twilight', label: 'Twilight' },
  { id: 'aurora', label: 'Aurora' },
];

const WEATHER_OPTIONS: { id: WeatherMode; label: string }[] = [
  { id: 'fireflies', label: 'Fireflies' },
  { id: 'snow', label: 'Snow' },
  { id: 'sakura', label: 'Sakura' },
];

export function GreetingOverlay({
  visible,
  soundEnabled,
  onToggleSound,
  isFullscreen,
  onToggleFullscreen,
  reducedMotion,
  onToggleReducedMotion,
  celebrationPhase,
  onStartCelebration,
  onReplayCelebration,
  onDismissFinale,
  showFinaleCard,
  selectedLocation,
  onSelectLocation,
  personalization,
  wishes,
  onSubmitWish,
  treatsServed,
  activePastry,
  bakeryBaking,
  bakeProgress,
  onServePastry,
  onBakeBatch,
  onRingBell,
  activeDrink,
  onServeDrink,
  onSpinFerris,
  skyMood,
  onChangeSkyMood,
  weatherMode,
  onChangeWeatherMode,
  constellationLit,
  onLightConstellation,
  foundHeartIds,
  recentHeartMessage,
  onDismissHeartMessage,
  onGuideToNextHeart,
  showSecretNote,
  onOpenSecretNote,
  onDismissSecretNote,
  onResetHearts,
  toastMessage,
  onPlayClick,
}: GreetingOverlayProps) {
  const [wishText, setWishText] = useState('');
  const [memoryIndex, setMemoryIndex] = useState(0);
  const [showAtmosphere, setShowAtmosphere] = useState(false);
  const [showHints, setShowHints] = useState(false);

  if (!visible) return null;

  const isCelebrating =
    celebrationPhase === 'dimming' ||
    celebrationPhase === 'countdown' ||
    celebrationPhase === 'finale';

  const foundCount = foundHeartIds.length;
  const totalHearts = SECRET_HEARTS.length;
  const allFound = foundCount >= totalHearts;

  const handleWishSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = wishText.trim().slice(0, 140);
    if (!cleaned) return;
    onSubmitWish(cleaned);
    setWishText('');
  };

  const currentMemory = CAFE_MEMORIES[memoryIndex];
  const nextMissingHeart = SECRET_HEARTS.find((h) => !foundHeartIds.includes(h.id));

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Row: Minimal Logo + Quiet Heart Counter (left) & Utility Actions (right) */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex flex-col items-start gap-2">
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              onSelectLocation(null);
            }}
            className="text-left transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffd166]"
          >
            <span className="font-display text-sm tracking-[0.22em] text-[#fff4d6] sm:text-base whitespace-nowrap">
              A LITTLE WORLD
            </span>
          </button>

          {/* Compact Heart Scavenger Hunt Counter + Walk to Heart trigger */}
          <div className="relative flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                if (allFound) {
                  onOpenSecretNote();
                } else {
                  setShowHints((v) => !v);
                  setShowAtmosphere(false);
                }
              }}
              className="glass-btn flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[#ffe6ee]"
              title={allFound ? 'Open secret note' : 'Hidden hearts scavenger hunt'}
            >
              <Heart
                className="h-3.5 w-3.5 text-[#ff6b9d]"
                fill={foundCount > 0 ? '#ff6b9d' : 'transparent'}
              />
              <span className="tabular-nums">
                {allFound ? 'Secret Note Ready' : `${foundCount}/${totalHearts} Hearts`}
              </span>
            </button>

            {!allFound && (
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  onGuideToNextHeart();
                }}
                className="glass-btn flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[#ffe5a3]"
                title="Walk to the next glowing heart"
              >
                <Footprints className="h-3.5 w-3.5 text-[#ffd166]" />
                <span>Walk</span>
              </button>
            )}

            <AnimatePresence>
              {showHints && !allFound && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  className="glass-panel absolute left-0 top-10 z-40 w-60 rounded-2xl p-3.5 text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#ffe5a3]">
                      Hidden Hearts ({foundCount}/{totalHearts})
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowHints(false)}
                      aria-label="Close hints"
                      className="text-[#b8bfd9] hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#dfe4f5]">
                    Move the little walker with WASD/arrows, tap the ground, or tap a heart to walk over and collect its message.
                  </p>
                  {nextMissingHeart && (
                    <p className="mt-2 text-xs italic text-[#f7b2ca]">
                      Hint: {nextMissingHeart.hint}.
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      setShowHints(false);
                      onGuideToNextHeart();
                    }}
                    className="gold-cta mt-2.5 flex h-8 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold"
                  >
                    <Footprints className="h-3.5 w-3.5" />
                    <span>Walk to Next Heart</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Top-right compact utility icons + Sky/Weather popover */}
        <div className="pointer-events-auto relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              setShowAtmosphere((v) => !v);
              setShowHints(false);
            }}
            aria-label="Sky and weather settings"
            title="Sky & Weather"
            className="glass-btn flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#f7eed4] focus-visible:outline-2 focus-visible:outline-[#ffd166]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#ffd166]" />
            <span className="hidden sm:inline">Sky</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleSound();
            }}
            aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            title={soundEnabled ? 'Mute music' : 'Play music'}
            className="glass-btn flex h-10 w-10 items-center justify-center rounded-full text-[#f7eed4] focus-visible:outline-2 focus-visible:outline-[#ffd166]"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4 text-[#ffd166]" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              onPlayClick();
              onToggleReducedMotion();
            }}
            aria-label={reducedMotion ? 'Enable animations' : 'Reduce motion'}
            title={reducedMotion ? 'Full motion' : 'Reduce motion'}
            className="glass-btn flex h-10 w-10 items-center justify-center rounded-full text-[#f7eed4] focus-visible:outline-2 focus-visible:outline-[#ffd166]"
          >
            {reducedMotion ? <EyeOff className="h-4 w-4 text-[#56e0f5]" /> : <Eye className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              onPlayClick();
              onToggleFullscreen();
            }}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            className="glass-btn hidden h-10 w-10 items-center justify-center rounded-full text-[#f7eed4] sm:flex focus-visible:outline-2 focus-visible:outline-[#ffd166]"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          <AnimatePresence>
            {showAtmosphere && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ duration: 0.2 }}
                className="glass-panel absolute right-0 top-12 z-40 w-64 rounded-2xl p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#ffe5a3]">
                    Sky & Atmosphere
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAtmosphere(false)}
                    aria-label="Close atmosphere menu"
                    className="text-[#b8bfd9] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="mt-3 text-[11px] uppercase tracking-wider text-[#b6bdd8]">
                  Sky Mood
                </p>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {SKY_OPTIONS.map((opt) => {
                    const active = skyMood === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          onPlayClick();
                          onChangeSkyMood(opt.id);
                        }}
                        className="rounded-lg px-2 py-1.5 text-xs font-medium transition-all"
                        style={{
                          background: active
                            ? 'rgba(255, 209, 102, 0.22)'
                            : 'rgba(14, 18, 42, 0.72)',
                          border: active
                            ? '1px solid rgba(255, 209, 102, 0.72)'
                            : '1px solid rgba(255, 232, 185, 0.14)',
                          color: active ? '#fff7e0' : '#d5dbf0',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <p className="mt-3 text-[11px] uppercase tracking-wider text-[#b6bdd8]">
                  Weather
                </p>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {WEATHER_OPTIONS.map((opt) => {
                    const active = weatherMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          onPlayClick();
                          onChangeWeatherMode(opt.id);
                        }}
                        className="rounded-lg px-2 py-1.5 text-xs font-medium transition-all"
                        style={{
                          background: active
                            ? 'rgba(245, 155, 184, 0.22)'
                            : 'rgba(14, 18, 42, 0.72)',
                          border: active
                            ? '1px solid rgba(245, 155, 184, 0.72)'
                            : '1px solid rgba(255, 232, 185, 0.14)',
                          color: active ? '#fff7fb' : '#d5dbf0',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onLightConstellation();
                  }}
                  className="mt-3.5 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-medium transition-all"
                  style={{
                    background: constellationLit
                      ? 'rgba(255, 209, 102, 0.2)'
                      : 'rgba(255, 209, 102, 0.12)',
                    border: '1px solid rgba(255, 209, 102, 0.45)',
                    color: '#fff4d4',
                  }}
                >
                  <Star className="h-3.5 w-3.5 text-[#ffd166]" fill={constellationLit ? '#ffd166' : 'transparent'} />
                  <span>{constellationLit ? 'V & P Shining in Sky' : 'Light V & P Constellation'}</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Subtle Transient Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="pointer-events-none fixed left-1/2 top-18 z-30 max-w-[calc(100%-2rem)] -translate-x-1/2 truncate rounded-full px-4 py-2 text-xs font-medium text-[#fff4d4]"
            style={{
              background: 'rgba(13, 18, 44, 0.88)',
              border: '1px solid rgba(255, 214, 120, 0.28)',
              boxShadow: '0 10px 26px rgba(2, 4, 14, 0.5)',
            }}
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Location Glassmorphism Card */}
      <AnimatePresence>
        {selectedLocation && !showFinaleCard && !showSecretNote && celebrationPhase !== 'countdown' && (
          <motion.div
            key={selectedLocation.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="glass-panel pointer-events-auto fixed bottom-22 left-4 right-4 z-30 max-w-sm rounded-2xl p-5 sm:bottom-20 sm:left-6 sm:right-auto"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#c7cce3]">{selectedLocation.subtitle}</p>
                <h2 className="font-display mt-0.5 text-xl font-medium text-[#fff5da]">
                  {selectedLocation.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  onSelectLocation(null);
                }}
                aria-label="Close card"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#c9cee6] transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#e6e9f5]">
              “{selectedLocation.message}”
            </p>

            {/* The Memory Cafe: Cozy Drinks + Sweet Memory Flipper */}
            {selectedLocation.id === 'memory-cafe' && (
              <div className="mt-4 border-t border-white/10 pt-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#ffe5a3]">
                  <Coffee className="h-3.5 w-3.5 text-[#f59bb8]" />
                  <span>Order a warm cup</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {CAFE_DRINKS.map((d) => {
                    const isActive = activeDrink === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => onServeDrink(d.id, d.label, d.note)}
                        className="rounded-xl px-2 py-1.5 text-[11px] font-medium leading-tight transition-all active:scale-95"
                        style={{
                          background: isActive
                            ? 'rgba(245, 155, 184, 0.22)'
                            : 'rgba(14, 18, 42, 0.78)',
                          border: isActive
                            ? '1px solid rgba(245, 155, 184, 0.72)'
                            : '1px solid rgba(255, 232, 185, 0.16)',
                          color: isActive ? '#fff7fb' : '#e6e9f5',
                        }}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>

                {/* Sweet Memory Note Flipper */}
                <div
                  className="mt-3 rounded-xl p-3"
                  style={{
                    background: 'rgba(11, 15, 36, 0.65)',
                    border: '1px solid rgba(255, 214, 120, 0.16)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#ffe5a3]">
                      {currentMemory.title}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Previous memory"
                        onClick={() => {
                          onPlayClick();
                          setMemoryIndex((i) => (i - 1 + CAFE_MEMORIES.length) % CAFE_MEMORIES.length);
                        }}
                        className="flex h-6 w-6 items-center justify-center rounded-full text-[#d0d6ec] hover:bg-white/10 hover:text-white"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <span className="text-[10px] text-[#aeb6d6] tabular-nums">
                        {memoryIndex + 1}/{CAFE_MEMORIES.length}
                      </span>
                      <button
                        type="button"
                        aria-label="Next memory"
                        onClick={() => {
                          onPlayClick();
                          setMemoryIndex((i) => (i + 1) % CAFE_MEMORIES.length);
                        }}
                        className="flex h-6 w-6 items-center justify-center rounded-full text-[#d0d6ec] hover:bg-white/10 hover:text-white"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={memoryIndex}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2 }}
                      className="mt-1.5 text-xs italic leading-relaxed text-[#f7cad9]"
                    >
                      “{currentMemory.text}”
                    </motion.p>
                  </AnimatePresence>
                </div>
              </div>
            )}

            {/* Starlight Ferris Wheel: Spin Boost */}
            {selectedLocation.id === 'ferris-wheel' && (
              <div className="mt-4 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={onSpinFerris}
                  className="gold-cta flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Spin Faster</span>
                </button>
              </div>
            )}

            {/* Special interactive composer at The Wish Station */}
            {selectedLocation.id === 'wish-station' && (
              <div className="mt-4 border-t border-white/10 pt-4">
                <form onSubmit={handleWishSubmit} className="space-y-2.5">
                  <label
                    htmlFor="wish-input"
                    className="block text-xs font-medium text-[#ffe5a3]"
                  >
                    Write a wish for 2027
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="wish-input"
                      type="text"
                      maxLength={140}
                      value={wishText}
                      onChange={(e) => setWishText(e.target.value)}
                      placeholder="Peace, courage, a new journey..."
                      className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#090d22]/90 px-3 py-2 text-sm text-[#fff6e0] placeholder:text-[#7c83a6] focus:border-[#ffd166]/65 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!wishText.trim()}
                      className="gold-cta flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Release</span>
                    </button>
                  </div>
                </form>

                {wishes.length > 0 && (
                  <div className="subtle-scroll mt-3 max-h-24 space-y-1.5 overflow-y-auto pr-1">
                    {wishes
                      .slice()
                      .reverse()
                      .slice(0, 4)
                      .map((w) => (
                        <div
                          key={w.id}
                          className="text-xs leading-snug text-[#cdd3ea]"
                        >
                          <span className="text-[#ffd166]">✦</span> {w.text}
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* Special interactive pastry counter at Vaishnavee's Bakery */}
            {selectedLocation.id === 'bakery' && (
              <div className="mt-4 border-t border-white/10 pt-4">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#ffe5a3]">
                    Display pedestal · Pick a treat
                  </span>
                  <span className="text-xs text-[#c7cce3] tabular-nums">
                    {treatsServed} served
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {BAKERY_MENU.map((item) => {
                    const isActive = activePastry === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onServePastry(item.id, item.label, item.note)}
                        className="rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-all duration-150 active:scale-95"
                        style={{
                          background: isActive
                            ? 'rgba(255, 207, 110, 0.2)'
                            : 'rgba(14, 18, 42, 0.78)',
                          border: isActive
                            ? '1px solid rgba(255, 209, 102, 0.72)'
                            : '1px solid rgba(255, 232, 185, 0.16)',
                          color: isActive ? '#fff7e0' : '#e6e9f5',
                        }}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {/* Animated sweet note for the currently featured pastry */}
                <AnimatePresence mode="wait">
                  <motion.p
                    key={activePastry}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="mt-2.5 text-xs italic leading-relaxed text-[#f7c8d8]"
                  >
                    {BAKERY_MENU.find((m) => m.id === activePastry)?.note}
                  </motion.p>
                </AnimatePresence>

                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={bakeryBaking}
                    onClick={onBakeBatch}
                    className="gold-cta relative flex h-9 flex-1 items-center justify-center gap-1.5 overflow-hidden rounded-xl text-xs font-semibold"
                  >
                    {bakeryBaking && (
                      <span
                        className="pointer-events-none absolute inset-y-0 left-0 bg-white/30 transition-all duration-100"
                        style={{ width: `${bakeProgress}%` }}
                      />
                    )}
                    <Sparkles className="relative h-3.5 w-3.5" />
                    <span className="relative">
                      {bakeryBaking ? `Baking ${bakeProgress}%` : 'Bake a Fresh Batch'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onRingBell}
                    aria-label="Ring bakery door bell"
                    title="Ring shop bell"
                    className="glass-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#ffe5a3]"
                  >
                    <Bell className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collected Heart Message Card */}
      <AnimatePresence>
        {recentHeartMessage && !showSecretNote && !showFinaleCard && (
          <motion.div
            key={recentHeartMessage.heart.id}
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.95 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="glass-panel pointer-events-auto fixed bottom-22 left-1/2 z-30 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-2xl p-5 text-center sm:bottom-20"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#ff9ec0]">
                <Heart className="h-3.5 w-3.5 text-[#ff6b9d]" fill="#ff6b9d" />
                <span>Heart {recentHeartMessage.index}/{totalHearts} Collected</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  onDismissHeartMessage();
                }}
                aria-label="Close heart message"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[#c9cee6] hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-2.5 font-display text-base italic leading-relaxed text-[#fff5da]">
              “{recentHeartMessage.heart.note}”
            </p>
            <p className="mt-1.5 text-[11px] text-[#f7b2ca]">
              — from Prabhanshu
            </p>
            {recentHeartMessage.index < totalHearts ? (
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  onDismissHeartMessage();
                  onGuideToNextHeart();
                }}
                className="gold-cta mt-3.5 inline-flex h-8 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold"
              >
                <Footprints className="h-3.5 w-3.5" />
                <span>Walk to Next Heart</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  onDismissHeartMessage();
                  onOpenSecretNote();
                }}
                className="gold-cta mt-3.5 inline-flex h-8 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Open Secret Note</span>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Secret Bonus Love Note Modal (Unlocked when all 5 hearts are found) */}
      <AnimatePresence>
        {showSecretNote && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-5"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.94 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="glass-panel w-full max-w-md rounded-3xl px-6 py-6 text-center sm:px-8"
            >
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#ff6b9d]/20 text-[#ff85b0]">
                <Heart className="h-5 w-5" fill="#ff6b9d" />
              </div>
              <p className="mt-3 text-xs uppercase tracking-[0.2em] text-[#ffd166]">
                You found all 5 hearts
              </p>
              <h2 className="font-display mt-1.5 text-2xl font-medium text-[#fff6df]">
                A Secret Note for Vaishnavee
              </h2>
              <p className="mt-3.5 text-sm leading-relaxed text-[#e6e9f7]">
                If you explored every little corner of this city just to find these hearts, thank you for always bringing curiosity and warmth into my world. No matter how many years pass, you will always be my favorite person, my safest smile, and the best part of every new beginning.
              </p>
              <p className="mt-3 font-display text-sm italic text-[#f8c4d6]">
                Always yours, Prabhanshu
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    onDismissSecretNote();
                  }}
                  className="gold-cta rounded-full px-5 py-2 text-xs font-semibold whitespace-nowrap"
                >
                  Keep Exploring
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    onResetHearts();
                  }}
                  className="glass-btn rounded-full px-4 py-2 text-xs font-medium text-[#f7eed4] whitespace-nowrap"
                >
                  Hide Hearts Again
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grand Finale Personalized Greeting Card */}
      <AnimatePresence>
        {showFinaleCard && (
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="glass-panel pointer-events-auto fixed bottom-6 left-1/2 z-30 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-3xl px-6 py-6 text-center sm:bottom-8 sm:px-8"
          >
            <p className="text-xs tracking-[0.2em] text-[#ffd166]">
              {personalization.greeting}
            </p>
            <h2
              className="font-display mt-2 text-2xl font-medium text-[#fff6df] sm:text-3xl"
              style={{ textWrap: 'balance' }}
            >
              Happy New Year, {personalization.to}!
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#e4e8f7]">
              {personalization.customMessage}
            </p>
            <p className="mt-3 font-display text-sm italic text-[#ffe29e]">
              A new year. A new chapter. A million possibilities.
            </p>
            <div className="mt-4 border-t border-white/10 pt-3.5 text-xs text-[#cfd4ea]">
              <span>With all my love,</span>
              <span className="ml-1.5 font-semibold text-[#fff5da]">
                {personalization.from}
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  onDismissFinale();
                }}
                className="gold-cta rounded-full px-5 py-2 text-xs font-semibold whitespace-nowrap"
              >
                Watch Fireworks
              </button>
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  onReplayCelebration();
                }}
                className="glass-btn rounded-full px-4 py-2 text-xs font-medium text-[#f7eed4] whitespace-nowrap"
              >
                Celebrate Again
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Row: Subtle Hint (center) & Golden Celebration Button (right) */}
      {!showFinaleCard && (
        <div className="relative flex flex-col items-center justify-end gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="hidden w-40 sm:block" />

          <p className="pointer-events-none text-center text-xs tracking-wide text-[#cfd4e8]/80">
            WASD / Arrows or tap ground to walk · Find all 5 hearts
          </p>

          <div className="pointer-events-auto flex items-center gap-2">
            {celebrationPhase === 'complete' ? (
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  onReplayCelebration();
                }}
                className="gold-cta flex h-11 items-center gap-2 rounded-full px-5 text-xs font-semibold tracking-wide whitespace-nowrap sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Celebrate Again</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isCelebrating}
                onClick={onStartCelebration}
                className="gold-cta flex h-11 items-center gap-2 rounded-full px-5 text-xs font-semibold tracking-wide whitespace-nowrap sm:text-sm"
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  {isCelebrating ? 'Making Magic...' : 'Make the Magic Happen'}
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

