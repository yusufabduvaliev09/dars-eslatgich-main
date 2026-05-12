import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, BookOpen, CheckCircle2, Plus, Minus, TrendingUp } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { useAppData } from '@/hooks/useAppData';
import { todayKey } from '@/lib/storage';
import {
  calcTaskStreak,
  lastNDaysCompletionRate,
  lastNDaysQuran,
  attendanceStats,
  totalQuran,
} from '@/lib/stats';
import { WEEKDAYS, type Weekday } from '@/lib/types';
import { cn } from '@/lib/utils';

const RANGE_OPTIONS = [
  { label: '7 kun', days: 7 },
  { label: '30 kun', days: 30 },
  { label: '90 kun', days: 90 },
];

const Stats = () => {
  const {
    lessons,
    tasks,
    completions,
    attendance,
    quran,
    setLessonAttendance,
    getAttendance,
    addQuranToday,
    loaded,
  } = useAppData();

  const [range, setRange] = useState(7);

  const streak = useMemo(() => calcTaskStreak(completions), [completions]);
  const taskRates = useMemo(
    () => lastNDaysCompletionRate(completions, tasks.length, range),
    [completions, tasks.length, range]
  );
  const quranSeries = useMemo(() => lastNDaysQuran(quran, range), [quran, range]);
  const attStats = useMemo(() => attendanceStats(attendance, range), [attendance, range]);
  const quranTotal = useMemo(() => totalQuran(quran), [quran]);

  const dk = todayKey();
  const todayQuran = quran.find((q) => q.date === dk);

  const todayWeekday = new Date().getDay() as Weekday;
  const todayLessons = useMemo(
    () =>
      lessons
        .filter((l) => l.weekday === todayWeekday)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [lessons, todayWeekday]
  );

  const avgTaskRate =
    taskRates.length > 0
      ? Math.round(
          (taskRates.reduce((a, b) => a + b.rate, 0) / taskRates.length) * 100
        )
      : 0;

  const maxQuranPages = Math.max(1, ...quranSeries.map((q) => q.pages));

  if (!loaded) {
    return (
      <AppShell>
        <div className="p-8 text-muted-foreground animate-pulse-soft">Yuklanmoqda...</div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        greeting="Ko'rsatkichlar"
        title="Statistika"
        subtitle="Amallar — qalb oynasi"
      />

      <div className="px-5 space-y-6 pb-4">
        {/* Streak + xulosa */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 gap-3"
        >
          <div className="rounded-3xl gradient-primary p-5 text-primary-foreground shadow-elevated relative overflow-hidden">
            <Flame className="w-5 h-5 opacity-80" strokeWidth={1.8} />
            <div className="mt-3">
              <div className="font-display text-4xl font-light tabular-nums">{streak}</div>
              <div className="text-[11px] uppercase tracking-wider opacity-90 font-semibold mt-1">
                kun ketma-ket
              </div>
            </div>
          </div>
          <div className="rounded-3xl gradient-card border border-border/40 p-5 shadow-soft">
            <TrendingUp className="w-5 h-5 text-primary" strokeWidth={1.8} />
            <div className="mt-3">
              <div className="font-display text-4xl font-light tabular-nums text-foreground">
                {avgTaskRate}%
              </div>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mt-1">
                {range} kunlik o'rtacha
              </div>
            </div>
          </div>
        </motion.div>

        {/* Davr tanlash */}
        <div className="flex gap-2">
          {RANGE_OPTIONS.map((r) => (
            <button
              key={r.days}
              onClick={() => setRange(r.days)}
              className={cn(
                'flex-1 text-xs font-semibold py-2 rounded-full border transition-spring',
                range === r.days
                  ? 'bg-primary text-primary-foreground border-primary shadow-soft'
                  : 'bg-card text-muted-foreground border-border/40 hover:border-primary/40'
              )}
            >
              {r.label}
            </button>
          ))}
        </div>

        {/* Vazifalar grafigi */}
        <section className="rounded-3xl gradient-card border border-border/40 p-5 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-lg font-medium">Kunlik amallar</h3>
              <p className="text-[11px] text-muted-foreground font-medium">
                Har kuni bajarilganlik foizi
              </p>
            </div>
            <CheckCircle2 className="w-5 h-5 text-primary" strokeWidth={1.8} />
          </div>
          <div className="flex items-end gap-1 h-28">
            {taskRates.map((d, i) => {
              const h = Math.max(4, Math.round(d.rate * 100));
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full flex-1 flex items-end">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${h}%` }}
                      transition={{ delay: i * 0.015, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                      className={cn(
                        'w-full rounded-t-md',
                        d.rate >= 0.99
                          ? 'bg-primary'
                          : d.rate > 0
                          ? 'bg-primary/50'
                          : 'bg-muted'
                      )}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Qur'on hisobi */}
        <section className="rounded-3xl gradient-card border border-border/40 p-5 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-lg font-medium">Qur'on tilovati</h3>
              <p className="text-[11px] text-muted-foreground font-medium">
                Bugungi kun uchun kiriting
              </p>
            </div>
            <BookOpen className="w-5 h-5 text-primary" strokeWidth={1.8} />
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <Counter
              label="Sahifa"
              value={todayQuran?.pages ?? 0}
              onAdd={(d) => addQuranToday(d, 0)}
              steps={[1, 5]}
            />
            <Counter
              label="Oyat"
              value={todayQuran?.verses ?? 0}
              onAdd={(d) => addQuranToday(0, d)}
              steps={[1, 10]}
            />
          </div>

          <div className="flex items-end gap-1 h-20">
            {quranSeries.map((d, i) => {
              const h = Math.max(3, Math.round((d.pages / maxQuranPages) * 100));
              return (
                <div key={d.date} className="flex-1 flex items-end">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${h}%` }}
                    transition={{ delay: i * 0.015, duration: 0.5 }}
                    className={cn(
                      'w-full rounded-t-md',
                      d.pages > 0 ? 'bg-primary/70' : 'bg-muted'
                    )}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex justify-between mt-3 text-[11px] text-muted-foreground font-medium">
            <span>{range} kun</span>
            <span>
              Jami: <b className="text-foreground tabular-nums">{quranTotal.pages}</b> sahifa ·{' '}
              <b className="text-foreground tabular-nums">{quranTotal.verses}</b> oyat
            </span>
          </div>
        </section>

        {/* Davomat */}
        <section className="rounded-3xl gradient-card border border-border/40 p-5 shadow-soft">
          <div className="flex items-center justify-between mb-1">
            <div>
              <h3 className="font-display text-lg font-medium">Darslar davomati</h3>
              <p className="text-[11px] text-muted-foreground font-medium">
                Bugungi darslarni belgilang
              </p>
            </div>
            <div className="text-right">
              <div className="font-display text-2xl tabular-nums text-primary">
                {Math.round(attStats.rate * 100)}%
              </div>
              <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                {attStats.attended}/{attStats.total} dars
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {todayLessons.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                Bugun darslar yo'q
              </p>
            ) : (
              todayLessons.map((l) => {
                const att = getAttendance(l.id, dk);
                return (
                  <div
                    key={l.id}
                    className="flex items-center gap-3 rounded-2xl border border-border/40 p-3 bg-card/50"
                  >
                    <div className="font-display text-sm tabular-nums text-muted-foreground min-w-[42px]">
                      {l.time}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-display font-medium text-sm truncate">{l.title}</div>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => setLessonAttendance(l.id, dk, true)}
                        className={cn(
                          'px-3 py-1.5 rounded-full text-[11px] font-semibold transition-spring',
                          att === true
                            ? 'bg-primary text-primary-foreground shadow-soft'
                            : 'bg-secondary text-secondary-foreground hover:bg-primary/15'
                        )}
                      >
                        Qatnashdim
                      </button>
                      <button
                        onClick={() => setLessonAttendance(l.id, dk, false)}
                        className={cn(
                          'px-3 py-1.5 rounded-full text-[11px] font-semibold transition-spring',
                          att === false
                            ? 'bg-destructive text-destructive-foreground shadow-soft'
                            : 'bg-secondary text-secondary-foreground hover:bg-destructive/15'
                        )}
                      >
                        Yo'q
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
};

function Counter({
  label,
  value,
  onAdd,
  steps,
}: {
  label: string;
  value: number;
  onAdd: (delta: number) => void;
  steps: number[];
}) {
  return (
    <div className="rounded-2xl border border-border/50 p-3 bg-card/60">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">
        {label}
      </div>
      <div className="flex items-center justify-between">
        <span className="font-display text-3xl font-light tabular-nums text-foreground">
          {value}
        </span>
        <div className="flex gap-1">
          <Button
            size="icon"
            variant="outline"
            onClick={() => onAdd(-steps[0])}
            className="w-8 h-8 rounded-full"
          >
            <Minus className="w-3.5 h-3.5" />
          </Button>
          <Button
            size="icon"
            onClick={() => onAdd(steps[0])}
            className="w-8 h-8 rounded-full gradient-primary text-primary-foreground border-0"
          >
            <Plus className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
      <div className="flex gap-1 mt-2">
        {steps.map((s) => (
          <button
            key={s}
            onClick={() => onAdd(s)}
            className="flex-1 text-[10px] font-semibold py-1 rounded-full bg-secondary text-secondary-foreground hover:bg-primary/15 transition-smooth"
          >
            +{s}
          </button>
        ))}
      </div>
    </div>
  );
}

export default Stats;
