import React from 'react';
import { motion } from 'motion/react';
import { CategoryMode } from '../types';
import { UtensilsCrossed, Coffee } from 'lucide-react';

interface CategoryToggleProps {
  mode: CategoryMode;
  onModeChange: (mode: CategoryMode) => void;
}

export const CategoryToggle: React.FC<CategoryToggleProps> = ({ mode, onModeChange }) => {
  return (
    <div className="grid grid-cols-2 gap-2 bg-white/80 p-1.5 rounded-xl border-2 border-[#1E2B22]/20 shadow-[3px_3px_0px_0px_rgba(30,43,34,0.12)]">
      <motion.button
        id="pillMess"
        type="button"
        whileTap={{ scale: 0.95 }}
        onClick={() => onModeChange('mess')}
        className={`relative flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg font-oswald font-bold text-xs sm:text-sm uppercase tracking-wider transition-colors cursor-pointer ${
          mode === 'mess' ? 'text-white' : 'text-[#20241F] hover:bg-[#EDEEE8]/80'
        }`}
      >
        {mode === 'mess' && (
          <motion.span
            layoutId="categoryActiveBg"
            transition={{ type: 'spring', stiffness: 520, damping: 28 }}
            className="absolute inset-0 bg-[#1E2B22] rounded-lg border-2 border-[#1E2B22] shadow-[2px_2px_0px_0px_rgba(232,169,58,1)]"
          />
        )}
        <span className="relative z-10 flex items-center gap-2">
          <motion.span
            animate={mode === 'mess' ? { rotate: [0, -16, 10, 0], scale: [1, 1.2, 1] } : { rotate: 0, scale: 1 }}
            transition={{ duration: 0.4 }}
          >
            <UtensilsCrossed className={`w-3.5 h-3.5 ${mode === 'mess' ? 'text-[#E8A93A]' : 'text-[#41573F]'}`} />
          </motion.span>
          <span>Mess Menu</span>
        </span>
      </motion.button>

      <motion.button
        id="pillCanteen"
        type="button"
        whileTap={{ scale: 0.95 }}
        onClick={() => onModeChange('canteen')}
        className={`relative flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg font-oswald font-bold text-xs sm:text-sm uppercase tracking-wider transition-colors cursor-pointer ${
          mode === 'canteen' ? 'text-white' : 'text-[#20241F] hover:bg-[#EDEEE8]/80'
        }`}
      >
        {mode === 'canteen' && (
          <motion.span
            layoutId="categoryActiveBg"
            transition={{ type: 'spring', stiffness: 520, damping: 28 }}
            className="absolute inset-0 bg-[#1E2B22] rounded-lg border-2 border-[#1E2B22] shadow-[2px_2px_0px_0px_rgba(232,169,58,1)]"
          />
        )}
        <span className="relative z-10 flex items-center gap-2">
          <motion.span
            animate={mode === 'canteen' ? { rotate: [0, -16, 10, 0], scale: [1, 1.2, 1] } : { rotate: 0, scale: 1 }}
            transition={{ duration: 0.4 }}
          >
            <Coffee className={`w-3.5 h-3.5 ${mode === 'canteen' ? 'text-[#E8A93A]' : 'text-[#41573F]'}`} />
          </motion.span>
          <span>Canteen</span>
        </span>
      </motion.button>
    </div>
  );
};
