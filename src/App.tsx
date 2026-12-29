import React, { useState, useEffect, useMemo } from 'react';
import { MotionConfig, motion, AnimatePresence, useScroll, useSpring } from 'motion/react';
import { CategoryMode, DayKey, FeedbackEntry, MealType, UserMealReview } from './types';
import {
  getCurrentMealTime,
  getTodayKey,
  INITIAL_ENTRIES,
  getDateString,
  MEAL_ORDER
} from './data/menuData';
import { Header } from './components/Header';
import { CategoryToggle } from './components/CategoryToggle';
import { DaySelector } from './components/DaySelector';
import { MealReviewTracker } from './components/MealReviewTracker';
import { ItemCard } from './components/ItemCard';
import { FeedbackTicket, SubmitResult } from './components/FeedbackTicket';
import { FeedbackFeed } from './components/FeedbackFeed';
import { TrendSection } from './components/TrendSection';
import { HostelInfoModal } from './components/HostelInfoModal';
import {
  CursorAndClickFX,
  ParallaxBackgroundShapes,
  InteractiveTiltCard,
  FloatingScrollTop
} from './components/MotionEffects';
import { Info, HelpCircle } from 'lucide-react';
import {
  subscribeToFeedbacks,
  addFeedbackToFirestore,
  incrementFeedbackUpvote,
  getPersistentStudentId
} from './firebase';

function parseFirestoreErrorMessage(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.error === 'string') {
      return parsed.error;
    }
  } catch {
    // Plain error string
  }
  return raw || fallback;
}

export default function App() {
  const [mode, setMode] = useState<CategoryMode>('mess');
  const [selectedDay, setSelectedDay] = useState<DayKey>(getTodayKey());
  const [selectedMeal, setSelectedMeal] = useState<MealType>(getCurrentMealTime());

  // Live reviews from Firestore
  const [entries, setEntries] = useState<FeedbackEntry[]>(INITIAL_ENTRIES);
  const [feedLoading, setFeedLoading] = useState<boolean>(true);
  const [feedError, setFeedError] = useState<string | null>(null);

  // 24-Hour Daily Cycle State
  const [currentDateStr, setCurrentDateStr] = useState<string>(() => getDateString(0));
  const [timeUntilDailyRefresh, setTimeUntilDailyRefresh] = useState<string>('');

  // Track user's submitted reviews for the day (synced from live Firestore feed)
  const [userMealReviews, setUserMealReviews] = useState<
    Record<string, Partial<Record<MealType, UserMealReview>>>
  >({});

  const [isInfoOpen, setIsInfoOpen] = useState(false);

  // Smooth spring scroll progress bar
  const { scrollYProgress } = useScroll();
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 30,
    restDelta: 0.001
  });

  // 24-Hour Timer & Automatic Daily Refresh
  useEffect(() => {
    const checkAndRefresh = () => {
      const today = getDateString(0);
      if (today !== currentDateStr) {
        setCurrentDateStr(today);
        setSelectedDay(getTodayKey());
      }

      const now = new Date();
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      const diffMs = midnight.getTime() - now.getTime();
      const h = Math.floor(diffMs / (1000 * 60 * 60));
      const m = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((diffMs % (1000 * 60)) / 1000);
      setTimeUntilDailyRefresh(`${h}h ${m}m ${s}s`);
    };

    checkAndRefresh();
    const interval = setInterval(checkAndRefresh, 1000);
    return () => clearInterval(interval);
  }, [currentDateStr]);

  // Subscribe to real-time reviews from Firestore
  useEffect(() => {
    setFeedLoading(true);
    setFeedError(null);

    const unsubscribe = subscribeToFeedbacks(
      (liveEntries) => {
        setEntries(liveEntries);
        setFeedLoading(false);
        setFeedError(null);
      },
      (err) => {
        setFeedError(parseFirestoreErrorMessage(err, 'Unable to load reviews from Firestore.'));
        setFeedLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Filter entries for today's active 24-hour day
  const dailyEntries = useMemo(() => {
    return entries.filter((e) => e.date === currentDateStr);
  }, [entries, currentDateStr]);

  // Synchronize student's own reviews from live Firestore feed
  useEffect(() => {
    const currentStudentId = getPersistentStudentId();
    const safeSuffix = currentStudentId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const synced: Partial<Record<MealType, UserMealReview>> = {};

    entries.forEach((entry) => {
      if (
        entry.category === 'mess' &&
        entry.meal &&
        entry.date === currentDateStr &&
        (entry.authorId === currentStudentId || entry.id.endsWith(safeSuffix))
      ) {
        synced[entry.meal] = {
          meal: entry.meal,
          date: entry.date,
          rating: entry.rating,
          reasons: entry.reasons,
          comment: entry.comment,
          ts: entry.ts,
          entryId: entry.id
        };
      }
    });

    if (Object.keys(synced).length > 0) {
      setUserMealReviews((prev) => ({
        ...prev,
        [currentDateStr]: {
          ...(prev[currentDateStr] || {}),
          ...synced
        }
      }));
    }
  }, [entries, currentDateStr]);

  const todayReviews = useMemo(() => {
    return userMealReviews[currentDateStr] || {};
  }, [userMealReviews, currentDateStr]);

  const existingReviewForSelectedMeal = useMemo(() => {
    if (mode !== 'mess') return null;
    return todayReviews[selectedMeal] || null;
  }, [mode, todayReviews, selectedMeal]);

  const nextPendingMeal = useMemo<MealType | null>(() => {
    for (const m of MEAL_ORDER) {
      if (!todayReviews[m]) {
        return m;
      }
    }
    return null;
  }, [todayReviews]);

  const handleQuickJumpToNow = () => {
    setMode('mess');
    setSelectedDay(getTodayKey());
    setSelectedMeal(getCurrentMealTime());
  };

  const handleNewEntry = async (
    entryData: Omit<FeedbackEntry, 'id' | 'ts' | 'date'>
  ): Promise<SubmitResult> => {
    if (entryData.category === 'mess' && entryData.meal && todayReviews[entryData.meal]) {
      return {
        success: false,
        error: 'You have already submitted a review for this meal today.'
      };
    }

    const studentId = getPersistentStudentId();
    const safeAuthorId = studentId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const dateStr = getDateString(0);
    const docId =
      entryData.category === 'mess' && entryData.meal
        ? `rev_${dateStr}_${entryData.meal}_${safeAuthorId}`
        : `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const savedDraft: FeedbackEntry = {
      ...entryData,
      day: entryData.category === 'mess' ? getTodayKey() : entryData.day,
      id: docId,
      date: dateStr,
      ts: Date.now(),
      upvotes: 0,
      authorId: safeAuthorId
    };

    try {
      const saved = await addFeedbackToFirestore(savedDraft);

      // Lock meal immediately after saving to Firestore
      if (saved.category === 'mess' && saved.meal) {
        const reviewRecord: UserMealReview = {
          meal: saved.meal,
          date: dateStr,
          rating: saved.rating,
          reasons: saved.reasons,
          comment: saved.comment,
          ts: saved.ts,
          entryId: saved.id
        };

        setUserMealReviews((prev) => ({
          ...prev,
          [dateStr]: {
            ...(prev[dateStr] || {}),
            [saved.meal!]: reviewRecord
          }
        }));
      }

      return { success: true };
    } catch (err) {
      const msg = parseFirestoreErrorMessage(err, 'Failed to save your review.');
      if (
        entryData.category === 'mess' &&
        entryData.meal &&
        (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('already exists'))
      ) {
        return {
          success: false,
          error:
            'Could not submit: you may have already reviewed this meal today, or Firestore permissions denied the request.'
        };
      }
      return {
        success: false,
        error: `Submission failed: ${msg}`
      };
    }
  };

  const handleUpvote = async (id: string) => {
    setEntries((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, upvotes: (item.upvotes || 0) + 1 } : item
      )
    );
    try {
      await incrementFeedbackUpvote(id);
    } catch (err) {
      // Roll back optimistic increment on failure
      setEntries((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, upvotes: Math.max(0, (item.upvotes || 1) - 1) } : item
        )
      );
      console.error('Upvote failed:', err);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F4F1E6] paper-animated-dots text-[#20241F] flex flex-col font-sans relative overflow-x-clip">
        {/* Scroll-linked parallax geometric background shapes */}
        <ParallaxBackgroundShapes />

        {/* Interactive cursor spotlight & expanding click ripples */}
        <CursorAndClickFX />

        {/* Top Spring Scroll Progress Bar */}
        <motion.div
          style={{ scaleX: smoothScroll, transformOrigin: '0% 50%' }}
          className="fixed top-0 left-0 right-0 h-1.5 bg-[#E8A93A] animate-shimmer z-50 pointer-events-none"
        />

        {/* Header Bar + Hero */}
        <div className="relative z-10">
          <Header
            currentMeal={getCurrentMealTime()}
            todayKey={getTodayKey()}
            onQuickJumpToNow={handleQuickJumpToNow}
            mode={mode}
            selectedDay={selectedDay}
            selectedMeal={selectedMeal}
            timeUntilRefresh={timeUntilDailyRefresh}
          />
        </div>

        {/* Main Dashboard Workspace */}
        <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
            {/* Left Column: Category Switcher & Weekly Schedule */}
            <motion.div
              initial={{ opacity: 0, x: -24, y: 12 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ type: 'spring', stiffness: 250, damping: 24, delay: 0.1 }}
              className="lg:col-span-3 space-y-5"
            >
              <div className="space-y-1">
                <span className="font-mono-plex text-[10px] sm:text-xs uppercase font-bold text-[#585B52] tracking-wider">
                  Category
                </span>
                <CategoryToggle mode={mode} onModeChange={setMode} />
              </div>

              <AnimatePresence initial={false}>
                {mode === 'mess' && (
                  <motion.div
                    key="schedule-section"
                    id="messScheduleSection"
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                  >
                    <DaySelector
                      selectedDay={selectedDay}
                      todayKey={getTodayKey()}
                      onSelectDay={setSelectedDay}
                      allEntries={dailyEntries}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.div
                whileHover={{ y: -3, boxShadow: '6px 6px 0px 0px rgba(30,43,34,1)' }}
                transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                className="hidden lg:block bg-white border-2 border-[#1E2B22] p-4 rounded-xl shadow-[4px_4px_0px_0px_rgba(30,43,34,1)]"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E2B22] uppercase font-oswald mb-1">
                  <HelpCircle className="w-3.5 h-3.5 text-[#E8A93A]" />
                  <span>Mess Committee Notice</span>
                </div>
                <p className="text-xs text-[#585B52] leading-relaxed mb-3">
                  Anonymous student feedback is compiled every Monday morning for menu revisions.
                </p>
                <motion.button
                  type="button"
                  whileHover={{ y: -1, scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setIsInfoOpen(true)}
                  className="w-full bg-[#EDEEE8] hover:bg-[#D9DBD1] border border-[#C9CDC5] text-[#1E2B22] font-mono-plex text-[11px] font-bold py-1.5 px-2 rounded cursor-pointer transition-colors"
                >
                  View Meal Timings & Rules
                </motion.button>
              </motion.div>
            </motion.div>

            {/* Center Column: Meal Tracker, Menu Items & Feedback Ticket */}
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 24, delay: 0.18 }}
              className="lg:col-span-5 space-y-5"
            >
              <AnimatePresence initial={false}>
                {mode === 'mess' && (
                  <motion.div
                    key="meal-tracker"
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                  >
                    <MealReviewTracker
                      reviewedMeals={todayReviews}
                      selectedMeal={selectedMeal}
                      onSelectMeal={setSelectedMeal}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <InteractiveTiltCard intensity={3}>
                <motion.div
                  whileHover={{ y: -2, boxShadow: '6px 6px 0px 0px rgba(30,43,34,1)' }}
                  transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                  className="bg-white border-2 border-[#1E2B22] p-4 sm:p-5 rounded-2xl shadow-[4px_4px_0px_0px_rgba(30,43,34,1)]"
                >
                  <ItemCard
                    mode={mode}
                    selectedDay={selectedDay}
                    selectedMeal={selectedMeal}
                  />
                </motion.div>
              </InteractiveTiltCard>

              <FeedbackTicket
                mode={mode}
                selectedDay={selectedDay}
                todayKey={getTodayKey()}
                selectedMeal={selectedMeal}
                onSubmit={handleNewEntry}
                existingReview={existingReviewForSelectedMeal}
                onSelectMeal={setSelectedMeal}
                onSelectDay={setSelectedDay}
                nextPendingMeal={nextPendingMeal}
              />
            </motion.div>

            {/* Right Column: Live Community Pulse & 7-Day Trend */}
            <motion.div
              initial={{ opacity: 0, x: 24, y: 12 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ type: 'spring', stiffness: 250, damping: 24, delay: 0.26 }}
              className="lg:col-span-4 space-y-6"
            >
              <InteractiveTiltCard intensity={2.5}>
                <FeedbackFeed
                  mode={mode}
                  selectedDay={selectedDay}
                  selectedMeal={selectedMeal}
                  entries={dailyEntries}
                  allEntries={entries}
                  loading={feedLoading}
                  error={feedError}
                  onUpvote={handleUpvote}
                />
              </InteractiveTiltCard>

              <InteractiveTiltCard intensity={2.5}>
                <TrendSection entries={entries} />
              </InteractiveTiltCard>
            </motion.div>
          </div>
        </main>

        {/* Footer */}
        <motion.footer
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 border-t-2 border-[#1E2B22]/10 bg-[#EDEEE8]/80 backdrop-blur-[2px] py-6 px-4 text-center mt-auto"
        >
          <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono-plex text-[#585B52]">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#1E2B22]">DaFoFe</span>
              <span>•</span>
              <span>Daily Food Feedback</span>
            </div>

            <div className="flex items-center gap-4">
              <motion.button
                type="button"
                whileHover={{ y: -2, scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setIsInfoOpen(true)}
                className="inline-flex items-center gap-1.5 text-[#1E2B22] hover:text-[#B87F1E] font-bold underline underline-offset-2 cursor-pointer transition-colors"
              >
                <Info className="w-3.5 h-3.5" />
                <span>Mess Timings & Guidelines</span>
              </motion.button>
            </div>
          </div>
        </motion.footer>

        <HostelInfoModal isOpen={isInfoOpen} onClose={() => setIsInfoOpen(false)} />
        <FloatingScrollTop />
      </div>
    </MotionConfig>
  );
}
