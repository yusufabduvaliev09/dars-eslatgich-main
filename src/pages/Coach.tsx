import { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, Loader2, Sunrise, Moon, Flame, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { AppShell } from '@/components/AppShell';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { useAppData } from '@/hooks/useAppData';
import { buildUserContext, buildWeeklyContext } from '@/lib/coachContext';
import { todayKey } from '@/lib/storage';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type Msg = { role: 'user' | 'assistant'; content: string };

const STORAGE_KEY = 'idars.coach.messages';

const QUICK_PROMPTS = [
  'Bugun nimadan boshlay?',
  'Dangasalik bosib turibdi, nasihat ber',
  'Bugungi rejamni tuzib ber',
  "Streak'imni qanday saqlab qolay?",
];

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/coach-chat`;
const MSG_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/coach-message`;

const Coach = () => {
  const { lessons, tasks, completions, quran, attendance, loaded } = useAppData();
  const [messages, setMessages] = useState<Msg[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [quickLoading, setQuickLoading] = useState<'morning' | 'evening' | 'strict' | 'weekly' | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
  }, [messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isLoading]);

  const send = async (text: string) => {
    if (!text.trim() || isLoading) return;
    const userMsg: Msg = { role: 'user', content: text.trim() };
    setMessages((p) => [...p, userMsg]);
    setInput('');
    setIsLoading(true);

    const context = buildUserContext({ lessons, tasks, completions, quran });

    try {
      const resp = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: [...messages, userMsg].slice(-20),
          context,
        }),
      });

      if (resp.status === 429) {
        toast.error("So'rovlar limiti oshib ketdi. Birozdan keyin urining.");
        setIsLoading(false);
        return;
      }
      if (resp.status === 402) {
        toast.error('AI kreditlari tugagan.');
        setIsLoading(false);
        return;
      }
      if (!resp.ok || !resp.body) {
        toast.error('Murabbiyga ulanib bo\'lmadi');
        setIsLoading(false);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let acc = '';
      let done = false;

      setMessages((p) => [...p, { role: 'assistant', content: '' }]);

      while (!done) {
        const { value, done: d } = await reader.read();
        if (d) break;
        buffer += decoder.decode(value, { stream: true });

        let nl: number;
        while ((nl = buffer.indexOf('\n')) !== -1) {
          let line = buffer.slice(0, nl);
          buffer = buffer.slice(nl + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (!line.startsWith('data: ')) continue;
          const json = line.slice(6).trim();
          if (json === '[DONE]') { done = true; break; }
          try {
            const parsed = JSON.parse(json);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              acc += content;
              setMessages((p) => {
                const next = [...p];
                next[next.length - 1] = { role: 'assistant', content: acc };
                return next;
              });
            }
          } catch {
            buffer = line + '\n' + buffer;
            break;
          }
        }
      }
    } catch (e) {
      console.error(e);
      toast.error('Xatolik yuz berdi');
    } finally {
      setIsLoading(false);
    }
  };

  const callQuick = async (mode: 'morning' | 'evening' | 'strict' | 'weekly') => {
    if (quickLoading) return;
    setQuickLoading(mode);
    const context =
      mode === 'weekly'
        ? buildWeeklyContext({ lessons, tasks, completions, quran, attendance })
        : buildUserContext({ lessons, tasks, completions, quran });
    try {
      const resp = await fetch(MSG_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ mode, context }),
      });
      if (resp.status === 429) return toast.error("So'rovlar limiti oshdi");
      if (resp.status === 402) return toast.error('AI kreditlari tugagan');
      const data = await resp.json();
      if (data?.text) {
        // Tahlil sarlavhasi bilan
        const titles: Record<string, string> = {
          morning: '🌅 Ertalabki xabar',
          evening: '🌙 Kunlik tahlil',
          strict: '🔥 Ogohlantirish',
          weekly: '🔍 Haftalik tergov',
        };
        setMessages((p) => [
          ...p,
          { role: 'assistant', content: `**${titles[mode]}**\n\n${data.text}` },
        ]);
        // Avtomatik trigger holatini saqlash
        if (mode === 'evening') localStorage.setItem('idars.lastEvening', todayKey());
        if (mode === 'weekly') localStorage.setItem('idars.lastWeekly', todayKey());
      }
    } catch {
      toast.error('Xatolik');
    } finally {
      setQuickLoading(null);
    }
  };

  const clearChat = () => {
    setMessages([]);
    localStorage.removeItem(STORAGE_KEY);
  };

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
        greeting="Shaxsiy AI"
        title="Murabbiy"
        subtitle="Intizom — kalit"
      />

      <div className="px-5 pb-3">
        {/* Tezkor amallar */}
        <div className="grid grid-cols-4 gap-2 mb-4">
          <QuickButton
            icon={Sunrise}
            label="Tong"
            active={quickLoading === 'morning'}
            onClick={() => callQuick('morning')}
          />
          <QuickButton
            icon={Moon}
            label="Xulosa"
            active={quickLoading === 'evening'}
            onClick={() => callQuick('evening')}
          />
          <QuickButton
            icon={Flame}
            label="Qattiq"
            active={quickLoading === 'strict'}
            onClick={() => callQuick('strict')}
          />
          <QuickButton
            icon={Search}
            label="Tergov"
            active={quickLoading === 'weekly'}
            onClick={() => callQuick('weekly')}
            highlight
          />
        </div>

        {/* Xabarlar */}
        <div
          ref={scrollRef}
          className="rounded-3xl gradient-card border border-border/40 shadow-soft p-4 min-h-[55vh] max-h-[55vh] overflow-y-auto space-y-3"
        >
          {messages.length === 0 ? (
            <div className="text-center py-10">
              <Sparkles className="w-8 h-8 text-primary/50 mx-auto mb-3" strokeWidth={1.5} />
              <p className="font-display text-lg text-foreground">Assalomu alaykum</p>
              <p className="text-xs text-muted-foreground mt-1.5 px-6">
                Men sizning intizomingizga ko'maklashaman.<br />
                Bugun nima qilamiz?
              </p>
              <div className="mt-5 space-y-2 px-2">
                {QUICK_PROMPTS.map((p) => (
                  <button
                    key={p}
                    onClick={() => send(p)}
                    className="w-full text-left text-sm rounded-2xl bg-card/70 border border-border/40 px-4 py-2.5 hover:border-primary/40 hover:shadow-soft transition-spring font-medium"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}
                >
                  <div
                    className={cn(
                      'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                      m.role === 'user'
                        ? 'gradient-primary text-primary-foreground shadow-soft rounded-br-md'
                        : 'bg-secondary text-foreground rounded-bl-md'
                    )}
                  >
                    {m.role === 'assistant' ? (
                      <div className="prose prose-sm max-w-none prose-p:my-1 prose-strong:text-primary">
                        <ReactMarkdown>{m.content || '...'}</ReactMarkdown>
                      </div>
                    ) : (
                      <span className="whitespace-pre-wrap">{m.content}</span>
                    )}
                  </div>
                </motion.div>
              ))}
              {isLoading && messages[messages.length - 1]?.role === 'user' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start"
                >
                  <div className="bg-secondary rounded-2xl rounded-bl-md px-3.5 py-2.5">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>

        {/* Input */}
        <div className="mt-3 flex gap-2 items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder="Murabbiyga yozing..."
            rows={1}
            className="flex-1 resize-none rounded-2xl border border-border/60 bg-card px-4 py-3 text-sm font-medium focus:outline-none focus:border-primary/60 transition-smooth max-h-32"
          />
          <Button
            onClick={() => send(input)}
            disabled={isLoading || !input.trim()}
            size="icon"
            className="w-12 h-12 rounded-2xl gradient-primary text-primary-foreground border-0 shadow-soft shrink-0"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" strokeWidth={2.2} />
            )}
          </Button>
        </div>

        {messages.length > 0 && (
          <button
            onClick={clearChat}
            className="text-[11px] text-muted-foreground hover:text-destructive mt-2 px-1 font-medium transition-smooth"
          >
            Suhbatni tozalash
          </button>
        )}
      </div>
    </AppShell>
  );
};

function QuickButton({
  icon: Icon,
  label,
  active,
  onClick,
  highlight,
}: {
  icon: any;
  label: string;
  active: boolean;
  onClick: () => void;
  highlight?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={active}
      className={cn(
        'rounded-2xl border py-2.5 flex flex-col items-center gap-1 transition-spring shadow-soft disabled:opacity-60',
        highlight
          ? 'border-primary/40 bg-primary/8 hover:border-primary/60'
          : 'border-border/40 bg-card/60 hover:border-primary/40 hover:shadow-card'
      )}
    >
      {active ? (
        <Loader2 className="w-4 h-4 text-primary animate-spin" />
      ) : (
        <Icon className={cn('w-4 h-4', highlight ? 'text-primary' : 'text-primary')} strokeWidth={highlight ? 2.2 : 1.8} />
      )}
      <span className="text-[10px] uppercase tracking-wider font-semibold text-foreground">
        {label}
      </span>
    </button>
  );
}

export default Coach;
