import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  initializeFirestore,
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
  increment,
  onSnapshot,
  query,
  orderBy,
  getDocs,
  limit
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { FeedbackEntry, MealType, UserMealReview } from './types';
import { SYSTEM_START_DATE } from './data/menuData';

// Storage keys for single meal review constraint
const STUDENT_STORAGE_KEY = 'dafofe_student_uid';
const REVIEWED_MEALS_STORAGE_KEY = 'dafofe_user_reviewed_meals_v1';

let inMemoryStudentId: string | null = null;
let inMemoryReviewedMeals: Record<string, Partial<Record<MealType, UserMealReview>>> = {};

/**
 * Retrieve or generate a persistent unique anonymous student identifier token.
 * This guarantees a consistent individual person identity across reloads and sessions.
 */
export function getPersistentStudentId(): string {
  try {
    let studentId = localStorage.getItem(STUDENT_STORAGE_KEY);
    if (!studentId) {
      const randomPart = Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
      studentId = `student_${randomPart}`;
      localStorage.setItem(STUDENT_STORAGE_KEY, studentId);
    }
    inMemoryStudentId = studentId;
    return studentId;
  } catch {
    if (!inMemoryStudentId) {
      inMemoryStudentId = `student_${Math.random().toString(36).substring(2, 9)}${Date.now().toString(36)}`;
    }
    return inMemoryStudentId;
  }
}

/**
 * Retrieve all meal reviews logged by this person stored in localStorage.
 * Format: { [dateString: string]: Partial<Record<MealType, UserMealReview>> }
 */
export function getLocalReviewedMeals(): Record<string, Partial<Record<MealType, UserMealReview>>> {
  try {
    const raw = localStorage.getItem(REVIEWED_MEALS_STORAGE_KEY);
    if (!raw) return inMemoryReviewedMeals;
    const parsed = JSON.parse(raw);
    inMemoryReviewedMeals = { ...inMemoryReviewedMeals, ...parsed };
    return inMemoryReviewedMeals;
  } catch {
    return inMemoryReviewedMeals;
  }
}

/**
 * Save a meal review for this person into local storage for immediate client-side lock.
 */
export function saveLocalReviewedMeal(review: UserMealReview): void {
  try {
    if (!inMemoryReviewedMeals[review.date]) {
      inMemoryReviewedMeals[review.date] = {};
    }
    inMemoryReviewedMeals[review.date][review.meal] = review;

    const data = getLocalReviewedMeals();
    if (!data[review.date]) {
      data[review.date] = {};
    }
    data[review.date][review.meal] = review;
    localStorage.setItem(REVIEWED_MEALS_STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('Could not cache reviewed meal locally:', e);
  }
}

// Initialize Firebase App
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with long-polling to guarantee reliable connectivity across preview iframes and networks
const targetDbId =
  firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
    ? firebaseConfig.firestoreDatabaseId
    : undefined;

let firestoreDb;
try {
  firestoreDb = initializeFirestore(
    app,
    {
      experimentalForceLongPolling: true
    },
    targetDbId
  );
} catch {
  firestoreDb = targetDbId ? getFirestore(app, targetDbId) : getFirestore(app);
}

export const db = firestoreDb;

const FEEDBACK_COLLECTION = 'feedbacks';
const SYSTEM_COLLECTION = 'system';

/**
 * Subscribe to real-time feedback updates from Firestore.
 * Clean slate from Day 1 - no legacy mock seeds injected.
 */
export function subscribeToFeedbacks(
  onUpdate: (entries: FeedbackEntry[]) => void,
  onError?: (err: Error) => void
) {
  const feedbacksRef = collection(db, FEEDBACK_COLLECTION);
  const q = query(feedbacksRef, orderBy('ts', 'desc'), limit(500));

  const unsubscribe = onSnapshot(
    q,
    async (snapshot) => {
      const list: FeedbackEntry[] = [];

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const docId = docSnap.id;

        // Identify legacy mock seed entries from previous sample states
        if (docId.startsWith('seed-') || (data.id && String(data.id).startsWith('seed-'))) {
          return; // omit legacy sample data from Day 1 rating system
        }

        const entryAuthorId = data.authorId || undefined;
        list.push({
          id: docSnap.id,
          category: data.category || (data.mode as any) || 'mess',
          day: data.day || null,
          meal: data.meal || null,
          rating: Number(data.rating) || 3,
          reasons: Array.isArray(data.reasons) ? data.reasons : [],
          comment: data.comment || '',
          date: data.date || new Date().toISOString().split('T')[0],
          ts:
            typeof data.ts === 'number'
              ? data.ts
              : data.timestamp
              ? new Date(data.timestamp).getTime()
              : Date.now(),
          upvotes: typeof data.upvotes === 'number' ? data.upvotes : 0,
          authorId: entryAuthorId
        });
      });

      // Synchronize student's own logged reviews into local cache
      const currentStudentId = getPersistentStudentId();
      list.forEach((item) => {
        if (item.category === 'mess' && item.meal && item.authorId === currentStudentId) {
          saveLocalReviewedMeal({
            meal: item.meal,
            date: item.date,
            rating: item.rating,
            reasons: item.reasons,
            comment: item.comment,
            ts: item.ts,
            entryId: item.id
          });
        }
      });

      onUpdate(list);
    },
    (err) => {
      console.warn('Firestore onSnapshot access notice:', err);
      if (onError) onError(err);
    }
  );

  return unsubscribe;
}

/**
 * Reset Rating System to Day 1
 * Wipes all existing feedback documents in Firestore and restarts system fresh from Day 1.
 */
export async function resetRatingSystemToDay1(): Promise<{ success: boolean; deletedCount: number; message: string }> {
  const feedbacksRef = collection(db, FEEDBACK_COLLECTION);
  const snapshot = await getDocs(feedbacksRef);
  let deletedCount = 0;

  for (const docSnap of snapshot.docs) {
    try {
      await deleteDoc(doc(db, FEEDBACK_COLLECTION, docSnap.id));
      deletedCount++;
    } catch (e) {
      console.warn('Error deleting doc during reset:', docSnap.id, e);
    }
  }

  try {
    const cycleDocRef = doc(db, SYSTEM_COLLECTION, 'rating_cycle');
    await setDoc(cycleDocRef, {
      startDate: SYSTEM_START_DATE,
      day: 1,
      lastResetAt: new Date().toISOString(),
      resetBy: 'system',
      totalDeleted: deletedCount
    });
  } catch (e) {
    console.warn('System cycle doc notice:', e);
  }

  return {
    success: true,
    deletedCount,
    message: `Successfully cleared ${deletedCount} feedbacks and started Day 1.`
  };
}

/**
 * Save new feedback entry permanently into Firestore (Accessible anonymously by students)
 * Enforces single review per meal per person for Morning Tiffin, Afternoon Lunch, Evening Snacks, and Night Dinner.
 */
export async function addFeedbackToFirestore(entry: FeedbackEntry): Promise<void> {
  const persistentUid = getPersistentStudentId();
  const authorId = entry.authorId || persistentUid;

  // Use a deterministic document ID for mess meals per date, meal, and person:
  // rev_<YYYY-MM-DD>_<meal>_<authorId>
  const docId =
    entry.category === 'mess' && entry.meal && entry.date
      ? `rev_${entry.date}_${entry.meal}_${authorId.replace(/[^a-zA-Z0-9_-]/g, '_')}`
      : entry.id;

  const docRef = doc(db, FEEDBACK_COLLECTION, docId);
  await setDoc(docRef, {
    id: docId,
    category: entry.category,
    day: entry.day,
    meal: entry.meal,
    rating: entry.rating,
    reasons: entry.reasons,
    comment: entry.comment,
    date: entry.date,
    ts: entry.ts,
    timestamp: new Date(entry.ts).toISOString(),
    upvotes: entry.upvotes || 0,
    authorId: authorId
  });

  // Lock review in local storage cache immediately
  if (entry.category === 'mess' && entry.meal) {
    saveLocalReviewedMeal({
      meal: entry.meal,
      date: entry.date,
      rating: entry.rating,
      reasons: entry.reasons,
      comment: entry.comment,
      ts: entry.ts,
      entryId: docId
    });
  }
}

/**
 * Increment upvotes count for a specific feedback document in Firestore
 */
export async function incrementFeedbackUpvote(id: string): Promise<void> {
  try {
    const docRef = doc(db, FEEDBACK_COLLECTION, id);
    await updateDoc(docRef, {
      upvotes: increment(1)
    });
  } catch (err) {
    console.warn('Feedback upvote Firestore notice:', err);
  }
}
