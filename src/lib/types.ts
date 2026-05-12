export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Yakshanba ... 6 = Shanba (JS standart)

export const WEEKDAYS: { value: Weekday; short: string; full: string }[] = [
  { value: 1, short: 'Du', full: 'Dushanba' },
  { value: 2, short: 'Se', full: 'Seshanba' },
  { value: 3, short: 'Ch', full: 'Chorshanba' },
  { value: 4, short: 'Pa', full: 'Payshanba' },
  { value: 5, short: 'Ju', full: 'Juma' },
  { value: 6, short: 'Sh', full: 'Shanba' },
  { value: 0, short: 'Ya', full: 'Yakshanba' },
];

export interface Lesson {
  id: string;
  title: string;
  teacher?: string;
  weekday: Weekday;
  time: string; // "HH:mm"
  durationMin: number;
  notes?: string;
  createdAt: number;
}

export interface DailyTask {
  id: string;
  title: string;
  emoji?: string;
  createdAt: number;
}

export interface TaskCompletion {
  taskId: string;
  date: string; // "YYYY-MM-DD"
}

export interface LessonAttendance {
  lessonId: string;
  date: string; // "YYYY-MM-DD"
  attended: boolean;
}

export interface QuranEntry {
  date: string; // "YYYY-MM-DD"
  pages: number;
  verses: number;
}

export interface Settings {
  reminderMinutesBefore: number;
  morningPlanTime: string; // "HH:mm"
  morningPlanEnabled: boolean;
  notificationsEnabled: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  reminderMinutesBefore: 5,
  morningPlanTime: '06:00',
  morningPlanEnabled: true,
  notificationsEnabled: true,
};
