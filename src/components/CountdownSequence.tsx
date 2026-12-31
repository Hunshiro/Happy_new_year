import { AnimatePresence, motion } from 'framer-motion';

interface CountdownSequenceProps {
  value: number | null;
}

export function CountdownSequence({ value }: CountdownSequenceProps) {
  return (
    <AnimatePresence mode="wait">
      {value !== null && value > 0 && (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
          {/* Expanding hairline golden shockwave ring */}
          <motion.div
            key={`ring-${value}`}
            initial={{ scale: 0.4, opacity: 0.78 }}
            animate={{ scale: 2.35, opacity: 0 }}
            transition={{ duration: 0.92, ease: [0.16, 1, 0.3, 1] }}
            className="absolute h-48 w-48 rounded-full border border-[#ffd166]/80"
            style={{ boxShadow: '0 0 40px rgba(255, 209, 102, 0.35)' }}
          />
          <motion.div
            key={`num-${value}`}
            initial={{ scale: 1.5, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.65, opacity: 0, y: -16 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="font-display font-semibold tabular-nums text-[#fff3cc]"
            style={{
              fontSize: 'clamp(5.5rem, 16vw, 11rem)',
              lineHeight: 1,
              textShadow:
                '0 0 48px rgba(255, 209, 102, 0.85), 0 0 96px rgba(245, 155, 184, 0.4)',
            }}
          >
            {value}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
