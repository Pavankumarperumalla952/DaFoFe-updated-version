import React from 'react';
import { Clock, RefreshCw, Coffee, Sun, Cookie, Moon, Sparkles, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CategoryMode, DayKey, MealType } from '../types';
import { MEAL_META, MENU } from '../data/menuData';

interface HeaderProps {
  currentMeal: MealType;
  todayKey: DayKey;
  onQuickJumpToNow: () => void;
  mode: CategoryMode;
  selectedDay: DayKey;
  selectedMeal: MealType;
  timeUntilRefresh?: string;
}

const LOGO_LETTERS = ['D', 'a', 'F', 'o', 'F', 'e'];

const HERO_FLOATING_ICONS = [
  { Icon: Coffee, top: '16%', right: '8%', delay: 0, dur: 4.5, size: 'w-7 h-7' },
  { Icon: Sun, top: '58%', right: '18%', delay: 0.6, dur: 5.5, size: 'w-8 h-8' },
  { Icon: Cookie, top: '20%', right: '26%', delay: 1.1, dur: 6.2, size: 'w-6 h-6' },
  { Icon: Moon, top: '62%', right: '5%', delay: 1.6, dur: 5.0, size: 'w-6 h-6' },
  { Icon: Sparkles, top: '14%', right: '42%', delay: 0.4, dur: 4.2, size: 'w-5 h-5' },
  { Icon: Star, top: '70%', right: '34%', delay: 1.2, dur: 5.8, size: 'w-5 h-5' }
];

export const Header: React.FC<HeaderProps> = ({
  currentMeal,
  todayKey,
  onQuickJumpToNow,
  mode,
  selectedDay,
  selectedMeal,
  timeUntilRefresh = ''
}) => {
  const isNowSelected = mode === 'mess' && selectedDay === todayKey && selectedMeal === currentMeal;
  const currentSelectionTitle =
    mode === 'mess'
      ? `${MENU[selectedDay].label} ${MEAL_META[selectedMeal].label}`
      : 'Canteen Food';

  return (
    <div className="w-full">
      {/* Top Navbar */}
      <header className="bg-[#1E2B22] border-b-4 border-[#E8A93A] px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-sm relative z-20">
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
          className="flex items-center gap-3 sm:gap-4"
        >
          {/* Letter-by-letter bouncing DaFoFe logo */}
          <motion.div
            whileHover={{ rotate: [-2, 3, -2, 0], scale: 1.08, y: -2 }}
            whileTap={{ scale: 0.92 }}
            transition={{ duration: 0.35 }}
            className="bg-[#E8A93A] text-[#1E2B22] px-3 py-1 font-oswald font-black tracking-tighter text-2xl rounded-sm shadow-[3px_3px_0px_0px_rgba(0,0,0,0.4)] cursor-default select-none animate-shimmer flex items-center"
          >
            {LOGO_LETTERS.map((ch, idx) => (
              <motion.span
                key={idx}
                initial={{ y: -18, opacity: 0, rotate: -15 }}
                animate={{ y: 0, opacity: 1, rotate: 0 }}
                transition={{
                  delay: 0.05 * idx,
                  type: 'spring',
                  stiffness: 480,
                  damping: 14
                }}
                className="inline-block"
              >
                {ch}
              </motion.span>
            ))}
          </motion.div>

          <div className="flex flex-col">
            <div className="text-[#D9DBD1] font-mono-plex text-xs tracking-widest uppercase font-semibold">
              Daily Food Feedback
            </div>
            <div className="text-[10px] font-mono-plex text-[#E8A93A] font-bold flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E8A93A] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E8A93A]"></span>
              </span>
              <span>Active</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
          className="flex items-center gap-2 sm:gap-3"
        >
          {/* 24h Auto-Refresh Status Pill */}
          <motion.div
            whileHover={{ y: -2, scale: 1.03 }}
            className="hidden md:flex items-center gap-2 bg-[#2B3A2E] border border-[#E8A93A]/40 px-3 py-1.5 rounded-lg text-xs font-mono-plex text-[#EDEEE8] shadow-[2px_2px_0px_0px_rgba(232,169,58,0.25)]"
            title="Student ratings refresh automatically every 24 hours at 00:00 midnight"
          >
            <RefreshCw className="w-3.5 h-3.5 animate-spin-slow text-[#E8A93A] shrink-0" />
            <span className="text-[11px] text-[#C9CDC5]">
              Next 24h Reset:{' '}
              <motion.span
                key={timeUntilRefresh}
                initial={{ opacity: 0.5, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="text-white font-bold inline-block"
              >
                {timeUntilRefresh || 'At Midnight'}
              </motion.span>
            </span>
          </motion.div>

          <AnimatePresence>
            {!isNowSelected && (
              <motion.button
                key="now-btn"
                initial={{ opacity: 0, scale: 0.7, x: 18, rotate: 6 }}
                animate={{ opacity: 1, scale: 1, x: 0, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.7, x: 18 }}
                whileTap={{ scale: 0.9 }}
                whileHover={{ y: -2, scale: 1.06 }}
                transition={{ type: 'spring', stiffness: 460, damping: 20 }}
                onClick={onQuickJumpToNow}
                className="group flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono-plex font-bold bg-[#2B3A2E] hover:bg-[#41573F] text-[#EDEEE8] border border-[#E8A93A]/50 rounded cursor-pointer transition-colors"
                title="Jump to today's active meal"
              >
                <Clock className="w-3.5 h-3.5 text-[#E8A93A] group-hover:rotate-45 transition-transform duration-300" />
                <span className="hidden sm:inline">Now:</span> {MEAL_META[currentMeal].label}
              </motion.button>
            )}
          </AnimatePresence>

          <motion.div
            whileHover={{ scale: 1.06 }}
            className="hidden xs:flex items-center gap-1.5 bg-[#E8A93A]/10 border border-[#E8A93A]/30 px-2.5 py-1.5 rounded"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E8A93A] opacity-60"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E8A93A]"></span>
            </span>
            <span className="font-mono-plex text-[10px] text-[#E8A93A] uppercase font-bold tracking-widest whitespace-nowrap">
              Anonymous
            </span>
          </motion.div>
        </motion.div>
      </header>

      {/* Hero Title Section with animated dot-grid, breathing glow + floating meal icons */}
      <div className="bg-[#1E2B22] hero-animated-grid text-[#EDEEE8] px-4 sm:px-8 py-7 sm:py-10 border-b-2 border-[#1E2B22]/20 relative overflow-hidden">
        {/* Warm breathing radial glow behind headline */}
        <motion.div
          aria-hidden="true"
          animate={{ scale: [1, 1.18, 1], opacity: [0.18, 0.34, 0.18] }}
          transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 left-[8%] w-[420px] h-[420px] rounded-full bg-[radial-gradient(circle,rgba(232,169,58,0.45)_0%,rgba(232,169,58,0)_68%)]"
        />

        {/* Decorative ambient floating geometric rings with orbiting node */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 right-[12%] w-44 h-44 rounded-full border-2 border-[#E8A93A]/20 animate-float-slow"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 right-[28%] w-24 h-24 rounded-xl border-2 border-[#5C8A56]/30 rotate-12 animate-float-delayed"
        />
        <motion.div
          aria-hidden="true"
          animate={{ rotate: 360 }}
          transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
          className="pointer-events-none hidden md:flex items-start justify-center absolute -left-14 top-1/2 -translate-y-1/2 w-36 h-36 border-2 border-dashed border-[#E8A93A]/25 rounded-full"
        >
          <span className="w-3 h-3 -mt-1.5 rounded-full bg-[#E8A93A] shadow-[0_0_12px_rgba(232,169,58,0.8)]" />
        </motion.div>

        {/* Floating meal icons */}
        <div aria-hidden="true" className="hidden md:block pointer-events-none">
          {HERO_FLOATING_ICONS.map(({ Icon, top, right, delay, dur, size }, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0 }}
              animate={{
                opacity: [0.16, 0.34, 0.16],
                scale: [0.95, 1.1, 0.95],
                y: [0, -14, 0],
                rotate: [-8, 10, -8]
              }}
              transition={{
                duration: dur,
                delay,
                repeat: Infinity,
                ease: 'easeInOut'
              }}
              style={{ top, right }}
              className="absolute text-[#E8A93A]"
            >
              <Icon className={size} />
            </motion.div>
          ))}
        </div>

        <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          >
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <motion.span
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 320, damping: 22 }}
                className="font-mono-plex text-[11px] font-bold text-[#E8A93A] uppercase tracking-widest"
              >
                Student Food Review
              </motion.span>
              <motion.span
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.08 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 460, damping: 18 }}
                className="bg-[#E8A93A]/20 text-[#E8A93A] border border-[#E8A93A]/40 text-[10px] font-mono-plex font-bold px-2 py-0.5 rounded animate-shimmer"
              >
                24h Daily Rating Cycle
              </motion.span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black font-oswald tracking-tight uppercase leading-none text-white">
              <motion.span
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.08, type: 'spring', stiffness: 300, damping: 22 }}
                className="inline-block"
              >
                How is
              </motion.span>{' '}
              <br className="hidden sm:inline" />
              <span className="relative inline-block overflow-hidden align-bottom pb-1">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={currentSelectionTitle}
                    initial={{ opacity: 0, y: 34, rotateX: -45, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -34, rotateX: 45, scale: 0.94 }}
                    transition={{ type: 'spring', stiffness: 340, damping: 20 }}
                    className="text-[#E8A93A] inline-block origin-bottom"
                  >
                    {currentSelectionTitle}?
                  </motion.span>
                </AnimatePresence>
                <motion.span
                  key={`underline-${currentSelectionTitle}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.16, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="block h-1.5 bg-[#E8A93A] origin-left rounded-full mt-1"
                />
              </span>
            </h1>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24, x: 14 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22, delay: 0.18 }}
            className="max-w-md space-y-2 bg-[#2B3A2E]/60 backdrop-blur-[2px] border border-[#E8A93A]/25 p-3.5 rounded-xl"
          >
            <p className="text-xs sm:text-sm text-[#EDEEE8]/90 leading-relaxed font-sans">
              Student ratings refresh fresh every 24 hours at midnight so scores always reflect today&apos;s food.
            </p>
            {timeUntilRefresh && (
              <p className="text-[11px] font-mono-plex text-[#E8A93A] font-bold flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-[#E8A93A] animate-spin-slow" />
                <span>
                  Today&apos;s cycle refreshes in:{' '}
                  <motion.span
                    key={timeUntilRefresh}
                    initial={{ scale: 1.15, color: '#FFFFFF' }}
                    animate={{ scale: 1, color: '#E8A93A' }}
                    transition={{ duration: 0.25 }}
                    className="inline-block tabular-nums"
                  >
                    {timeUntilRefresh}
                  </motion.span>
                </span>
              </p>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};
