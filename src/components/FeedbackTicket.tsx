import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Star, Check, AlertCircle, Send, ShieldCheck, CheckCircle2, ArrowRight, Lock } from 'lucide-react';
import { CategoryMode, DayKey, FeedbackEntry, MealType, UserMealReview } from '../types';
import { MENU, REASONS, getMealFullTitle } from '../data/menuData';

export interface SubmitResult {
  success: boolean;
  error?: string;
}

interface FeedbackTicketProps {
  mode: CategoryMode;
  selectedDay: DayKey;
  todayKey?: DayKey;
  selectedMeal: MealType;
  onSubmit: (
    entry: Omit<FeedbackEntry, 'id' | 'ts' | 'date'>
  ) => Promise<SubmitResult>;
  existingReview?: UserMealReview | null;
  onSelectMeal?: (meal: MealType) => void;
  onSelectDay?: (day: DayKey) => void;
  nextPendingMeal?: MealType | null;
}

export const FeedbackTicket: React.FC<FeedbackTicketProps> = ({
  mode,
  selectedDay,
  todayKey,
  selectedMeal,
  onSubmit,
  existingReview = null,
  onSelectMeal,
  onSelectDay,
  nextPendingMeal = null
}) => {
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [burstStar, setBurstStar] = useState<{ val: number; id: number } | null>(null);
  const [selectedReasons, setSelectedReasons] = useState<Set<string>>(new Set());
  const [comment, setComment] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showDone, setShowDone] = useState<boolean>(false);

  const isViewingDifferentDay = mode === 'mess' && todayKey && selectedDay !== todayKey;
  const effectiveDay = todayKey || selectedDay;
  const mealFullTitle = getMealFullTitle(selectedMeal);
  const ticketLabel =
    mode === 'mess'
      ? `${MENU[effectiveDay].label} — ${mealFullTitle}`
      : 'Canteen';

  const handleStarClick = (starValue: number) => {
    if (existingReview) return;
    setRating(starValue);
    setBurstStar({ val: starValue, id: Date.now() });
    setErrorMessage(null);
  };

  const toggleReason = (reason: string) => {
    if (existingReview) return;
    setSelectedReasons((prev) => {
      const next = new Set(prev);
      if (next.has(reason)) {
        next.delete(reason);
      } else {
        if (reason === 'Good') {
          next.delete('Average');
          next.delete('Bad');
        } else if (reason === 'Average') {
          next.delete('Good');
          next.delete('Bad');
        } else if (reason === 'Bad') {
          next.delete('Good');
          next.delete('Average');
        }
        next.add(reason);
      }
      return next;
    });
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (existingReview && mode === 'mess') {
      setErrorMessage(`You have already submitted a review for ${mealFullTitle} today. Each meal can only be reviewed once per person.`);
      return;
    }

    if (rating === 0) {
      setErrorMessage('Please tap a rating star before submitting.');
      return;
    }

    if (rating <= 3 && selectedReasons.size === 0) {
      setErrorMessage('Please select a flag (such as Bad, Average, or a specific issue).');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = await onSubmit({
        category: mode,
        day: mode === 'mess' ? effectiveDay : null,
        meal: mode === 'mess' ? selectedMeal : null,
        rating,
        reasons: Array.from(selectedReasons),
        comment: comment.trim()
      });

      if (result.success) {
        setRating(0);
        setHoverRating(0);
        setSelectedReasons(new Set());
        setComment('');
        setShowDone(true);
        setTimeout(() => {
          setShowDone(false);
        }, 5000);
      } else {
        setErrorMessage(result.error || 'Could not submit your review. Please try again.');
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not submit your review. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const showReasonBlock = rating > 0;
  const isLocked = mode === 'mess' && Boolean(existingReview);

  return (
    <AnimatePresence mode="wait">
      {isLocked && existingReview ? (
        <motion.div
          key={`locked-${selectedMeal}`}
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -14, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          className="bg-white border-2 border-[#1E2B22] p-5 sm:p-7 rounded-2xl shadow-[6px_6px_0px_0px_rgba(30,43,34,1)] sm:shadow-[8px_8px_0px_0px_rgba(30,43,34,1)] relative overflow-hidden"
        >
          {/* Celebratory confetti burst on recorded card */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 overflow-hidden">
            {Array.from({ length: 14 }).map((_, idx) => {
              const leftPct = 8 + idx * 6.5;
              const colors = ['bg-[#E8A93A]', 'bg-[#5C8A56]', 'bg-[#1E2B22]', 'bg-[#B5484D]'];
              return (
                <motion.span
                  key={idx}
                  initial={{ y: 20, x: 0, rotate: 0, scale: 1, opacity: 1 }}
                  animate={{
                    y: [20, -10, 95],
                    x: [(idx % 2 === 0 ? -1 : 1) * 8, (idx % 2 === 0 ? 1 : -1) * 18],
                    rotate: [0, 180, 360],
                    scale: [1, 1.1, 0],
                    opacity: [1, 1, 0]
                  }}
                  transition={{
                    duration: 1.15,
                    delay: idx * 0.035,
                    ease: 'easeOut'
                  }}
                  style={{ left: `${leftPct}%` }}
                  className={`absolute w-2.5 h-2.5 ${idx % 3 === 0 ? 'rounded-full' : 'rounded-xs'} ${colors[idx % colors.length]}`}
                />
              );
            })}
          </div>

          {/* Header */}
          <div className="flex items-center justify-between gap-2 pb-3 mb-5 border-b-2 border-[#1E2B22]/10">
            <div>
              <span className="font-mono-plex text-[10px] uppercase font-bold tracking-widest text-[#3B5E38] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#5C8A56]" />
                <span>Review Recorded for Today</span>
              </span>
              <span className="font-oswald font-bold text-base sm:text-lg uppercase text-[#1E2B22]">
                {mealFullTitle}
              </span>
            </div>
            <motion.div
              initial={{ scale: 0.7, rotate: -6, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 480, damping: 20 }}
              className="flex items-center gap-1.5 font-mono-plex text-[10px] px-2.5 py-1 rounded-full font-bold border text-[#3B5E38] bg-[#E3EEDE] border-[#5C8A56]/40"
            >
              <Lock className="w-3 h-3" />
              <span>Reviewed (1/1)</span>
            </motion.div>
          </div>

          {/* Submitted Card Content */}
          <div className="bg-[#FAF9F5] border-2 border-[#1E2B22]/15 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono-plex text-xs uppercase font-bold text-[#585B52]">
                Your Rating
              </span>
              <motion.span
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.15, type: 'spring', stiffness: 400, damping: 22 }}
                className="font-mono-plex text-xs font-bold text-[#1E2B22] bg-[#E8A93A]/30 border border-[#E8A93A] px-2.5 py-0.5 rounded"
              >
                {existingReview.rating === 5
                  ? '5/5 — Excellent'
                  : existingReview.rating === 4
                  ? '4/5 — Good'
                  : existingReview.rating === 3
                  ? '3/5 — Average'
                  : existingReview.rating === 2
                  ? '2/5 — Poor'
                  : '1/5 — Very Bad'}
              </motion.span>
            </div>

            {/* Star Display */}
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <motion.div
                  key={s}
                  initial={{ scale: 0.4, rotate: -20, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ delay: s * 0.06, type: 'spring', stiffness: 460, damping: 18 }}
                  whileHover={{ y: -2, scale: 1.1 }}
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg border-2 flex items-center justify-center ${
                    s <= existingReview.rating
                      ? 'bg-[#E8A93A] border-[#1E2B22] text-[#1E2B22] shadow-[2px_2px_0px_0px_rgba(30,43,34,1)]'
                      : 'bg-[#EDEEE8] border-[#C9CDC5] text-[#C9CDC5]'
                  }`}
                >
                  <Star
                    className={`w-4 h-4 sm:w-5 sm:h-5 ${
                      s <= existingReview.rating ? 'fill-current' : 'fill-transparent'
                    }`}
                  />
                </motion.div>
              ))}
            </div>

            {/* Reasons if any */}
            {existingReview.reasons && existingReview.reasons.length > 0 && (
              <div>
                <span className="font-mono-plex text-[10px] uppercase font-bold text-[#585B52] block mb-1.5">
                  Flags Selected:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {existingReview.reasons.map((reason, idx) => {
                    let badgeStyle = 'bg-[#F6E1E1] border-[#B5484D] text-[#7E2F32]';
                    if (reason === 'Good') {
                      badgeStyle = 'bg-[#E3EEDE] border-[#5C8A56] text-[#3B5E38]';
                    } else if (reason === 'Average') {
                      badgeStyle = 'bg-[#FEF3D6] border-[#E8A93A] text-[#B87F1E]';
                    }
                    return (
                      <motion.span
                        key={reason}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.2 + idx * 0.04 }}
                        className={`px-2.5 py-1 rounded-md text-xs font-bold border ${badgeStyle}`}
                      >
                        {reason}
                      </motion.span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Comment if any */}
            {existingReview.comment && (
              <div className="bg-white border border-[#C9CDC5] p-3 rounded-lg text-xs text-[#20241F] italic leading-relaxed">
                &ldquo;{existingReview.comment}&rdquo;
              </div>
            )}

            <div className="text-[11px] font-mono-plex text-[#585B52] border-t border-[#1E2B22]/10 pt-2 flex items-center justify-between">
              <span>
                Submitted at {new Date(existingReview.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              <span className="font-bold text-[#3B5E38]">
                Recorded for today
              </span>
            </div>
          </div>

          {/* 1-Review Policy Notice */}
          <div className="mt-4 p-3.5 bg-[#EDEEE8] border border-[#C9CDC5] rounded-xl text-xs text-[#585B52]">
            <div className="flex items-center gap-1.5 font-bold text-[#1E2B22] mb-1">
              <CheckCircle2 className="w-4 h-4 text-[#5C8A56]" />
              <span>Single Review Policy</span>
            </div>
            <p className="leading-relaxed">
              Each person&apos;s <strong>Morning Tiffin</strong>, <strong>Afternoon Lunch</strong>, <strong>Evening Snacks</strong>, and <strong>Night Dinner</strong> should be reviewed only once. You have already reviewed this meal today.
            </p>
          </div>

          {/* Action to switch to next unreviewed meal */}
          {nextPendingMeal && onSelectMeal ? (
            <motion.button
              type="button"
              whileHover={{ y: -2, boxShadow: '5px 5px 0px 0px rgba(232,169,58,1)' }}
              whileTap={{ scale: 0.97, y: 1 }}
              transition={{ type: 'spring', stiffness: 450, damping: 24 }}
              onClick={() => onSelectMeal(nextPendingMeal)}
              className="group mt-4 w-full bg-[#1E2B22] hover:bg-[#2B3A2E] text-white py-3 px-4 rounded-xl border-2 border-[#1E2B22] shadow-[3px_3px_0px_0px_rgba(232,169,58,1)] font-oswald font-bold text-xs sm:text-sm uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer animate-shimmer"
            >
              <span>Rate Next Meal: {getMealFullTitle(nextPendingMeal)}</span>
              <ArrowRight className="w-4 h-4 text-[#E8A93A] group-hover:translate-x-1 transition-transform" />
            </motion.button>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 380, damping: 18 }}
              className="mt-4 p-4 bg-[#EEF4EC] border-2 border-[#5C8A56] rounded-xl text-center space-y-1 animate-shimmer"
            >
              <div className="flex items-center justify-center gap-1.5 font-bold font-oswald text-sm sm:text-base text-[#3B5E38] uppercase tracking-wide">
                <CheckCircle2 className="w-4 h-4 text-[#5C8A56]" />
                <span>All 4 Meals Reviewed Today!</span>
              </div>
              <p className="text-xs text-[#41573F] font-mono-plex leading-relaxed">
                You have completed your daily reviews for Morning Tiffin, Afternoon Lunch, Evening Snacks, and Night Dinner.
              </p>
            </motion.div>
          )}
        </motion.div>
      ) : (
        <motion.div
          key={`form-${mode}-${selectedMeal}`}
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -14, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          className="bg-white border-2 border-[#1E2B22] p-5 sm:p-7 rounded-2xl shadow-[6px_6px_0px_0px_rgba(30,43,34,1)] sm:shadow-[8px_8px_0px_0px_rgba(30,43,34,1)] relative"
        >
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b-2 border-[#1E2B22]/10">
            <div>
              <span className="font-mono-plex text-[10px] uppercase font-bold tracking-widest text-[#585B52] block">
                Drop Your Verdict
              </span>
              <span className="font-oswald font-bold text-base sm:text-lg uppercase text-[#1E2B22]">
                Reviewing: {ticketLabel}
              </span>
            </div>
            <div className="flex items-center gap-1.5 font-mono-plex text-[10px] text-[#3B5E38] bg-[#E3EEDE] border border-[#5C8A56]/30 px-2.5 py-1 rounded-full font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#5C8A56]" />
              <span>Anonymous Token</span>
            </div>
          </div>

          {/* Schedule Preview Warning if browsing a different day's menu in schedule */}
          <AnimatePresence>
            {isViewingDifferentDay && todayKey && onSelectDay && (
              <motion.div
                initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                animate={{ opacity: 1, height: 'auto', marginBottom: 16 }}
                exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                className="overflow-hidden"
              >
                <div className="bg-[#FEF3D6] border-2 border-[#E8A93A] p-3 rounded-xl flex items-center justify-between gap-2 text-xs font-mono-plex text-[#B87F1E]">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-[#1E2B22]">Schedule Preview:</span>
                    <span>You are viewing {MENU[selectedDay].label}&apos;s menu. Reviews are recorded for Today ({MENU[todayKey].label}).</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectDay(todayKey)}
                    className="shrink-0 bg-[#1E2B22] text-white hover:bg-[#2B3A2E] text-[10px] font-bold py-1 px-2.5 rounded cursor-pointer transition-colors"
                  >
                    Back to Today
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Policy banner for mess meals */}
          {mode === 'mess' && (
            <div className="mb-4 bg-[#F8F9F5] border border-[#C9CDC5] px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs font-mono-plex text-[#585B52]">
              <div className="flex items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E8A93A] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E8A93A]"></span>
                </span>
                <span className="font-bold text-[#1E2B22]">
                  Strict 1-Review Policy:
                </span>
                <span className="text-[#3B5E38] font-bold">
                  {mealFullTitle}
                </span>
              </div>
              <span className="text-[10px] text-[#585B52]">
                Reviewed only once per person
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Star Rating Bar with radial burst */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="font-mono-plex text-xs uppercase font-bold tracking-wider text-[#20241F]">
                  Overall Score (1-5)
                </label>
                <AnimatePresence mode="wait">
                  {rating > 0 && (
                    <motion.div
                      key={rating}
                      initial={{ opacity: 0, scale: 0.65, y: 8, rotate: -5 }}
                      animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
                      exit={{ opacity: 0, scale: 0.65, y: -8 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 18 }}
                      className={`relative font-mono-plex text-xs font-bold px-2.5 py-0.5 rounded border ${
                        rating >= 4
                          ? 'text-[#3B5E38] bg-[#E3EEDE] border-[#5C8A56]'
                          : rating === 3
                          ? 'text-[#1E2B22] bg-[#FEF3D6] border-[#E8A93A]'
                          : 'text-[#7E2F32] bg-[#F6E1E1] border-[#B5484D]'
                      }`}
                    >
                      {rating >= 4 && (
                        <div className="pointer-events-none absolute -top-2 inset-x-0 flex justify-around">
                          {[0, 1, 2].map((k) => (
                            <motion.span
                              key={k}
                              initial={{ y: 4, opacity: 1, scale: 0.8 }}
                              animate={{ y: -22 - k * 4, opacity: 0, scale: 1.2, rotate: k % 2 === 0 ? 45 : -45 }}
                              transition={{ duration: 0.85, delay: k * 0.08, ease: 'easeOut' }}
                              className="text-[10px] text-[#E8A93A]"
                            >
                              ★
                            </motion.span>
                          ))}
                        </div>
                      )}
                      {rating === 5
                        ? '5/5 — Excellent'
                        : rating === 4
                        ? '4/5 — Good'
                        : rating === 3
                        ? '3/5 — Average'
                        : rating === 2
                        ? '2/5 — Poor'
                        : '1/5 — Very Bad'}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div
                className="flex items-center gap-2 sm:gap-2.5"
                onMouseLeave={() => setHoverRating(0)}
              >
                {[1, 2, 3, 4, 5].map((starVal) => {
                  const isLit = (hoverRating || rating) >= starVal;
                  const showBurst = burstStar && burstStar.val === starVal;
                  return (
                    <div key={starVal} className="relative">
                      <AnimatePresence>
                        {showBurst && (
                          <motion.span
                            key={burstStar.id}
                            initial={{ scale: 0.5, opacity: 0.9 }}
                            animate={{ scale: 2.1, opacity: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.5, ease: 'easeOut' }}
                            className="pointer-events-none absolute inset-0 rounded-xl border-2 border-[#E8A93A]"
                          />
                        )}
                      </AnimatePresence>
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.2, rotate: starVal % 2 === 0 ? 9 : -9, y: -5 }}
                        whileTap={{ scale: 0.82, rotate: 0 }}
                        animate={
                          rating === starVal
                            ? { scale: [1, 1.28, 1], rotate: [0, -12, 10, 0] }
                            : { scale: 1 }
                        }
                        transition={{ type: 'spring', stiffness: 520, damping: 16 }}
                        onClick={() => handleStarClick(starVal)}
                        onMouseEnter={() => setHoverRating(starVal)}
                        style={
                          rating === 0 && hoverRating === 0
                            ? { animationDelay: `${starVal * 0.14}s` }
                            : undefined
                        }
                        className={`relative z-10 w-11 h-11 sm:w-12 sm:h-12 rounded-xl border-2 flex items-center justify-center transition-colors cursor-pointer ${
                          rating === 0 && hoverRating === 0 ? 'animate-star-invite' : ''
                        } ${
                          isLit
                            ? 'bg-[#E8A93A] border-[#1E2B22] text-[#1E2B22] shadow-[3px_3px_0px_0px_rgba(30,43,34,1)]'
                            : 'bg-[#EDEEE8] border-[#C9CDC5] text-[#C9CDC5] hover:border-[#1E2B22]'
                        }`}
                        aria-label={`Rate ${starVal} stars`}
                      >
                        <Star
                          className={`w-5 h-5 sm:w-6 sm:h-6 transition-transform ${
                            isLit ? 'fill-current scale-110' : 'fill-transparent'
                          }`}
                        />
                      </motion.button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Reason Block with Good, Average, Bad, and issue flags */}
            <AnimatePresence>
              {showReasonBlock && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="pt-2 pb-1">
                    <div className="flex items-center justify-between mb-2">
                      <label className="block font-mono-plex text-xs uppercase tracking-widest text-[#1E2B22] font-bold">
                        What went wrong? (Select a flag)
                      </label>
                      {selectedReasons.size > 0 && (
                        <motion.span
                          key={selectedReasons.size}
                          initial={{ scale: 1.35 }}
                          animate={{ scale: 1 }}
                          className="font-mono-plex text-[10px] text-[#585B52] font-semibold"
                        >
                          {selectedReasons.size} flag{selectedReasons.size > 1 ? 's' : ''} selected
                        </motion.span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {REASONS.map((reason, idx) => {
                        const isSelected = selectedReasons.has(reason);
                        const isGood = reason === 'Good';
                        const isAverage = reason === 'Average';

                        let activeClass =
                          'bg-[#B5484D] border-[#7E2F32] text-white shadow-[2px_2px_0px_0px_rgba(126,47,50,1)]';
                        if (isGood) {
                          activeClass =
                            'bg-[#5C8A56] border-[#3B5E38] text-white shadow-[2px_2px_0px_0px_rgba(59,94,56,1)]';
                        } else if (isAverage) {
                          activeClass =
                            'bg-[#E8A93A] border-[#B87F1E] text-[#1E2B22] shadow-[2px_2px_0px_0px_rgba(184,127,30,1)]';
                        }

                        return (
                          <motion.button
                            key={reason}
                            type="button"
                            initial={{ opacity: 0, scale: 0.72, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={{ delay: idx * 0.03, type: 'spring', stiffness: 450, damping: 20 }}
                            whileHover={{ y: -2, scale: 1.05 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => toggleReason(reason)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 transition-colors cursor-pointer ${
                              isSelected
                                ? activeClass
                                : isGood
                                ? 'bg-[#EDEEE8] border-[#C9CDC5] text-[#20241F] hover:border-[#5C8A56] hover:bg-[#EEF4EC]'
                                : isAverage
                                ? 'bg-[#EDEEE8] border-[#C9CDC5] text-[#20241F] hover:border-[#E8A93A] hover:bg-[#FEF8EB]'
                                : 'bg-[#EDEEE8] border-[#C9CDC5] text-[#20241F] hover:border-[#B5484D] hover:bg-[#F6E1E1]'
                            }`}
                          >
                            {reason}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Comment field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="feedback-comment"
                  className="font-mono-plex text-xs uppercase font-bold tracking-wider text-[#585B52]"
                >
                  Remarks & Details
                </label>
                <span className="font-mono-plex text-[11px] text-[#585B52]">
                  {comment.length}/300
                </span>
              </div>
              <textarea
                id="feedback-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value.slice(0, 300))}
                placeholder="Sambar was a bit cold but the rice quality is elite today..."
                rows={3}
                className="w-full bg-[#EDEEE8] border-2 border-[#C9CDC5] p-3.5 rounded-xl focus:border-[#1E2B22] focus:bg-white focus:shadow-[3px_3px_0px_0px_rgba(30,43,34,0.15)] outline-none text-sm text-[#20241F] placeholder:text-[#585B52]/50 transition-all resize-none font-sans"
              />
            </div>

            {/* Error prompt */}
            <AnimatePresence>
              {errorMessage && (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: [0, -6, 6, -3, 3, 0] }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.4 }}
                  className="flex items-center gap-2 text-xs font-mono-plex font-bold text-[#7E2F32] bg-[#F6E1E1] p-3 rounded-xl border-2 border-[#B5484D]"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit button with pulsing turmeric shadow & shimmer sweep */}
            <motion.button
              type="submit"
              disabled={isSubmitting}
              whileHover={{ y: -3, scale: 1.015 }}
              whileTap={{ scale: 0.96, y: 2 }}
              transition={{ type: 'spring', stiffness: 450, damping: 20 }}
              className="group w-full bg-[#1E2B22] hover:bg-[#2B3A2E] text-white py-4 px-4 rounded-xl border-2 border-[#1E2B22] font-oswald font-bold text-sm sm:text-base uppercase tracking-widest transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed animate-shimmer animate-cta-pulse"
            >
              <motion.span
                animate={{ x: [0, 3, 0], y: [0, -2, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                className="inline-flex"
              >
                <Send className="w-4 h-4 text-[#E8A93A]" />
              </motion.span>
              <span>
                {isSubmitting
                  ? 'Submitting…'
                  : mode === 'mess'
                  ? `Submit ${mealFullTitle} Review (1 Time Only)`
                  : 'Submit Canteen Review'}
              </span>
            </motion.button>

            {/* Done confirmation message */}
            <AnimatePresence>
              {showDone && (
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 440, damping: 20 }}
                  className="flex items-center gap-2.5 bg-[#E3EEDE] border-2 border-[#5C8A56] text-[#1E2B22] text-xs sm:text-sm p-3.5 rounded-xl font-mono-plex font-bold"
                >
                  <Check className="w-4 h-4 text-[#3B5E38] flex-shrink-0" />
                  <span>Review saved! Thanks for sharing your feedback.</span>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
