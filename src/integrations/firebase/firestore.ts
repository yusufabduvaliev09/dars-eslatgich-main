// Firebase Firestore Service
import {
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  arrayUnion,
  arrayRemove,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from './config';
import type { Lesson, DailyTask, TaskCompletion, Settings, LessonAttendance, QuranEntry } from '@/lib/types';
import { DEFAULT_SETTINGS } from '@/lib/types';

const COLLECTIONS = {
  users: 'users',
  lessons: 'lessons',
  tasks: 'tasks',
  completions: 'completions',
  attendance: 'attendance',
  quranEntries: 'quranEntries',
  userTokens: 'userTokens',
};

// ============================================
// User Document Initialization
// ============================================

export async function initializeUserDocument(
  userId: string,
  email: string,
  displayName?: string
) {
  try {
    const userRef = doc(db, COLLECTIONS.users, userId);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      await setDoc(userRef, {
        email,
        displayName: displayName || email.split('@')[0],
        createdAt: Timestamp.now(),
        settings: DEFAULT_SETTINGS,
      });
    }
  } catch (error) {
    console.error('Error initializing user document:', error);
    throw error;
  }
}

// ============================================
// Lessons Management
// ============================================

export async function addLesson(userId: string, lesson: Omit<Lesson, 'id' | 'createdAt'>) {
  try {
    const lessonsRef = collection(db, COLLECTIONS.users, userId, COLLECTIONS.lessons);
    const docRef = await addDoc(lessonsRef, {
      ...lesson,
      createdAt: Timestamp.now(),
    });
    return { id: docRef.id, ...lesson, createdAt: Date.now() };
  } catch (error) {
    console.error('Error adding lesson:', error);
    throw error;
  }
}

export async function getLessons(userId: string): Promise<Lesson[]> {
  try {
    const lessonsRef = collection(db, COLLECTIONS.users, userId, COLLECTIONS.lessons);
    const querySnapshot = await getDocs(lessonsRef);
    return querySnapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        ...data,
        id: doc.id,
        createdAt: data.createdAt?.toMillis?.() || Date.now(),
      } as Lesson;
    });
  } catch (error) {
    console.error('Error getting lessons:', error);
    throw error;
  }
}

export async function updateLesson(
  userId: string,
  lessonId: string,
  updates: Partial<Lesson>
) {
  try {
    const lessonRef = doc(
      db,
      COLLECTIONS.users,
      userId,
      COLLECTIONS.lessons,
      lessonId
    );
    await updateDoc(lessonRef, { ...updates, updatedAt: Timestamp.now() });
  } catch (error) {
    console.error('Error updating lesson:', error);
    throw error;
  }
}

export async function deleteLesson(userId: string, lessonId: string) {
  try {
    const lessonRef = doc(
      db,
      COLLECTIONS.users,
      userId,
      COLLECTIONS.lessons,
      lessonId
    );
    await deleteDoc(lessonRef);
  } catch (error) {
    console.error('Error deleting lesson:', error);
    throw error;
  }
}

// ============================================
// Daily Tasks Management
// ============================================

export async function addTask(userId: string, task: Omit<DailyTask, 'id' | 'createdAt'>) {
  try {
    const tasksRef = collection(db, COLLECTIONS.users, userId, COLLECTIONS.tasks);
    const docRef = await addDoc(tasksRef, {
      ...task,
      createdAt: Timestamp.now(),
    });
    return { id: docRef.id, ...task, createdAt: Date.now() };
  } catch (error) {
    console.error('Error adding task:', error);
    throw error;
  }
}

export async function getTasks(userId: string): Promise<DailyTask[]> {
  try {
    const tasksRef = collection(db, COLLECTIONS.users, userId, COLLECTIONS.tasks);
    const querySnapshot = await getDocs(tasksRef);
    return querySnapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        ...data,
        id: doc.id,
        createdAt: data.createdAt?.toMillis?.() || Date.now(),
      } as DailyTask;
    });
  } catch (error) {
    console.error('Error getting tasks:', error);
    throw error;
  }
}

export async function updateTask(
  userId: string,
  taskId: string,
  updates: Partial<DailyTask>
) {
  try {
    const taskRef = doc(db, COLLECTIONS.users, userId, COLLECTIONS.tasks, taskId);
    await updateDoc(taskRef, { ...updates, updatedAt: Timestamp.now() });
  } catch (error) {
    console.error('Error updating task:', error);
    throw error;
  }
}

export async function deleteTask(userId: string, taskId: string) {
  try {
    const taskRef = doc(db, COLLECTIONS.users, userId, COLLECTIONS.tasks, taskId);
    await deleteDoc(taskRef);
  } catch (error) {
    console.error('Error deleting task:', error);
    throw error;
  }
}

// ============================================
// Task Completions Management
// ============================================

export async function addCompletion(
  userId: string,
  completion: TaskCompletion
) {
  try {
    const completionsRef = collection(db, COLLECTIONS.users, userId, COLLECTIONS.completions);
    const docRef = await addDoc(completionsRef, {
      ...completion,
      createdAt: Timestamp.now(),
    });
    return docRef.id;
  } catch (error) {
    console.error('Error adding completion:', error);
    throw error;
  }
}

export async function getCompletions(userId: string): Promise<TaskCompletion[]> {
  try {
    const completionsRef = collection(db, COLLECTIONS.users, userId, COLLECTIONS.completions);
    const querySnapshot = await getDocs(completionsRef);
    return querySnapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        taskId: data.taskId,
        date: data.date,
      } as TaskCompletion;
    });
  } catch (error) {
    console.error('Error getting completions:', error);
    throw error;
  }
}

export async function removeCompletion(
  userId: string,
  taskId: string,
  date: string
) {
  try {
    const completionsRef = collection(db, COLLECTIONS.users, userId, COLLECTIONS.completions);
    const q = query(
      completionsRef,
      where('taskId', '==', taskId),
      where('date', '==', date)
    );
    const querySnapshot = await getDocs(q);
    querySnapshot.forEach(async (doc) => {
      await deleteDoc(doc.ref);
    });
  } catch (error) {
    console.error('Error removing completion:', error);
    throw error;
  }
}

// ============================================
// Lesson Attendance Management
// ============================================

export async function addAttendance(
  userId: string,
  attendance: LessonAttendance
) {
  try {
    const attendanceRef = collection(db, COLLECTIONS.users, userId, COLLECTIONS.attendance);
    const docRef = await addDoc(attendanceRef, {
      ...attendance,
      createdAt: Timestamp.now(),
    });
    return docRef.id;
  } catch (error) {
    console.error('Error adding attendance:', error);
    throw error;
  }
}

export async function getAttendance(userId: string): Promise<LessonAttendance[]> {
  try {
    const attendanceRef = collection(db, COLLECTIONS.users, userId, COLLECTIONS.attendance);
    const querySnapshot = await getDocs(attendanceRef);
    return querySnapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        lessonId: data.lessonId,
        date: data.date,
        attended: data.attended,
      } as LessonAttendance;
    });
  } catch (error) {
    console.error('Error getting attendance:', error);
    throw error;
  }
}

export async function updateAttendance(
  userId: string,
  attendanceId: string,
  attended: boolean
) {
  try {
    const attendanceRef = doc(
      db,
      COLLECTIONS.users,
      userId,
      COLLECTIONS.attendance,
      attendanceId
    );
    await updateDoc(attendanceRef, { attended, updatedAt: Timestamp.now() });
  } catch (error) {
    console.error('Error updating attendance:', error);
    throw error;
  }
}

// ============================================
// Quran Reading Progress Management
// ============================================

export async function addQuranEntry(
  userId: string,
  entry: QuranEntry
) {
  try {
    const quranRef = collection(db, COLLECTIONS.users, userId, COLLECTIONS.quranEntries);
    const docRef = await addDoc(quranRef, {
      ...entry,
      createdAt: Timestamp.now(),
    });
    return docRef.id;
  } catch (error) {
    console.error('Error adding quran entry:', error);
    throw error;
  }
}

export async function getQuranEntries(userId: string): Promise<QuranEntry[]> {
  try {
    const quranRef = collection(db, COLLECTIONS.users, userId, COLLECTIONS.quranEntries);
    const querySnapshot = await getDocs(quranRef);
    return querySnapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        date: data.date,
        pages: data.pages,
        verses: data.verses,
      } as QuranEntry;
    });
  } catch (error) {
    console.error('Error getting quran entries:', error);
    throw error;
  }
}

export async function updateQuranEntry(
  userId: string,
  entryId: string,
  pages: number,
  verses: number
) {
  try {
    const quranRef = doc(
      db,
      COLLECTIONS.users,
      userId,
      COLLECTIONS.quranEntries,
      entryId
    );
    await updateDoc(quranRef, { pages, verses, updatedAt: Timestamp.now() });
  } catch (error) {
    console.error('Error updating quran entry:', error);
    throw error;
  }
}

// ============================================
// Settings Management
// ============================================

export async function updateSettings(userId: string, settings: Settings) {
  try {
    const userRef = doc(db, COLLECTIONS.users, userId);
    await updateDoc(userRef, {
      settings,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('Error updating settings:', error);
    throw error;
  }
}

export async function getSettings(userId: string): Promise<Settings> {
  try {
    const userRef = doc(db, COLLECTIONS.users, userId);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      return userSnap.data().settings || DEFAULT_SETTINGS;
    }
    return DEFAULT_SETTINGS;
  } catch (error) {
    console.error('Error getting settings:', error);
    return DEFAULT_SETTINGS;
  }
}
