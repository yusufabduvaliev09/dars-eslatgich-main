import { useEffect, useState, useCallback } from 'react';
import { auth } from '@/integrations/firebase/config';
import * as firestore from '@/integrations/firebase/firestore';
import { initializePushNotifications, registerFCMTokenForUser } from '@/lib/pushNotifications';
import { rescheduleAll } from '@/lib/notifications';
import type { Lesson, DailyTask, TaskCompletion, Settings, LessonAttendance, QuranEntry } from '@/lib/types';
import { DEFAULT_SETTINGS } from '@/lib/types';
import type { User } from 'firebase/auth';

export function useAppData() {
  const [user, setUser] = useState<User | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [completions, setCompletions] = useState<TaskCompletion[]>([]);
  const [attendance, setAttendance] = useState<LessonAttendance[]>([]);
  const [quran, setQuran] = useState<QuranEntry[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        // Initialize push notifications
        try {
          await initializePushNotifications();
          await registerFCMTokenForUser();
        } catch (error) {
          console.error('Error initializing notifications:', error);
        }

        // Load data from Firestore
        loadAllData(currentUser.uid);
      } else {
        // Clear data on sign out
        setLessons([]);
        setTasks([]);
        setCompletions([]);
        setAttendance([]);
        setQuran([]);
        setSettings(DEFAULT_SETTINGS);
        setLoaded(false);
      }
    });

    return unsubscribe;
  }, []);

  const loadAllData = useCallback(async (userId: string) => {
    setLoading(true);
    try {
      const [l, t, c, s, a, q] = await Promise.all([
        firestore.getLessons(userId),
        firestore.getTasks(userId),
        firestore.getCompletions(userId),
        firestore.getSettings(userId),
        firestore.getAttendance(userId),
        firestore.getQuranEntries(userId),
      ]);

      setLessons(l);
      setTasks(t);
      setCompletions(c);
      setSettings(s);
      setAttendance(a);
      setQuran(q);
      setLoaded(true);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const reschedule = useCallback(
    (l: Lesson[], t: DailyTask[], s: Settings) => {
      rescheduleAll(l, t, s).catch(() => {});
    },
    []
  );

  const updateLessons = useCallback(
    async (next: Lesson[]) => {
      if (!user) return;
      setLessons(next);
      await Promise.all([
        ...next.map((lesson) =>
          lesson.id
            ? firestore.updateLesson(user.uid, lesson.id, lesson)
            : firestore.addLesson(user.uid, lesson)
        ),
      ]);
      reschedule(next, tasks, settings);
    },
    [user, tasks, settings, reschedule]
  );

  const updateTasks = useCallback(
    async (next: DailyTask[]) => {
      if (!user) return;
      setTasks(next);
      await Promise.all([
        ...next.map((task) =>
          task.id
            ? firestore.updateTask(user.uid, task.id, task)
            : firestore.addTask(user.uid, task)
        ),
      ]);
      reschedule(lessons, next, settings);
    },
    [user, lessons, settings, reschedule]
  );

  const updateSettings = useCallback(
    async (next: Settings) => {
      if (!user) return;
      setSettings(next);
      await firestore.updateSettings(user.uid, next);
      reschedule(lessons, tasks, next);
    },
    [user, lessons, tasks, reschedule]
  );

  const toggleCompletion = useCallback(
    async (taskId: string) => {
      if (!user) return;

      const todayKey = getTodayKey();
      const exists = completions.some(
        (c) => c.taskId === taskId && c.date === todayKey
      );

      if (exists) {
        await firestore.removeCompletion(user.uid, taskId, todayKey);
        setCompletions(
          completions.filter(
            (c) => !(c.taskId === taskId && c.date === todayKey)
          )
        );
      } else {
        await firestore.addCompletion(user.uid, {
          taskId,
          date: todayKey,
        });
        setCompletions([...completions, { taskId, date: todayKey }]);
      }
    },
    [user, completions]
  );

  const isCompletedToday = useCallback(
    (taskId: string) => {
      const todayKey = getTodayKey();
      return completions.some((c) => c.taskId === taskId && c.date === todayKey);
    },
    [completions]
  );

  const toggleAttendance = useCallback(
    async (lessonId: string, date: string) => {
      if (!user) return;

      const existing = attendance.find(
        (a) => a.lessonId === lessonId && a.date === date
      );

      if (existing) {
        // Update existing attendance
        const newAttendance = attendance.filter(
          (a) => !(a.lessonId === lessonId && a.date === date)
        );
        setAttendance(newAttendance);
      } else {
        await firestore.addAttendance(user.uid, {
          lessonId,
          date,
          attended: true,
        });
        setAttendance([
          ...attendance,
          { lessonId, date, attended: true },
        ]);
      }
    },
    [user, attendance]
  );

  const getAttendance = useCallback(
    (lessonId: string, date: string): boolean | undefined => {
      const rec = attendance.find((a) => a.lessonId === lessonId && a.date === date);
      return rec?.attended;
    },
    [attendance]
  );

  const setQuranToday = useCallback(
    async (pages: number, verses: number) => {
      if (!user) return;

      const dk = getTodayKey();
      const existingIndex = quran.findIndex((q) => q.date === dk);

      if (pages === 0 && verses === 0) {
        // Remove entry
        if (existingIndex >= 0) {
          const newQuran = quran.filter((_, i) => i !== existingIndex);
          setQuran(newQuran);
          // Also delete from Firestore if needed
        }
      } else {
        // Update or create entry
        if (existingIndex >= 0) {
          const newQuran = [...quran];
          newQuran[existingIndex] = { date: dk, pages, verses };
          setQuran(newQuran);
        } else {
          await firestore.addQuranEntry(user.uid, { date: dk, pages, verses });
          setQuran([...quran, { date: dk, pages, verses }]);
        }
      }
    },
    [user, quran]
  );

  const addQuranToday = useCallback(
    async (deltaPages: number, deltaVerses: number) => {
      if (!user) return;

      const dk = getTodayKey();
      const existing = quran.find((q) => q.date === dk);
      const pages = Math.max(0, (existing?.pages ?? 0) + deltaPages);
      const verses = Math.max(0, (existing?.verses ?? 0) + deltaVerses);

      await setQuranToday(pages, verses);
    },
    [user, quran, setQuranToday]
  );

  const deleteLesson = useCallback(
    async (lessonId: string) => {
      if (!user) return;
      await firestore.deleteLesson(user.uid, lessonId);
      setLessons(lessons.filter((l) => l.id !== lessonId));
    },
    [user, lessons]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      if (!user) return;
      await firestore.deleteTask(user.uid, taskId);
      setTasks(tasks.filter((t) => t.id !== taskId));
    },
    [user, tasks]
  );

  return {
    lessons,
    tasks,
    settings,
    completions,
    attendance,
    quran,
    loaded,
    loading,
    updateLessons,
    updateTasks,
    updateSettings,
    toggleCompletion,
    isCompletedToday,
    toggleAttendance,
    getAttendance,
    setQuranToday,
    addQuranToday,
    deleteLesson,
    deleteTask,
  };
}

function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayKey(date = new Date()): string {
  return getTodayKey(date);
}
