import { Bell, Clock, Sunrise, Smartphone, LogOut } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/AppShell';
import { PageHeader } from '@/components/PageHeader';
import { IslamicStar } from '@/components/IslamicStar';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useAppData } from '@/hooks/useAppData';
import { signOut } from '@/integrations/firebase/auth';
import { Capacitor } from '@capacitor/core';
import { ensurePermission } from '@/lib/notifications';
import { toast } from 'sonner';

const Settings = () => {
  const navigate = useNavigate();
  const { settings, updateSettings, loaded } = useAppData();

  const handleToggleNotif = async (enabled: boolean) => {
    if (enabled && Capacitor.isNativePlatform()) {
      const ok = await ensurePermission();
      if (!ok) return toast.error("Bildirishnoma ruxsati berilmadi");
    }
    await updateSettings({ ...settings, notificationsEnabled: enabled });
  };

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/auth');
      toast.success('Siz tizimdan chiqdingiz');
    } catch (error: any) {
      toast.error(error.message || 'Chiqish xatosi');
    }
  };

  if (!loaded)
    return (
      <AppShell>
        <div className="p-8 text-muted-foreground animate-pulse-soft">Yuklanmoqda...</div>
      </AppShell>
    );

  const sections = [
    {
      icon: Bell,
      title: 'Bildirishnomalar',
      desc: "Barcha eslatmalarni yoqish/o'chirish",
      control: (
        <Switch checked={settings.notificationsEnabled} onCheckedChange={handleToggleNotif} />
      ),
    },
  ];

  return (
    <AppShell>
      <PageHeader title="Sozlamalar" greeting="Moslang" subtitle="Eslatmalarni o'zingizga qulay qiling" />

      <div className="px-5 space-y-3">
        {sections.map((s, idx) => (
          <motion.section
            key={s.title}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="rounded-3xl gradient-card shadow-soft border border-border/40 p-4 flex items-center gap-3"
          >
            <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <s.icon className="w-5 h-5 text-primary" strokeWidth={1.8} />
            </div>
            <div className="flex-1">
              <p className="font-display font-medium text-base">{s.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{s.desc}</p>
            </div>
            {s.control}
          </motion.section>
        ))}

        {/* Dars eslatmasi */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="rounded-3xl gradient-card shadow-soft border border-border/40 overflow-hidden"
        >
          <div className="p-4 flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-accent flex items-center justify-center flex-shrink-0">
              <Clock className="w-5 h-5 text-accent-foreground" strokeWidth={1.8} />
            </div>
            <div className="flex-1">
              <Label className="font-display font-medium text-base">Dars oldidan eslatma</Label>
              <p className="text-xs text-muted-foreground mt-0.5">Necha daqiqa avval</p>
            </div>
          </div>
          <div className="px-4 pb-4">
            <div className="flex flex-wrap gap-1.5">
              {[3, 5, 10, 15, 30].map((m) => (
                <button
                  key={m}
                  onClick={() => updateSettings({ ...settings, reminderMinutesBefore: m })}
                  className={`text-xs px-3 py-1.5 rounded-full border font-semibold tabular-nums transition-smooth ${
                    settings.reminderMinutesBefore === m
                      ? 'gradient-primary text-primary-foreground border-transparent'
                      : 'bg-card text-muted-foreground border-border hover:border-primary/40'
                  }`}
                >
                  {m} daq
                </button>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Ertalabki reja */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-3xl gradient-card shadow-soft border border-border/40 overflow-hidden"
        >
          <div className="p-4 flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl gradient-gold flex items-center justify-center flex-shrink-0 shadow-gold">
              <Sunrise className="w-5 h-5 text-white" strokeWidth={1.8} />
            </div>
            <div className="flex-1">
              <p className="font-display font-medium text-base">Ertalabki reja</p>
              <p className="text-xs text-muted-foreground mt-0.5">Bugungi darslar haqida</p>
            </div>
            <Switch
              checked={settings.morningPlanEnabled}
              onCheckedChange={(v) => updateSettings({ ...settings, morningPlanEnabled: v })}
            />
          </div>
          {settings.morningPlanEnabled && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              className="px-4 pb-4 overflow-hidden"
            >
              <div className="flex items-center gap-3 bg-muted/40 rounded-xl p-3">
                <Input
                  type="time"
                  value={settings.morningPlanTime}
                  onChange={(e) => updateSettings({ ...settings, morningPlanTime: e.target.value })}
                  className="w-32 font-display text-lg tabular-nums border-border/60 rounded-lg"
                />
                <span className="text-sm text-muted-foreground font-medium">vaqtida yuborish</span>
              </div>
            </motion.div>
          )}
        </motion.section>

        {/* Native bo'lmaganda info */}
        {!Capacitor.isNativePlatform() && (
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="relative overflow-hidden rounded-3xl bg-secondary/40 border border-primary/10 p-5"
          >
            <div className="absolute -right-4 -top-4 text-primary/10">
              <IslamicStar size={80} strokeWidth={0.8} />
            </div>
            <div className="relative flex gap-3">
              <Smartphone className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" strokeWidth={1.8} />
              <div className="text-sm">
                <p className="font-display font-medium text-foreground">
                  Bildirishnomalar iOS ilovada ishlaydi
                </p>
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                  Brauzerda ko'rib turibsiz. Haqiqiy iOS ilovaga aylantirish
                  uchun loyihani GitHub'ga eksport qiling, Mac kompyuterda
                  Xcode bilan quring.
                </p>
              </div>
            </div>
          </motion.section>
        )}

        {/* Footer */}
        <div className="text-center pt-6 pb-4">
          <div className="flex items-center justify-center gap-2 text-primary/40 mb-4">
            <IslamicStar size={20} strokeWidth={1.2} />
          </div>
          
          {/* Logout Button */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-6"
          >
            <Button
              onClick={handleLogout}
              variant="destructive"
              className="w-full rounded-full"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Chiqish
            </Button>
          </motion.div>
          
          <p className="font-display text-sm text-muted-foreground italic">
            "Ilm o'rganish har bir musulmon zimmasidagi farzdir"
          </p>
          <p className="text-[11px] text-muted-foreground/60 mt-3 font-medium uppercase tracking-wider">
            Islomiy Darslar · v1.0
          </p>
        </div>
      </div>
    </AppShell>
  );
};

export default Settings;
