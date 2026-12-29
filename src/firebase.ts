import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  initializeFirestore,
  getFirestore,
  collection,
  doc,
  setDoc,
  getDocFromServer,
  updateDoc,
  increment,
  onSnapshot,
  query,
  limit
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import firebaseConfig from '../firebase-applet-config.json';
import { FeedbackEntry } from './types';

// Anonymous client identity token key (used strictly to enforce 1 review per meal per person)
const STUDENT_STORAGE_KEY = 'dafofe_student_uid';

let inMemoryStudentId: string | null = null;

/**
 * Retrieve or generate a persistent anonymous student identifier token.
 * Used strictly to derive deterministic document IDs enforcing 1 review per meal per person.
 */
export function getPersistentStudentId(): string {
  try {
    let studentId = localStorage.getItem(STUDENT_STORAGE_KEY);
    if (!studentId || !/^[a-zA-Z0-9_-]{1,128}$/.test(studentId)) {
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

// Initialize Firebase App using the exact existing project configuration
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore explicitly targeting firestoreDatabaseId (never rely on '(default)')
const targetDbId = firebaseConfig.firestoreDatabaseId;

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
  firestoreDb = getFirestore(app, targetDbId);
}

export const db = firestoreDb;
export const auth = getAuth(app);

// Exact existing Firestore collection
export const FEEDBACK_COLLECTION = 'feedbacks';

// Structured error handling required for Firestore diagnostics
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate connection to Firestore on startup
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

// Normalize Firestore document data into FeedbackEntry
function mapDocToFeedbackEntry(docId: string, data: Record<string, any>): FeedbackEntry {
  const ts =
    typeof data.ts === 'number'
      ? data.ts
      : data.timestamp
      ? new Date(data.timestamp).getTime() || Date.now()
      : 0;

  return {
    id: docId,
    category: data.category === 'canteen' ? 'canteen' : 'mess',
    day: data.day || null,
    meal: data.meal || null,
    rating: Number(data.rating) || 1,
    reasons: Array.isArray(data.reasons)
      ? data.reasons.filter((r): r is string => typeof r === 'string').slice(0, 12)
      : [],
    comment: typeof data.comment === 'string' ? data.comment : '',
    date:
      typeof data.date === 'string' && data.date.length === 10
        ? data.date
        : ts
        ? new Date(ts).toISOString().slice(0, 10)
        : '',
    ts,
    timestamp: typeof data.timestamp === 'string' ? data.timestamp : undefined,
    upvotes: typeof data.upvotes === 'number' ? data.upvotes : 0,
    authorId: typeof data.authorId === 'string' ? data.authorId : undefined
  };
}

/**
 * Real-time listener for all reviews in the existing `feedbacks` collection.
 * Sorted client-side by `ts` descending so no composite index is required.
 */
export function subscribeToFeedbacks(
  onUpdate: (entries: FeedbackEntry[]) => void,
  onError?: (err: Error) => void
) {
  const path = FEEDBACK_COLLECTION;
  const q = query(collection(db, path), limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: FeedbackEntry[] = [];
      snapshot.forEach((docSnap) => {
        const docId = docSnap.id;
        if (docId.startsWith('seed-')) return;
        list.push(mapDocToFeedbackEntry(docId, docSnap.data()));
      });

      list.sort((a, b) => b.ts - a.ts);
      onUpdate(list);
    },
    (error) => {
      const errInfo = buildFirestoreErrorInfo(error, OperationType.LIST, path);
      console.error('Firestore Error: ', JSON.stringify(errInfo));
      if (onError) {
        onError(error instanceof Error ? error : new Error(errInfo.error));
      }
    }
  );
}

/**
 * Save a new customer review directly to the existing `feedbacks` collection.
 * Deterministic document IDs enforce 1 review per meal per person at the Firestore rules layer.
 */
export async function addFeedbackToFirestore(entry: FeedbackEntry): Promise<FeedbackEntry> {
  const persistentUid = getPersistentStudentId();
  const safeAuthorId = (entry.authorId || persistentUid).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);

  const docId =
    entry.category === 'mess' && entry.meal && entry.date
      ? `rev_${entry.date}_${entry.meal}_${safeAuthorId}`
      : entry.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);

  const sanitizedComment = (entry.comment || '').trim().slice(0, 300);
  const sanitizedReasons = Array.isArray(entry.reasons)
    ? entry.reasons.map((r) => String(r).slice(0, 40)).slice(0, 12)
    : [];
  const ratingNum = Math.min(5, Math.max(1, Math.round(Number(entry.rating) || 1)));
  const ts = typeof entry.ts === 'number' && entry.ts > 0 ? entry.ts : Date.now();
  const isoTs = new Date(ts).toISOString();

  const payload: FeedbackEntry = {
    id: docId,
    category: entry.category === 'canteen' ? 'canteen' : 'mess',
    day: entry.category === 'mess' ? entry.day : null,
    meal: entry.category === 'mess' ? entry.meal : null,
    rating: ratingNum,
    reasons: sanitizedReasons,
    comment: sanitizedComment,
    date: entry.date,
    ts,
    timestamp: isoTs,
    upvotes: 0,
    authorId: safeAuthorId
  };

  const path = `${FEEDBACK_COLLECTION}/${docId}`;
  try {
    await setDoc(doc(db, FEEDBACK_COLLECTION, docId), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Increment upvotes (+1) on a feedback document.
 */
export async function incrementFeedbackUpvote(id: string): Promise<void> {
  const path = `${FEEDBACK_COLLECTION}/${id}`;
  try {
    await updateDoc(doc(db, FEEDBACK_COLLECTION, id), {
      upvotes: increment(1)
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
