import { useState, useMemo } from 'react';
import { Plus, Trash2, Clock, User, Check, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppShell } from '@/components/AppShell';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { useAppData } from '@/hooks/useAppData';
import { WEEKDAYS } from '@/lib/types';
import type { Lesson, Weekday } from '@/lib/types';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const QUICK_TIMES = ['05:00', '06:00', '08:00', '12:00', '14:00', '17:00', '19:00', '21:00'];
const WORK_DAYS: Weekday[] = [1, 2, 3, 4, 5];
const WEEKEND: Weekday[] = [6, 0];
const ALL_DAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 0];

const Schedule = () => {
  const { lessons, updateLessons, loaded } = useAppData();
  const [activeDay, setActiveDay] = useState<Weekday>(
    () => (new Date().getDay() === 0 ? 1 : (new Date().getDay() as Weekday))
  );
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<{
    title: string;
    teacher: string;
    time: string;
    durationMin: number;
    selectedDays: Weekday[];
  }>({
    title: '',
    teacher: '',
    time: '09:00',
    durationMin: 60,
    selectedDays: [],
  });

  const dayLessons = useMemo(
    () =>
      lessons
        .filter((l) => l.weekday === activeDay)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [lessons, activeDay]
  );

  const openDialog = () => {
    setForm({
      title: '',
      teacher: '',
      time: '09:00',
      durationMin: 60,
      selectedDays: [activeDay],
    });
    setOpen(true);
  };

  const toggleDay = (day: Weekday) => {
    setForm((f) => ({
      ...f,
      selectedDays: f.selectedDays.includes(day)
        ? f.selectedDays.filter((d) => d !== day)
        : [...f.selectedDays, day],
    }));
  };

  const setDayPreset = (days: Weekday[]) => setForm((f) => ({ ...f, selectedDays: days }));

  const handleAdd = async () => {
    if (!form.title.trim()) return toast.error('Dars nomini kiriting');
    if (form.selectedDays.length === 0) return toast.error('Kamida bitta kun tanlang');
    const newLessons: Lesson[] = form.selectedDays.map((day) => ({
      id: crypto.randomUUID(),
      title: form.title.trim(),
      teacher: form.teacher.trim() || undefined,
      weekday: day,
      time: form.time,
      durationMin: form.durationMin,
      createdAt: Date.now(),
    }));
    await updateLessons([...lessons, ...newLessons]);
    toast.success(
      newLessons.length === 1 ? "Dars qo'shildi" : `${newLessons.length} kunga qo'shildi`
    );
    setOpen(false);
  };

  const handleDelete = async (id: string) => {
    await updateLessons(lessons.filter((l) => l.id !== id));
    toast.success("O'chirildi");
  };

  if (!loaded)
    return (
      <AppShell>
        <div className="p-8 text-muted-foreground animate-pulse-soft">Yuklanmoqda...</div>
      </AppShell>
    );

  return (
    <AppShell>
      <PageHeader title="Dars jadvali" greeting="Hafta bo'yicha" subtitle="Har kuningizni rejalashtiring" />

      {/* Hafta kunlari — premium tab */}
      <div className="px-5 mb-5 overflow-x-auto scrollbar-hide">
        <div className="flex gap-2 min-w-max">
          {WEEKDAYS.map((day) => {
            const count = lessons.filter((l) => l.weekday === day.value).length;
            const isActive = activeDay === day.value;
            const isToday = day.value === (new Date().getDay() as Weekday);
            return (
              <button
                key={day.value}
                onClick={() => setActiveDay(day.value)}
                className={cn(
                  'relative flex flex-col items-center justify-center min-w-[58px] py-3 px-3 rounded-2xl transition-spring border',
                  isActive
                    ? 'gradient-primary text-primary-foreground border-transparent shadow-card scale-[1.02]'
                    : 'gradient-card text-foreground border-border/40 hover:border-primary/30 shadow-soft'
                )}
              >
                {isToday && !isActive && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-primary" />
                )}
                <span className={cn('text-[11px] font-semibold uppercase tracking-wider', isActive ? 'opacity-95' : 'opacity-70')}>
                  {day.short}
                </span>
                <span className={cn('font-display text-lg font-medium leading-none mt-0.5 tabular-nums', !isActive && 'opacity-90')}>
                  {count > 0 ? count : '·'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-5">
        <div className="flex items-center justify-between mb-3 px-1">
          <h3 className="font-display text-xl font-light text-foreground">
            {WEEKDAYS.find((w) => w.value === activeDay)?.full}
          </h3>
          <Button size="sm" onClick={openDialog} className="rounded-full shadow-soft gradient-primary text-primary-foreground border-0 hover:opacity-95">
            <Plus className="w-4 h-4 mr-1" strokeWidth={2.5} />
            Qo'shish
          </Button>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeDay}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            {dayLessons.length === 0 ? (
              <button
                onClick={openDialog}
                className="w-full rounded-3xl gradient-card border border-dashed border-border p-10 text-center transition-spring hover:border-primary/40 hover:shadow-soft"
              >
                <div className="w-14 h-14 rounded-2xl bg-primary/8 flex items-center justify-center mx-auto mb-3">
                  <Plus className="w-6 h-6 text-primary" strokeWidth={1.5} />
                </div>
                <p className="font-display text-lg text-foreground">Bu kun bo'sh</p>
                <p className="text-xs text-muted-foreground mt-1 font-medium">
                  Bir martada bir nechta kunga qo'shish mumkin
                </p>
              </button>
            ) : (
              <ul className="space-y-2.5">
                {dayLessons.map((l, idx) => (
                  <motion.li
                    key={l.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className="rounded-3xl gradient-card p-4 shadow-soft border border-border/40 flex items-center gap-3 group"
                  >
                    <div className="flex flex-col items-center justify-center min-w-[60px] py-2 px-3 rounded-2xl bg-secondary/80">
                      <span className="font-display text-xl font-medium leading-none tabular-nums text-secondary-foreground">
                        {l.time.split(':')[0]}
                      </span>
                      <span className="text-[10px] opacity-70 mt-1 tabular-nums tracking-wider">
                        {l.time.split(':')[1]}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-display text-base font-medium truncate">{l.title}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground font-medium">
                        {l.teacher && (
                          <span className="flex items-center gap-1 truncate">
                            <User className="w-3 h-3 flex-shrink-0" />
                            <span className="truncate">{l.teacher}</span>
                          </span>
                        )}
                        <span className="flex items-center gap-1 flex-shrink-0">
                          <Clock className="w-3 h-3" />
                          {l.durationMin} daq
                        </span>
                      </div>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDelete(l.id)}
                      className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-60 group-hover:opacity-100 transition-smooth"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </motion.li>
                ))}
              </ul>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Premium dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-[28px] max-w-sm max-h-[92vh] overflow-y-auto border-border/50 gradient-card">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-light flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" strokeWidth={1.5} />
              Yangi dars
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-5 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">Dars nomi</Label>
              <Input
                placeholder="Tafsir darsi"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                autoFocus
                className="rounded-xl border-border/60 font-display text-base"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">
                Ustoz <span className="text-muted-foreground/60 normal-case font-normal">(ixtiyoriy)</span>
              </Label>
              <Input
                placeholder="Shayx Sodiq"
                value={form.teacher}
                onChange={(e) => setForm({ ...form, teacher: e.target.value })}
                className="rounded-xl border-border/60"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">Qaysi kunlarda</Label>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setDayPreset(ALL_DAYS)} className="text-xs px-3 py-1.5 rounded-full bg-secondary text-secondary-foreground font-semibold hover:bg-primary hover:text-primary-foreground transition-smooth">
                  Har kun
                </button>
                <button type="button" onClick={() => setDayPreset(WORK_DAYS)} className="text-xs px-3 py-1.5 rounded-full bg-secondary text-secondary-foreground font-semibold hover:bg-primary hover:text-primary-foreground transition-smooth">
                  Du–Ju
                </button>
                <button type="button" onClick={() => setDayPreset(WEEKEND)} className="text-xs px-3 py-1.5 rounded-full bg-secondary text-secondary-foreground font-semibold hover:bg-primary hover:text-primary-foreground transition-smooth">
                  Sh–Ya
                </button>
                <button type="button" onClick={() => setDayPreset([])} className="text-xs px-3 py-1.5 rounded-full bg-muted text-muted-foreground font-medium hover:bg-destructive/10 hover:text-destructive transition-smooth">
                  Tozalash
                </button>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {WEEKDAYS.map((d) => {
                  const selected = form.selectedDays.includes(d.value);
                  return (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => toggleDay(d.value)}
                      className={cn(
                        'relative aspect-square rounded-xl text-sm font-display font-semibold border-2 transition-spring',
                        selected
                          ? 'gradient-primary text-primary-foreground border-transparent shadow-soft scale-105'
                          : 'bg-card text-foreground border-border hover:border-primary/40'
                      )}
                    >
                      {d.short}
                      {selected && <Check className="w-3 h-3 absolute top-1 right-1" strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>
              {form.selectedDays.length > 1 && (
                <p className="text-xs text-primary font-semibold flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  {form.selectedDays.length} kunga bir martada qo'shiladi
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">Boshlanish vaqti</Label>
              <Input
                type="time"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className="rounded-xl border-border/60 text-xl font-display tabular-nums"
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TIMES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm({ ...form, time: t })}
                    className={cn(
                      'text-xs px-2.5 py-1 rounded-full border font-semibold tabular-nums transition-smooth',
                      form.time === t
                        ? 'gradient-primary text-primary-foreground border-transparent'
                        : 'bg-card text-muted-foreground border-border hover:border-primary/40'
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">Davomiyligi</Label>
              <div className="flex flex-wrap gap-1.5">
                {[30, 45, 60, 90, 120].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setForm({ ...form, durationMin: d })}
                    className={cn(
                      'text-xs px-3 py-1.5 rounded-full border font-semibold transition-smooth',
                      form.durationMin === d
                        ? 'gradient-primary text-primary-foreground border-transparent'
                        : 'bg-card text-muted-foreground border-border hover:border-primary/40'
                    )}
                  >
                    {d} daq
                  </button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-2 flex-row">
            <Button variant="outline" onClick={() => setOpen(false)} className="flex-1 rounded-xl">
              Bekor
            </Button>
            <Button onClick={handleAdd} className="flex-1 rounded-xl gradient-primary text-primary-foreground border-0 shadow-soft">
              Saqlash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default Schedule;
