import { useState } from 'react';
import { Plus, Trash2, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { AppShell } from '@/components/AppShell';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { useAppData } from '@/hooks/useAppData';
import type { DailyTask } from '@/lib/types';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const SUGGESTED_EMOJIS = ['📖', '🤲', '📿', '🕌', '🌙', '⭐', '✨', '💫', '☪️', '🕋'];

const SUGGESTIONS = [
  { title: "Qur'on tilovati", emoji: '📖' },
  { title: 'Zikr (100 marta)', emoji: '📿' },
  { title: "Hadis o'qish", emoji: '📚' },
  { title: 'Duo va tavba', emoji: '🤲' },
  { title: 'Tahajjud namozi', emoji: '🌙' },
  { title: 'Sadaqa berish', emoji: '✨' },
];

const Tasks = () => {
  const { tasks, updateTasks, isCompletedToday, toggleCompletion, loaded } = useAppData();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', emoji: '📖' });

  const handleAdd = async (preset?: { title: string; emoji: string }) => {
    const data = preset ?? form;
    if (!data.title.trim()) return toast.error('Vazifa nomini kiriting');
    if (tasks.some((t) => t.title.toLowerCase() === data.title.trim().toLowerCase())) {
      return toast.error('Bunday vazifa allaqachon mavjud');
    }
    const newTask: DailyTask = {
      id: crypto.randomUUID(),
      title: data.title.trim(),
      emoji: data.emoji,
      createdAt: Date.now(),
    };
    await updateTasks([...tasks, newTask]);
    toast.success("Qo'shildi");
    setOpen(false);
    setForm({ title: '', emoji: '📖' });
  };

  const handleDelete = async (id: string) => {
    await updateTasks(tasks.filter((t) => t.id !== id));
    toast.success("O'chirildi");
  };

  if (!loaded)
    return (
      <AppShell>
        <div className="p-8 text-muted-foreground animate-pulse-soft">Yuklanmoqda...</div>
      </AppShell>
    );

  const availableSuggestions = SUGGESTIONS.filter(
    (s) => !tasks.some((t) => t.title.toLowerCase() === s.title.toLowerCase())
  );

  return (
    <AppShell>
      <PageHeader
        title="Kunlik amallar"
        greeting="Har kuningiz uchun"
        subtitle="Niyat — qalbning ibodati"
      />

      <div className="px-5">
        <div className="flex justify-end mb-3">
          <Button
            size="sm"
            onClick={() => setOpen(true)}
            className="rounded-full shadow-soft gradient-primary text-primary-foreground border-0 hover:opacity-95"
          >
            <Plus className="w-4 h-4 mr-1" strokeWidth={2.5} />
            Qo'shish
          </Button>
        </div>

        {tasks.length === 0 ? (
          <div className="space-y-4">
            <div className="rounded-3xl gradient-card p-7 text-center border border-border/40 shadow-soft">
              <Sparkles className="w-7 h-7 text-primary/50 mx-auto mb-3" strokeWidth={1.5} />
              <p className="font-display text-lg text-foreground">Ro'yxat bo'sh</p>
              <p className="text-xs text-muted-foreground mt-1 font-medium">
                Quyidagi tavsiyalardan birini tanlang
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground px-1 font-semibold mb-2">
                Tavsiyalar
              </p>
              <ul className="space-y-2">
                {SUGGESTIONS.map((s, idx) => (
                  <motion.li
                    key={s.title}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                  >
                    <button
                      onClick={() => handleAdd(s)}
                      className="w-full rounded-2xl gradient-card p-4 shadow-soft border border-border/40 flex items-center gap-3 transition-spring hover:border-primary/40 hover:shadow-card text-left group"
                    >
                      <span className="text-2xl leading-none">{s.emoji}</span>
                      <span className="flex-1 font-display font-medium text-base">{s.title}</span>
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-smooth">
                        <Plus className="w-4 h-4 text-primary group-hover:text-primary-foreground" strokeWidth={2} />
                      </div>
                    </button>
                  </motion.li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <>
            <ul className="space-y-2">
              {tasks.map((task, idx) => {
                const done = isCompletedToday(task.id);
                return (
                  <motion.li
                    key={task.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                  >
                    <div
                      className={cn(
                        'rounded-2xl p-4 border transition-spring flex items-center gap-3.5 group',
                        done
                          ? 'bg-primary/5 border-primary/20'
                          : 'gradient-card border-border/40 shadow-soft'
                      )}
                    >
                      <Checkbox
                        checked={done}
                        onCheckedChange={() => toggleCompletion(task.id)}
                        className="w-5 h-5 rounded-md data-[state=checked]:bg-primary data-[state=checked]:border-primary cursor-pointer"
                      />
                      {task.emoji && <span className="text-xl leading-none">{task.emoji}</span>}
                      <span
                        className={cn(
                          'flex-1 font-display font-medium text-base transition-smooth',
                          done && 'line-through text-muted-foreground'
                        )}
                      >
                        {task.title}
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDelete(task.id)}
                        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-50 group-hover:opacity-100 transition-smooth"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </motion.li>
                );
              })}
            </ul>

            {availableSuggestions.length > 0 && (
              <div className="mt-6">
                <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground px-1 font-semibold mb-2">
                  Yana qo'shish
                </p>
                <div className="flex flex-wrap gap-2">
                  {availableSuggestions.slice(0, 5).map((s) => (
                    <button
                      key={s.title}
                      onClick={() => handleAdd(s)}
                      className="text-xs px-3 py-2 rounded-full bg-card border border-border/40 hover:border-primary/40 hover:shadow-soft transition-smooth flex items-center gap-1.5 font-medium"
                    >
                      <span>{s.emoji}</span>
                      <span>{s.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-[28px] max-w-sm border-border/50 gradient-card">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-light flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" strokeWidth={1.5} />
              Yangi amal
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-5 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">Nomi</Label>
              <Input
                placeholder="Qur'on tilovati"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                autoFocus
                className="rounded-xl border-border/60 font-display text-base"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">Belgi</Label>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setForm({ ...form, emoji })}
                    className={cn(
                      'w-11 h-11 rounded-xl text-xl border-2 transition-spring',
                      form.emoji === emoji
                        ? 'border-primary bg-primary/10 scale-105'
                        : 'border-border hover:border-primary/40'
                    )}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-2 flex-row">
            <Button variant="outline" onClick={() => setOpen(false)} className="flex-1 rounded-xl">
              Bekor
            </Button>
            <Button onClick={() => handleAdd()} className="flex-1 rounded-xl gradient-primary text-primary-foreground border-0 shadow-soft">
              Saqlash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default Tasks;
