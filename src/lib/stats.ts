import type { TaskCompletion, LessonAttendance, QuranEntry, DailyTask } from './types';
import { todayKey } from './storage';

export function dateKeyOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return todayKey(d);
}

/** Bugundan boshlab orqaga qarab ketma-ket nechta kunda kamida bitta vazifa bajarilgan */
export function calcTaskStreak(completions: TaskCompletion[]): number {
  if (completions.length === 0) return 0;
  const set = new Set(completions.map((c) => c.date));
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    const k = dateKeyOffset(i);
    if (set.has(k)) streak++;
    else if (i === 0) {
      // bugun bo'sh — kechagi kundan boshlaymiz
      continue;
    } else break;
  }
  return streak;
}

/** So'nggi N kundagi har kun uchun bajarilgan vazifa foizi (0..1) */
export function lastNDaysCompletionRate(
  completions: TaskCompletion[],
  totalTasks: number,
  n: number
): { date: string; rate: number; done: number }[] {
  const out: { date: string; rate: number; done: number }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const k = dateKeyOffset(i);
    const done = completions.filter((c) => c.date === k).length;
    const rate = totalTasks > 0 ? Math.min(1, done / totalTasks) : 0;
    out.push({ date: k, rate, done });
  }
  return out;
}

export function lastNDaysQuran(
  entries: QuranEntry[],
  n: number
): { date: string; pages: number; verses: number }[] {
  const out: { date: string; pages: number; verses: number }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const k = dateKeyOffset(i);
    const e = entries.find((q) => q.date === k);
    out.push({ date: k, pages: e?.pages ?? 0, verses: e?.verses ?? 0 });
  }
  return out;
}

export function attendanceStats(
  attendance: LessonAttendance[],
  days: number
): { total: number; attended: number; rate: number } {
  const cutoff = dateKeyOffset(days - 1);
  const recent = attendance.filter((a) => a.date >= cutoff);
  const total = recent.length;
  const attended = recent.filter((a) => a.attended).length;
  return { total, attended, rate: total > 0 ? attended / total : 0 };
}

export function totalQuran(entries: QuranEntry[]): { pages: number; verses: number } {
  return entries.reduce(
    (acc, e) => ({ pages: acc.pages + e.pages, verses: acc.verses + e.verses }),
    { pages: 0, verses: 0 }
  );
}
