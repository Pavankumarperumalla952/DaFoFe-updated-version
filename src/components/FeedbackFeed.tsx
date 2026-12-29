import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ThumbsUp, MessageSquare, Loader2, AlertCircle, Star } from 'lucide-react';
import { CategoryMode, DayKey, FeedbackEntry, MealType } from '../types';
import { MEAL_META, MENU } from '../data/menuData';

interface FeedbackFeedProps {
  mode: CategoryMode;
  selectedDay: DayKey;
  selectedMeal: MealType;
  entries: FeedbackEntry[];
  allEntries?: FeedbackEntry[];
  loading?: boolean;
  error?: string | null;
  onUpvote: (id: string) => void;
}

export const FeedbackFeed: React.FC<FeedbackFeedProps> = ({
  mode,
  selectedDay,
  selectedMeal,
  entries,
  allEntries,
  loading = false,
  error = null,
  onUpvote
}) => {
  const [feedScope, setFeedScope] = useState<'current' | 'all'>('current');
  const [ratingFilter, setRatingFilter] = useState<'all' | 'low' | 'high'>('all');

  // Dynamic review stats calculated from live Firestore entries
  const statsPool = allEntries ?? entries;
  const feedSummary = useMemo(() => {
    const count = statsPool.length;
    const avg =
      count > 0
        ? (statsPool.reduce((sum, e) => sum + e.rating, 0) / count).toFixed(1)
        : null;
    return { count, avg };
  }, [statsPool]);

  // Filter entries based on scope and rating
  const scopedEntries = entries.filter((entry) => {
    if (feedScope === 'current') {
      if (mode === 'mess') {
        return entry.category === 'mess' && entry.meal === selectedMeal;
      }
      return entry.category === 'canteen';
    }
    return true;
  });

  const filteredEntries = scopedEntries
    .filter((entry) => {
      if (ratingFilter === 'low') return entry.rating <= 2;
      if (ratingFilter === 'high') return entry.rating >= 4;
      return true;
    })
    .sort((a, b) => b.ts - a.ts);

  const getRatingBadge = (r: number) => {
    if (r <= 2) {
      return (
        <span className="bg-[#B5484D]/15 text-[#7E2F32] border border-[#B5484D]/30 text-[11px] font-bold px-2 py-0.5 rounded font-mono-plex">
          {r}/5 ★
        </span>
      );
    }
    if (r >= 4) {
      return (
        <span className="bg-[#5C8A56]/20 text-[#3B5E38] border border-[#5C8A56]/30 text-[11px] font-bold px-2 py-0.5 rounded font-mono-plex">
          {r}/5 ★
        </span>
      );
    }
    return (
      <span className="bg-[#E8A93A]/20 text-[#B87F1E] border border-[#E8A93A]/30 text-[11px] font-bold px-2 py-0.5 rounded font-mono-plex">
        {r}/5 ★
      </span>
    );
  };

  const formatTime = (ts: number, dateStr: string) => {
    const diffMin = Math.floor((Date.now() - ts) / (1000 * 60));
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    try {
      const d = new Date(dateStr + 'T00:00:00');
      return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    } catch {
      return dateStr;
    }
  };

  return (
    <motion.div
      whileHover={{ y: -2, boxShadow: '8px 8px 0px 0px rgba(30,43,34,1)' }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
      className="bg-white border-2 border-[#1E2B22] p-5 sm:p-6 rounded-2xl shadow-[6px_6px_0px_0px_rgba(30,43,34,1)] space-y-4"
    >
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b-2 border-[#1E2B22]/10">
        <div>
          <div className="flex items-center gap-1.5">
            <span aria-hidden="true" className="inline-flex items-end gap-[2px] h-3">
              <span className="w-[3px] h-full bg-[#5C8A56] rounded-full origin-bottom eq-bar-1" />
              <span className="w-[3px] h-full bg-[#E8A93A] rounded-full origin-bottom eq-bar-2" />
              <span className="w-[3px] h-full bg-[#5C8A56] rounded-full origin-bottom eq-bar-3" />
            </span>
            <span className="font-mono-plex text-[10px] uppercase font-bold tracking-widest text-[#585B52]">
              Live Stream
            </span>
            <span className="bg-[#E8A93A]/20 text-[#1E2B22] border border-[#E8A93A]/50 text-[9px] font-bold px-1.5 py-0.5 rounded font-mono-plex">
              24h Daily Feed
            </span>
          </div>
          <h2 className="font-oswald font-bold text-base sm:text-lg uppercase text-[#1E2B22]">
            Community Pulse
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-mono-plex text-xs">
          <div className="inline-flex bg-[#EDEEE8] rounded-lg p-0.5 border border-[#C9CDC5]">
            {(['current', 'all'] as const).map((scope) => {
              const active = feedScope === scope;
              return (
                <button
                  key={scope}
                  type="button"
                  onClick={() => setFeedScope(scope)}
                  className={`relative px-2.5 py-1 rounded text-[10px] font-bold transition-colors cursor-pointer ${
                    active ? 'text-white' : 'text-[#585B52] hover:text-[#20241F]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="feedScopeBg"
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      className="absolute inset-0 bg-[#1E2B22] rounded shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{scope === 'current' ? 'This Meal' : 'All Meals'}</span>
                </button>
              );
            })}
          </div>

          <div className="inline-flex bg-[#EDEEE8] rounded-lg p-0.5 border border-[#C9CDC5]">
            {(['all', 'low', 'high'] as const).map((rf) => {
              const active = ratingFilter === rf;
              const bg = rf === 'low' ? 'bg-[#B5484D]' : rf === 'high' ? 'bg-[#5C8A56]' : 'bg-[#1E2B22]';
              const textInactive = rf === 'low' ? 'text-[#7E2F32]' : rf === 'high' ? 'text-[#3B5E38]' : 'text-[#585B52]';
              return (
                <button
                  key={rf}
                  type="button"
                  onClick={() => setRatingFilter(rf)}
                  className={`relative px-2 py-1 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                    active ? 'text-white' : textInactive
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="ratingFilterBg"
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      className={`absolute inset-0 rounded shadow-xs ${bg}`}
                    />
                  )}
                  <span className="relative z-10 capitalize">{rf}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dynamic Reviews Summary */}
      <div className="grid grid-cols-2 gap-2">
        <motion.div
          whileHover={{ scale: 1.03, y: -1 }}
          className="bg-[#EDEEE8] border border-[#C9CDC5] rounded-xl p-2.5 flex items-center justify-between"
        >
          <span className="font-mono-plex text-[10px] uppercase font-bold text-[#585B52]">
            Avg Rating
          </span>
          <motion.span
            key={feedSummary.avg ?? 'none'}
            initial={{ scale: 1.35 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 450, damping: 20 }}
            className="font-mono-plex font-black text-sm text-[#1E2B22] inline-flex items-center gap-1"
          >
            <Star className="w-3.5 h-3.5 text-[#E8A93A] fill-[#E8A93A]" />
            <span>{feedSummary.avg ?? '—'}</span>
          </motion.span>
        </motion.div>
        <motion.div
          whileHover={{ scale: 1.03, y: -1 }}
          className="bg-[#EDEEE8] border border-[#C9CDC5] rounded-xl p-2.5 flex items-center justify-between"
        >
          <span className="font-mono-plex text-[10px] uppercase font-bold text-[#585B52]">
            Total
          </span>
          <motion.span
            key={feedSummary.count}
            initial={{ scale: 1.35 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 450, damping: 20 }}
            className="font-mono-plex font-black text-sm text-[#3B5E38]"
          >
            {feedSummary.count} Review{feedSummary.count === 1 ? '' : 's'}
          </motion.span>
        </motion.div>
      </div>

      {/* Feed List Items */}
      <div className="divide-y-2 divide-dashed divide-[#1E2B22]/10 max-h-[480px] overflow-y-auto pr-1">
        <AnimatePresence mode="popLayout">
          {loading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-8 space-y-2"
            >
              <Loader2 className="w-6 h-6 text-[#41573F] animate-spin mx-auto" />
              <p className="font-mono-plex text-xs font-bold text-[#585B52] uppercase tracking-wider">
                Loading reviews…
              </p>
            </motion.div>
          ) : error ? (
            <motion.div
              key="error"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="bg-[#F6E1E1] border-2 border-[#B5484D] rounded-xl p-4 text-center space-y-1.5"
            >
              <AlertCircle className="w-6 h-6 text-[#7E2F32] mx-auto" />
              <p className="font-mono-plex text-xs font-bold text-[#7E2F32] uppercase">
                Unable to load reviews
              </p>
              <p className="text-xs text-[#7E2F32]/90 break-words">{error}</p>
            </motion.div>
          ) : filteredEntries.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-center py-8"
            >
              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                className="inline-block"
              >
                <MessageSquare className="w-8 h-8 text-[#C9CDC5] mx-auto mb-2" />
              </motion.div>
              <p className="font-mono-plex text-xs font-bold text-[#1E2B22] uppercase tracking-wider">
                No reviews yet
              </p>
              <p className="text-xs text-[#585B52] mt-1 max-w-xs mx-auto">
                Be the first to share feedback for this meal!
              </p>
            </motion.div>
          ) : (
            filteredEntries.map((entry, idx) => {
              const entryMealLabel =
                entry.category === 'mess' && entry.day && entry.meal
                  ? `${MENU[entry.day].label} ${MEAL_META[entry.meal].label}`
                  : 'Canteen';

              return (
                <motion.div
                  key={entry.id}
                  layout
                  initial={{ opacity: 0, x: 16, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -16, scale: 0.95 }}
                  transition={{ delay: Math.min(idx * 0.04, 0.25), type: 'spring', stiffness: 360, damping: 24 }}
                  className="py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="flex justify-between items-center gap-2 mb-1.5">
                    <div className="min-w-0">
                      <span className="font-bold text-xs uppercase tracking-wide text-[#1E2B22] font-mono-plex block truncate">
                        {feedScope === 'all' ? entryMealLabel : MEAL_META[entry.meal || 'lunch']?.label || 'Review'} • {formatTime(entry.ts, entry.date)}
                      </span>
                    </div>
                    {getRatingBadge(entry.rating)}
                  </div>

                  {/* Flag tags if any */}
                  {entry.reasons && entry.reasons.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-1.5">
                      {entry.reasons.map((r, i) => {
                        let tagStyle = 'bg-[#F6E1E1] text-[#7E2F32] border-[#B5484D]/30';
                        if (r === 'Good') {
                          tagStyle = 'bg-[#E3EEDE] text-[#3B5E38] border-[#5C8A56]/40';
                        } else if (r === 'Average') {
                          tagStyle = 'bg-[#FEF3D6] text-[#B87F1E] border-[#E8A93A]/40';
                        }
                        return (
                          <span
                            key={i}
                            className={`font-mono-plex text-[10px] font-bold border px-2 py-0.5 rounded ${tagStyle}`}
                          >
                            {r}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Comment text */}
                  {entry.comment ? (
                    <p className="text-xs sm:text-sm text-[#20241F] leading-relaxed mb-2 font-sans">
                      {entry.comment}
                    </p>
                  ) : !entry.reasons || entry.reasons.length === 0 ? (
                    <p className="text-xs text-[#585B52] italic mb-2">
                      Score submitted without comment.
                    </p>
                  ) : null}

                  {/* Upvote row */}
                  <div className="flex items-center justify-end">
                    <motion.button
                      type="button"
                      whileHover={{ y: -2, scale: 1.05 }}
                      whileTap={{ scale: 0.88, rotate: -6 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 20 }}
                      onClick={() => onUpvote(entry.id)}
                      className="group inline-flex items-center gap-1.5 font-mono-plex text-[11px] font-bold text-[#1E2B22] bg-[#EDEEE8] hover:bg-[#E8A93A]/25 hover:border-[#1E2B22] border border-[#C9CDC5] px-2.5 py-1 rounded transition-colors cursor-pointer"
                      title="Agree with this feedback"
                    >
                      <ThumbsUp className="w-3 h-3 text-[#41573F] group-hover:-rotate-12 transition-transform" />
                      <span>{entry.upvotes || 0} Agree</span>
                    </motion.button>
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
