import type { Lesson, DailyTask, TaskCompletion, QuranEntry, LessonAttendance, Weekday } from './types';
import { WEEKDAYS } from './types';
import { calcTaskStreak } from './stats';
import { todayKey } from './storage';

function dateKeyOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return todayKey(d);
}

export function buildUserContext(args: {
  lessons: Lesson[];
  tasks: DailyTask[];
  completions: TaskCompletion[];
  quran: QuranEntry[];
}): string {
  const { lessons, tasks, completions, quran } = args;
  const dk = todayKey();
  const todayWd = new Date().getDay() as Weekday;
  const todayName = WEEKDAYS.find((w) => w.value === todayWd)?.full ?? '';

  const todayLessons = lessons
    .filter((l) => l.weekday === todayWd)
    .sort((a, b) => a.time.localeCompare(b.time));

  const doneToday = completions.filter((c) => c.date === dk);
  const doneTitles = doneToday
    .map((c) => tasks.find((t) => t.id === c.taskId)?.title)
    .filter(Boolean);
  const undoneTitles = tasks
    .filter((t) => !doneToday.some((c) => c.taskId === t.id))
    .map((t) => t.title);

  const streak = calcTaskStreak(completions);
  const todayQuran = quran.find((q) => q.date === dk);

  const lines: string[] = [];
  lines.push(`Bugun: ${todayName} (${dk})`);
  lines.push(`Streak: ${streak} kun ketma-ket`);
  if (todayLessons.length) {
    lines.push(
      `Bugungi darslar (${todayLessons.length}): ${todayLessons
        .map((l) => `${l.time} — ${l.title}`)
        .join('; ')}`
    );
  } else {
    lines.push('Bugungi darslar: yo\'q');
  }
  if (tasks.length) {
    lines.push(
      `Vazifalar: ${doneToday.length}/${tasks.length} bajarildi.` +
        (doneTitles.length ? ` Bajarilgan: ${doneTitles.join(', ')}.` : '') +
        (undoneTitles.length ? ` Qolgan: ${undoneTitles.join(', ')}.` : '')
    );
  } else {
    lines.push('Vazifalar ro\'yxati bo\'sh');
  }
  if (todayQuran && (todayQuran.pages || todayQuran.verses)) {
    lines.push(`Bugungi Qur'on: ${todayQuran.pages} sahifa, ${todayQuran.verses} oyat`);
  } else {
    lines.push("Bugun Qur'on tilovati hali yo'q");
  }
  return lines.join('\n');
}

export function buildWeeklyContext(args: {
  lessons: Lesson[];
  tasks: DailyTask[];
  completions: TaskCompletion[];
  quran: QuranEntry[];
  attendance: LessonAttendance[];
}): string {
  const { lessons, tasks, completions, quran, attendance } = args;
  const lines: string[] = [];

  const streak = calcTaskStreak(completions);
  lines.push(`Hozirgi streak: ${streak} kun`);
  lines.push(`Vazifalar ro'yxati: ${tasks.length} ta — ${tasks.map(t => t.title).join(', ') || 'yo\'q'}`);
  lines.push('');
  lines.push('SO\'NGGI 7 KUN — har kun:');

  const dayLabels = ['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba'];
  let totalDone = 0;
  let totalPossible = 0;
  let bestDay = { name: '', rate: -1 };
  let worstDay = { name: '', rate: 2 };
  const weekTaskMisses: Record<string, number> = {};

  for (let i = 6; i >= 0; i--) {
    const dk = dateKeyOffset(i);
    const d = new Date();
    d.setDate(d.getDate() - i);
    const wd = d.getDay();
    const wdName = dayLabels[wd];

    const dayDone = completions.filter(c => c.date === dk);
    const doneIds = new Set(dayDone.map(c => c.taskId));
    const rate = tasks.length > 0 ? dayDone.length / tasks.length : 0;
    const dayQuran = quran.find(q => q.date === dk);

    const dayLessons = lessons.filter(l => l.weekday === wd);
    const dayAtt = attendance.filter(a => a.date === dk);
    const attended = dayAtt.filter(a => a.attended).length;

    totalDone += dayDone.length;
    totalPossible += tasks.length;

    if (tasks.length > 0) {
      if (rate > bestDay.rate) bestDay = { name: `${wdName} (${dk})`, rate };
      if (rate < worstDay.rate) worstDay = { name: `${wdName} (${dk})`, rate };
    }

    // qolgan vazifalarni hisoblash
    tasks.forEach(t => {
      if (!doneIds.has(t.id)) {
        weekTaskMisses[t.title] = (weekTaskMisses[t.title] ?? 0) + 1;
      }
    });

    const parts: string[] = [];
    parts.push(`vazifa ${dayDone.length}/${tasks.length} (${Math.round(rate * 100)}%)`);
    if (dayLessons.length > 0) {
      parts.push(`darslar ${attended}/${dayLessons.length}`);
    }
    if (dayQuran && (dayQuran.pages || dayQuran.verses)) {
      parts.push(`Qur'on ${dayQuran.pages}s ${dayQuran.verses}o`);
    } else {
      parts.push("Qur'on yo'q");
    }
    lines.push(`- ${wdName} ${dk}: ${parts.join(', ')}`);
  }

  lines.push('');
  const overallRate = totalPossible > 0 ? Math.round((totalDone / totalPossible) * 100) : 0;
  lines.push(`Haftalik o'rtacha: ${overallRate}% (${totalDone}/${totalPossible})`);
  if (bestDay.rate >= 0) lines.push(`Eng yaxshi kun: ${bestDay.name} (${Math.round(bestDay.rate * 100)}%)`);
  if (worstDay.rate <= 1) lines.push(`Eng yomon kun: ${worstDay.name} (${Math.round(worstDay.rate * 100)}%)`);

  // Eng ko'p tashlab ketilgan vazifalar
  const missEntries = Object.entries(weekTaskMisses).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  if (missEntries.length) {
    lines.push('Eng ko\'p tashlangan vazifalar (haftada):');
    missEntries.slice(0, 5).forEach(([title, n]) => {
      lines.push(`  - "${title}" — ${n}/7 kun bajarilmadi`);
    });
  }

  // Davomat haftalik
  const weekAtt = attendance.filter(a => a.date >= dateKeyOffset(6));
  if (weekAtt.length > 0) {
    const att = weekAtt.filter(a => a.attended).length;
    lines.push(`Darslar davomati (haftada): ${att}/${weekAtt.length} (${Math.round((att / weekAtt.length) * 100)}%)`);
  }

  // Qur'on haftalik
  const weekQuran = quran.filter(q => q.date >= dateKeyOffset(6));
  const totalPages = weekQuran.reduce((a, b) => a + b.pages, 0);
  const totalVerses = weekQuran.reduce((a, b) => a + b.verses, 0);
  const quranDays = weekQuran.filter(q => q.pages > 0 || q.verses > 0).length;
  lines.push(`Qur'on (haftada): ${totalPages} sahifa, ${totalVerses} oyat — ${quranDays}/7 kun`);

  return lines.join('\n');
}
