import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import type { Lesson, DailyTask, Settings, Weekday } from './types';

const isNative = Capacitor.isNativePlatform();

export async function ensurePermission(): Promise<boolean> {
  if (!isNative) return false;
  try {
    const status = await LocalNotifications.checkPermissions();
    if (status.display === 'granted') return true;
    const req = await LocalNotifications.requestPermissions();
    return req.display === 'granted';
  } catch {
    return false;
  }
}

export async function clearAll(): Promise<void> {
  if (!isNative) return;
  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({ notifications: pending.notifications });
    }
  } catch {
    // ignore
  }
}

function nextOccurrence(weekday: Weekday, time: string): Date {
  const [h, m] = time.split(':').map(Number);
  const now = new Date();
  const result = new Date(now);
  result.setHours(h, m, 0, 0);
  // weekday: 0=Sun..6=Sat (matches Date.getDay())
  let diff = (weekday - now.getDay() + 7) % 7;
  if (diff === 0 && result.getTime() <= now.getTime()) {
    diff = 7;
  }
  result.setDate(now.getDate() + diff);
  return result;
}

/**
 * Barcha rejalashtirilgan bildirishnomalarni qayta tuzadi.
 * - Har dars uchun: boshlanishidan N daqiqa avval, har hafta takrorlanadi.
 * - Ertalabki kun rejasi: har kuni belgilangan vaqtda, bugungi darslar va vazifalar bilan.
 */
export async function rescheduleAll(
  lessons: Lesson[],
  tasks: DailyTask[],
  settings: Settings
): Promise<void> {
  if (!isNative) return;
  if (!settings.notificationsEnabled) {
    await clearAll();
    return;
  }
  const ok = await ensurePermission();
  if (!ok) return;

  await clearAll();

  const notifications: any[] = [];
  let id = 1;

  // Dars eslatmalari
  for (const lesson of lessons) {
    const occur = nextOccurrence(lesson.weekday, lesson.time);
    const remindAt = new Date(occur.getTime() - settings.reminderMinutesBefore * 60 * 1000);
    if (remindAt.getTime() <= Date.now()) continue;

    notifications.push({
      id: id++,
      title: `📚 ${lesson.title}`,
      body: `${settings.reminderMinutesBefore} daqiqadan so'ng dars boshlanadi${lesson.teacher ? ` — ${lesson.teacher}` : ''}`,
      schedule: {
        at: remindAt,
        repeats: true,
        every: 'week' as const,
      },
      sound: undefined,
    });
  }

  // Ertalabki kun rejasi (kunlik takrorlanuvchi)
  if (settings.morningPlanEnabled) {
    const [h, m] = settings.morningPlanTime.split(':').map(Number);
    const morning = new Date();
    morning.setHours(h, m, 0, 0);
    if (morning.getTime() <= Date.now()) {
      morning.setDate(morning.getDate() + 1);
    }

    // Bugungi darslarni ko'rsatamiz (ertangi kun uchun rejalashtiriladi shuning uchun ertangi kun darslari)
    const targetWeekday = morning.getDay() as Weekday;
    const todayLessons = lessons
      .filter((l) => l.weekday === targetWeekday)
      .sort((a, b) => a.time.localeCompare(b.time));

    let body = '';
    if (todayLessons.length > 0) {
      body = todayLessons.map((l) => `${l.time} — ${l.title}`).join('\n');
    } else {
      body = "Bugun rejalashtirilgan dars yo'q";
    }
    if (tasks.length > 0) {
      body += `\n\n📋 ${tasks.length} ta kunlik vazifa`;
    }

    notifications.push({
      id: id++,
      title: '🌅 Bugungi reja',
      body,
      schedule: {
        at: morning,
        repeats: true,
        every: 'day' as const,
      },
    });
  }

  // Kunlik tahlil eslatmasi — har kuni 21:00
  const evening = new Date();
  evening.setHours(21, 0, 0, 0);
  if (evening.getTime() <= Date.now()) {
    evening.setDate(evening.getDate() + 1);
  }
  notifications.push({
    id: id++,
    title: '🌙 Kunlik tahlil vaqti',
    body: 'Bugungi natijalarni Murabbiy bilan ko\'rib chiqing',
    schedule: {
      at: evening,
      repeats: true,
      every: 'day' as const,
    },
  });

  // Haftalik tergov — har juma 19:00
  const friday = nextOccurrence(5 as Weekday, '19:00');
  notifications.push({
    id: id++,
    title: '🔍 Haftalik tergov',
    body: 'Murabbiy haftangizni chuqur tahlil qiladi. Hozir oching.',
    schedule: {
      at: friday,
      repeats: true,
      every: 'week' as const,
    },
  });

  if (notifications.length > 0) {
    await LocalNotifications.schedule({ notifications });
  }
}
