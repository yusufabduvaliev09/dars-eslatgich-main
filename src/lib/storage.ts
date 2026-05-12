import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';
import type { Lesson, DailyTask, TaskCompletion, Settings, LessonAttendance, QuranEntry } from './types';
import { DEFAULT_SETTINGS } from './types';

const isNative = Capacitor.isNativePlatform();

async function getRaw(key: string): Promise<string | null> {
  if (isNative) {
    const { value } = await Preferences.get({ key });
    return value;
  }
  return localStorage.getItem(key);
}

async function setRaw(key: string, value: string): Promise<void> {
  if (isNative) {
    await Preferences.set({ key, value });
    return;
  }
  localStorage.setItem(key, value);
}

async function getJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await getRaw(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function setJSON<T>(key: string, value: T): Promise<void> {
  await setRaw(key, JSON.stringify(value));
}

const KEYS = {
  lessons: 'idars.lessons',
  tasks: 'idars.tasks',
  completions: 'idars.completions',
  settings: 'idars.settings',
  attendance: 'idars.attendance',
  quran: 'idars.quran',
};

export const storage = {
  getLessons: () => getJSON<Lesson[]>(KEYS.lessons, []),
  saveLessons: (lessons: Lesson[]) => setJSON(KEYS.lessons, lessons),

  getTasks: () => getJSON<DailyTask[]>(KEYS.tasks, []),
  saveTasks: (tasks: DailyTask[]) => setJSON(KEYS.tasks, tasks),

  getCompletions: () => getJSON<TaskCompletion[]>(KEYS.completions, []),
  saveCompletions: (completions: TaskCompletion[]) =>
    setJSON(KEYS.completions, completions),

  getAttendance: () => getJSON<LessonAttendance[]>(KEYS.attendance, []),
  saveAttendance: (a: LessonAttendance[]) => setJSON(KEYS.attendance, a),

  getQuran: () => getJSON<QuranEntry[]>(KEYS.quran, []),
  saveQuran: (q: QuranEntry[]) => setJSON(KEYS.quran, q),

  getSettings: async (): Promise<Settings> => {
    const s = await getJSON<Partial<Settings>>(KEYS.settings, {});
    return { ...DEFAULT_SETTINGS, ...s };
  },
  saveSettings: (settings: Settings) => setJSON(KEYS.settings, settings),
};

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
