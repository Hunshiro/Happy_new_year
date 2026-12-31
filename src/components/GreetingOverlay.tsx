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
} from 'lucide-react';
import {
  CelebrationPhase,
  LocationDefinition,
  LocationId,
  PersonalizationConfig,
  WishEntry,
} from '../types/city';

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
  toastMessage: string | null;
  onPlayClick: () => void;
}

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
  toastMessage,
  onPlayClick,
}: GreetingOverlayProps) {
  const [wishText, setWishText] = useState('');

  if (!visible) return null;

  const isCelebrating =
    celebrationPhase === 'dimming' ||
    celebrationPhase === 'countdown' ||
    celebrationPhase === 'finale';

  const handleWishSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = wishText.trim().slice(0, 140);
    if (!cleaned) return;
    onSubmitWish(cleaned);
    setWishText('');
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Row: Minimal Logo (left) & Utility Actions (right) */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto">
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
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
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
        </div>
      </div>

      {/* Subtle Transient Toast (Moon click, lamp toggle, wish sent) */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="pointer-events-none fixed left-1/2 top-18 z-30 -translate-x-1/2 rounded-full px-4 py-2 text-xs font-medium text-[#fff4d4]"
            style={{
              background: 'rgba(13, 18, 44, 0.86)',
              border: '1px solid rgba(255, 214, 120, 0.28)',
              boxShadow: '0 10px 26px rgba(2, 4, 14, 0.5)',
            }}
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Location Glassmorphism Card (Floating lower-left so 3D center stays open) */}
      <AnimatePresence>
        {selectedLocation && !showFinaleCard && celebrationPhase !== 'countdown' && (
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
            Drag to explore · Click to discover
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
