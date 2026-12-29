import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Clock, Utensils, Coffee } from 'lucide-react';
import { CategoryMode, DayKey, MealType } from '../types';
import { CANTEEN_CATEGORIES, CANTEEN_ITEMS, MEAL_META, MENU } from '../data/menuData';

interface ItemCardProps {
  mode: CategoryMode;
  selectedDay: DayKey;
  selectedMeal: MealType;
}

export const ItemCard: React.FC<ItemCardProps> = ({ mode, selectedDay, selectedMeal }) => {
  const isMess = mode === 'mess';
  const [canteenFilter, setCanteenFilter] = useState<'all' | 'tiffin' | 'meals'>('all');

  const label = isMess
    ? `${MENU[selectedDay].label} ${MEAL_META[selectedMeal].label}`
    : 'Canteen Menu';
  const items = isMess ? MENU[selectedDay][selectedMeal] : CANTEEN_ITEMS;
  const timing = isMess ? MEAL_META[selectedMeal].time : 'Open 12:00 PM - 01:10 PM';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono-plex text-xs uppercase tracking-widest text-[#585B52] font-bold flex items-center gap-1.5">
          <motion.span
            animate={{ rotate: [0, 18, -18, 0], scale: [1, 1.15, 1] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#E8A93A]" />
          </motion.span>
          <span>Menu Schedule: {label}</span>
        </span>
        <span className="font-mono-plex text-[11px] text-[#585B52] bg-white border border-[#C9CDC5] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-medium">
          <Clock className="w-3 h-3 text-[#41573F]" />
          {timing}
        </span>
      </div>

      <AnimatePresence mode="wait">
        {isMess ? (
          <motion.div
            key={`${selectedDay}-${selectedMeal}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-wrap gap-2"
          >
            {items.map((item, idx) => (
              <motion.span
                key={`${selectedDay}-${selectedMeal}-${item}`}
                initial={{ opacity: 0, scale: 0.72, y: 10 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  y: [0, -3, 0]
                }}
                transition={{
                  opacity: { delay: idx * 0.045, duration: 0.25 },
                  scale: { delay: idx * 0.045, type: 'spring', stiffness: 420, damping: 20 },
                  y: {
                    delay: idx * 0.18,
                    duration: 2.6 + (idx % 3) * 0.4,
                    repeat: Infinity,
                    ease: 'easeInOut'
                  }
                }}
                whileHover={{
                  y: -6,
                  scale: 1.09,
                  rotate: idx % 2 === 0 ? -2.5 : 2.5,
                  boxShadow: '3px 3px 0px 0px rgba(30,43,34,1)'
                }}
                whileTap={{ scale: 0.94 }}
                className="px-3.5 py-1.5 bg-[#EDEEE8] border border-[#C9CDC5] hover:border-[#1E2B22] hover:bg-[#FEF8EB] rounded-full text-xs font-semibold text-[#20241F] transition-colors cursor-default"
              >
                {item}
              </motion.span>
            ))}
          </motion.div>
        ) : (
          <motion.div
            key={`canteen-${canteenFilter}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-3"
          >
            {/* Canteen category toggle chips */}
            <div className="flex items-center gap-1.5 border-b border-[#C9CDC5]/60 pb-2">
              {(['all', 'tiffin', 'meals'] as const).map((filterKey) => {
                const isActive = canteenFilter === filterKey;
                return (
                  <button
                    key={filterKey}
                    type="button"
                    onClick={() => setCanteenFilter(filterKey)}
                    className={`relative inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono-plex text-[11px] font-bold transition-colors cursor-pointer ${
                      isActive ? 'text-white' : 'bg-[#EDEEE8] text-[#585B52] hover:text-[#1E2B22]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="canteenFilterBg"
                        transition={{ type: 'spring', stiffness: 480, damping: 28 }}
                        className="absolute inset-0 bg-[#1E2B22] rounded-lg shadow-xs"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1">
                      {filterKey === 'tiffin' && <Coffee className="w-3 h-3 text-[#E8A93A]" />}
                      {filterKey === 'meals' && <Utensils className="w-3 h-3 text-[#E8A93A]" />}
                      <span>
                        {filterKey === 'all'
                          ? `All Items (${CANTEEN_ITEMS.length})`
                          : filterKey === 'tiffin'
                          ? 'Tiffin'
                          : 'Meals & Specials'}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Categorized List */}
            {CANTEEN_CATEGORIES.filter(
              (cat) => canteenFilter === 'all' || cat.id === canteenFilter
            ).map((category) => (
              <div key={category.id} className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-oswald font-bold text-xs uppercase tracking-wider text-[#1E2B22] bg-[#E8A93A]/20 border border-[#E8A93A]/60 px-2 py-0.5 rounded">
                    {category.name}
                  </span>
                  <div className="flex-1 h-px bg-[#1E2B22]/10" />
                </div>
                <div className="flex flex-wrap gap-2">
                  {category.items.map((item, idx) => (
                    <motion.span
                      key={item}
                      initial={{ opacity: 0, scale: 0.78, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ delay: idx * 0.035, type: 'spring', stiffness: 420, damping: 20 }}
                      whileHover={{
                        y: -3,
                        scale: 1.06,
                        rotate: idx % 2 === 0 ? -1.5 : 1.5,
                        boxShadow: '2px 2px 0px 0px rgba(30,43,34,1)'
                      }}
                      className="px-3 py-1 bg-[#EDEEE8] border border-[#C9CDC5] hover:border-[#1E2B22] hover:bg-[#FEF8EB] rounded-full text-xs font-semibold text-[#20241F] transition-colors cursor-default"
                    >
                      {item}
                    </motion.span>
                  ))}
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
