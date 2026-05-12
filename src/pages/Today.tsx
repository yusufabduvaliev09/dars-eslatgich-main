import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Plus, BookOpen, ListChecks, Sparkles, Flame, BarChart3 } from 'lucide-react';
import { motion } from 'framer-motion';
import { AppShell } from '@/components/AppShell';
import { PageHeader } from '@/components/PageHeader';
import { IslamicStar, OrnamentDivider } from '@/components/IslamicStar';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useAppData } from '@/hooks/useAppData';
import { calcTaskStreak } from '@/lib/stats';
import { todayKey } from '@/lib/storage';
import type { Lesson, Weekday } from '@/lib/types';
import { WEEKDAYS } from '@/lib/types';
import { cn } from '@/lib/utils';

function timeUntil(target: Date): string {
  const ms = target.getTime() - Date.now();
  if (ms <= 0) return 'hozir';
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return `${mins} daqiqa qoldi`;
  const hours = Math.floor(mins / 60);
  const restMin = mins % 60;
  if (hours < 24) {
    return restMin > 0
      ? `${hours} soat ${restMin} daq qoldi`
      : `${hours} soat qoldi`;
  }
  const days = Math.floor(hours / 24);
  return `${days} kun qoldi`;
}

function lessonNextOccurrence(lesson: Lesson): Date {
  const [h, m] = lesson.time.split(':').map(Number);
  const now = new Date();
  const result = new Date(now);
  result.setHours(h, m, 0, 0);
  let diff = (lesson.weekday - now.getDay() + 7) % 7;
  if (diff === 0 && result.getTime() <= now.getTime()) diff = 7;
  result.setDate(now.getDate() + diff);
  return result;
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Xayrli kech';
  if (h < 12) return "Xayrli tong";
  if (h < 17) return 'Xayrli kun';
  return 'Xayrli oqshom';
}

const todayDateUz = () => {
  const months = [
    'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun',
    'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'
  ];
  const d = new Date();
  return `${d.getDate()} ${months[d.getMonth()]}`;
};

const Today = () => {
  const navigate = useNavigate();
  const { lessons, tasks, completions, quran, addQuranToday, isCompletedToday, toggleCompletion, loaded } = useAppData();
  const streak = useMemo(() => calcTaskStreak(completions), [completions]);
  const todayQuran = quran.find((q) => q.date === todayKey());

  const todayWeekday = new Date().getDay() as Weekday;
  const todayName = WEEKDAYS.find((w) => w.value === todayWeekday)?.full ?? '';

  // AI tahlil bannerlari uchun shartlar
  const now = new Date();
  const hour = now.getHours();
  const dk = todayKey();
  const lastEvening = typeof window !== 'undefined' ? localStorage.getItem('idars.lastEvening') : null;
  const lastWeekly = typeof window !== 'undefined' ? localStorage.getItem('idars.lastWeekly') : null;
  const showEveningBanner = hour >= 21 && lastEvening !== dk && tasks.length > 0;
  const isFriday = todayWeekday === 5;
  const showWeeklyBanner = isFriday && hour >= 19 && lastWeekly !== dk;

  const todayLessons = useMemo(() => {
    return lessons
      .filter((l) => l.weekday === todayWeekday)
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [lessons, todayWeekday]);

  const nextLesson = useMemo(() => {
    const now = new Date();
    const upcoming = todayLessons.find((l) => {
      const [h, m] = l.time.split(':').map(Number);
      const lessonTime = new Date();
      lessonTime.setHours(h, m, 0, 0);
      return lessonTime.getTime() > now.getTime();
    });
    if (upcoming) return upcoming;
    const sorted = [...lessons].sort(
      (a, b) =>
        lessonNextOccurrence(a).getTime() - lessonNextOccurrence(b).getTime()
    );
    return sorted[0];
  }, [lessons, todayLessons]);

  const completedCount = tasks.filter((t) => isCompletedToday(t.id)).length;
  const taskPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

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
        greeting={getGreeting()}
        title={todayName}
        subtitle={todayDateUz()}
      />

      <div className="px-5 lg:px-0 space-y-7 lg:space-y-0 lg:grid lg:grid-cols-6 lg:gap-5 lg:auto-rows-min">
        {/* Bento bo'limlari — mobil: stack, desktop: 6-col grid */}
        {/* Keyingi dars — chiroyli karta */}
        {nextLesson ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-[28px] gradient-primary p-7 lg:p-9 shadow-elevated text-primary-foreground lg:col-span-4 lg:row-span-2 lg:min-h-[280px]"
          >
            {/* Geometrik dekorativ qatlamlar */}
            <div className="absolute inset-0 opacity-[0.08]">
              <IslamicStar size={300} className="absolute -right-20 -top-20" strokeWidth={0.5} />
            </div>
            <div className="absolute -right-32 -bottom-32 w-64 h-64 rounded-full bg-white/5 blur-2xl" />
            <div className="absolute right-8 top-8 text-white/30">
              <IslamicStar size={28} strokeWidth={1.2} />
            </div>

            <div className="relative">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-1.5 h-1.5 rounded-full bg-white/80 animate-pulse-soft" />
                <p className="text-[11px] uppercase tracking-[0.2em] opacity-90 font-semibold">
                  Keyingi dars
                </p>
              </div>
              <h2 className="font-display text-[28px] font-light leading-[1.15] text-balance pr-12">
                {nextLesson.title}
              </h2>
              {nextLesson.teacher && (
                <p className="text-sm opacity-80 mt-1.5 font-medium">
                  {nextLesson.teacher}
                </p>
              )}
              <div className="flex items-center gap-3 mt-5 pt-5 border-t border-white/15">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 opacity-80" strokeWidth={2} />
                  <span className="font-display font-medium text-lg tabular-nums">
                    {nextLesson.time}
                  </span>
                </div>
                <div className="w-px h-4 bg-white/20" />
                <span className="text-sm opacity-90 font-medium">
                  {timeUntil(lessonNextOccurrence(nextLesson))}
                </span>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.button
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => navigate('/jadval')}
            className="w-full rounded-[28px] gradient-card border border-border/50 p-10 text-center shadow-card transition-spring hover:shadow-elevated hover:scale-[1.01] group lg:col-span-4 lg:row-span-2 lg:min-h-[280px] lg:flex lg:flex-col lg:items-center lg:justify-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-primary/8 flex items-center justify-center mx-auto mb-4 group-hover:bg-primary/12 transition-smooth">
              <BookOpen className="w-7 h-7 text-primary" strokeWidth={1.5} />
            </div>
            <p className="font-display text-xl text-foreground">
              Bismillah, boshlaymiz
            </p>
            <p className="text-sm text-muted-foreground mt-1.5 font-medium">
              Birinchi darsingizni qo'shing
            </p>
          </motion.button>
        )}

        {/* Tezkor statistika widget */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05 }}
          className="grid grid-cols-2 gap-3 lg:col-span-2 lg:grid-cols-1 lg:gap-3"
        >
          <button
            onClick={() => navigate('/statistika')}
            className="rounded-3xl gradient-card border border-border/40 p-4 shadow-soft text-left transition-spring hover:border-primary/40 hover:shadow-card group"
          >
            <div className="flex items-center justify-between">
              <Flame className="w-4 h-4 text-primary" strokeWidth={2} />
              <BarChart3 className="w-3.5 h-3.5 text-muted-foreground/50 group-hover:text-primary transition-smooth" />
            </div>
            <div className="mt-2">
              <div className="font-display text-3xl font-light tabular-nums text-foreground leading-none">
                {streak}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mt-1.5">
                kun ketma-ket
              </div>
            </div>
          </button>

          <div className="rounded-3xl gradient-card border border-border/40 p-4 shadow-soft">
            <div className="flex items-center justify-between">
              <BookOpen className="w-4 h-4 text-primary" strokeWidth={2} />
              <button
                onClick={() => addQuranToday(1, 0)}
                className="w-7 h-7 rounded-full gradient-primary text-primary-foreground flex items-center justify-center shadow-soft active:scale-95 transition-spring"
                aria-label="Sahifa qo'shish"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
              </button>
            </div>
            <div className="mt-2">
              <div className="font-display text-3xl font-light tabular-nums text-foreground leading-none">
                {todayQuran?.pages ?? 0}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mt-1.5">
                bugun sahifa
              </div>
            </div>
          </div>
        </motion.div>

        {/* Murabbiy bilan suhbat — vaqtga qarab o'zgaradi */}
        <motion.button
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08 }}
          onClick={() => navigate('/murabbiy')}
          className={cn(
            "w-full rounded-3xl border p-4 shadow-soft text-left transition-spring hover:shadow-card group lg:col-span-6",
            showWeeklyBanner
              ? "border-destructive/40 bg-gradient-to-br from-destructive/12 via-card to-card animate-pulse-soft"
              : showEveningBanner
              ? "border-primary/40 bg-gradient-to-br from-primary/15 via-card to-card"
              : "border-primary/20 bg-gradient-to-br from-primary/8 via-card to-card hover:border-primary/40"
          )}
        >
          <div className="flex items-center gap-3">
            <div className={cn(
              "w-11 h-11 rounded-2xl flex items-center justify-center shadow-soft shrink-0",
              showWeeklyBanner ? "bg-destructive text-destructive-foreground" : "gradient-primary"
            )}>
              <Sparkles className={cn("w-5 h-5", !showWeeklyBanner && "text-primary-foreground")} strokeWidth={1.8} />
            </div>
            <div className="flex-1 min-w-0">
              {showWeeklyBanner ? (
                <>
                  <p className="font-display font-medium text-base text-foreground leading-tight">
                    🔍 Haftalik tergov vaqti
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 font-medium">
                    Murabbiy 7 kunlik natijangizni chuqur tahlil qiladi
                  </p>
                </>
              ) : showEveningBanner ? (
                <>
                  <p className="font-display font-medium text-base text-foreground leading-tight">
                    🌙 Kunlik tahlil tayyor
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 font-medium">
                    Bugungi natijalarni Murabbiy bilan ko'rib chiqing
                  </p>
                </>
              ) : (
                <>
                  <p className="font-display font-medium text-base text-foreground leading-tight">
                    Murabbiy bilan gaplashing
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 font-medium">
                    Bugungi rejani so'rang yoki nasihat oling
                  </p>
                </>
              )}
            </div>
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-smooth text-primary">
              <Sparkles className="w-3.5 h-3.5" strokeWidth={2} />
            </div>
          </div>
        </motion.button>

        {/* Bugungi darslar */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="lg:col-span-3"
        >
          <div className="flex items-end justify-between mb-4 px-1">
            <div>
              <h3 className="font-display text-2xl font-light text-foreground">
                Bugungi darslar
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5 font-medium">
                {todayLessons.length === 0
                  ? "Reja bo'sh"
                  : `Jami ${todayLessons.length} ta dars`}
              </p>
            </div>
          </div>

          {todayLessons.length === 0 ? (
            <div className="rounded-3xl gradient-card p-7 text-center border border-border/40 shadow-soft">
              <Sparkles className="w-6 h-6 text-primary/40 mx-auto mb-2" strokeWidth={1.5} />
              <p className="text-sm text-muted-foreground font-medium">
                Bugun rejalashtirilgan dars yo'q
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {todayLessons.map((l, idx) => {
                const occur = lessonNextOccurrence(l);
                const isToday = occur.toDateString() === new Date().toDateString();
                const passed = !isToday;
                const isNext = nextLesson?.id === l.id && !passed;

                return (
                  <motion.li
                    key={l.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 + idx * 0.05, duration: 0.4 }}
                    className={cn(
                      'rounded-3xl gradient-card p-4 shadow-soft border transition-spring',
                      isNext
                        ? 'border-primary/40 shadow-card ring-1 ring-primary/10'
                        : 'border-border/40',
                      passed && 'opacity-45'
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={cn(
                          'flex flex-col items-center justify-center min-w-[64px] py-2.5 px-3 rounded-2xl transition-smooth',
                          isNext
                            ? 'gradient-primary text-primary-foreground shadow-soft'
                            : 'bg-secondary text-secondary-foreground'
                        )}
                      >
                        <span className="font-display text-xl font-medium leading-none tabular-nums">
                          {l.time.split(':')[0]}
                        </span>
                        <span className="text-[10px] opacity-70 mt-1 tabular-nums tracking-wider">
                          {l.time.split(':')[1]}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-display text-base font-medium text-foreground truncate leading-tight">
                          {l.title}
                        </p>
                        {l.teacher && (
                          <p className="text-xs text-muted-foreground truncate mt-0.5 font-medium">
                            {l.teacher}
                          </p>
                        )}
                        <p
                          className={cn(
                            'text-[11px] mt-1.5 font-semibold uppercase tracking-wider',
                            passed
                              ? 'text-muted-foreground'
                              : isNext
                              ? 'text-primary'
                              : 'text-muted-foreground'
                          )}
                        >
                          {passed ? "O'tib bo'lgan" : timeUntil(occur)}
                        </p>
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          )}
        </motion.section>

        {tasks.length > 0 && <div className="lg:hidden"><OrnamentDivider /></div>}

        {/* Kunlik amallar */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="lg:col-span-3"
        >
          <div className="flex items-end justify-between mb-4 px-1">
            <div>
              <h3 className="font-display text-2xl font-light text-foreground">
                Kunlik amallar
              </h3>
              {tasks.length > 0 && (
                <p className="text-xs text-muted-foreground mt-0.5 font-medium">
                  {completedCount} dan {tasks.length} bajarildi
                </p>
              )}
            </div>
            {tasks.length > 0 && (
              <div className="flex items-center gap-2">
                <div className="w-12 h-12 relative">
                  <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                    <circle
                      cx="24" cy="24" r="20"
                      fill="none"
                      stroke="hsl(var(--muted))"
                      strokeWidth="3"
                    />
                    <circle
                      cx="24" cy="24" r="20"
                      fill="none"
                      stroke="hsl(var(--primary))"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 20}
                      strokeDashoffset={2 * Math.PI * 20 * (1 - taskPercent / 100)}
                      className="transition-all duration-700 ease-out"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="font-display text-xs font-semibold text-primary tabular-nums">
                      {taskPercent}%
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {tasks.length === 0 ? (
            <button
              onClick={() => navigate('/vazifalar')}
              className="w-full rounded-3xl gradient-card border border-dashed border-border p-6 text-center transition-spring hover:border-primary/40 hover:shadow-soft"
            >
              <ListChecks className="w-7 h-7 text-primary/50 mx-auto mb-2" strokeWidth={1.5} />
              <p className="text-sm font-medium text-foreground">
                Kunlik amallar qo'shing
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Qur'on, zikr, hadis o'qish...
              </p>
            </button>
          ) : (
            <ul className="space-y-2">
              {tasks.map((task, idx) => {
                const done = isCompletedToday(task.id);
                return (
                  <motion.li
                    key={task.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.25 + idx * 0.04 }}
                  >
                    <label
                      className={cn(
                        'flex items-center gap-3.5 rounded-2xl p-3.5 border cursor-pointer transition-spring',
                        done
                          ? 'bg-primary/5 border-primary/15'
                          : 'gradient-card border-border/40 shadow-soft hover:border-primary/30'
                      )}
                    >
                      <Checkbox
                        checked={done}
                        onCheckedChange={() => toggleCompletion(task.id)}
                        className="w-5 h-5 rounded-md data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                      />
                      {task.emoji && (
                        <span className="text-xl leading-none">{task.emoji}</span>
                      )}
                      <span
                        className={cn(
                          'flex-1 font-medium text-foreground transition-smooth',
                          done && 'line-through text-muted-foreground'
                        )}
                      >
                        {task.title}
                      </span>
                      {done && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                          className="w-1.5 h-1.5 rounded-full bg-primary"
                        />
                      )}
                    </label>
                  </motion.li>
                );
              })}
            </ul>
          )}

          {tasks.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/vazifalar')}
              className="w-full mt-3 text-muted-foreground hover:text-primary text-xs"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Yangi amal qo'shish
            </Button>
          )}
        </motion.section>
      </div>
    </AppShell>
  );
};

export default Today;
