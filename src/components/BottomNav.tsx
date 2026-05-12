import { NavLink } from 'react-router-dom';
import { Home, Calendar, ListChecks, BarChart3, Sparkles, Settings as SettingsIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

const tabs = [
  { to: '/', label: 'Bugun', icon: Home },
  { to: '/jadval', label: 'Jadval', icon: Calendar },
  { to: '/murabbiy', label: 'AI', icon: Sparkles },
  { to: '/vazifalar', label: 'Amallar', icon: ListChecks },
  { to: '/statistika', label: 'Hisob', icon: BarChart3 },
  { to: '/sozlamalar', label: 'Sozlama', icon: SettingsIcon },
];

export function BottomNav() {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-50 safe-bottom px-4 pb-3 pt-2 pointer-events-none">
      <div className="max-w-md mx-auto pointer-events-auto">
        <div className="glass rounded-[28px] shadow-elevated border border-white/40 px-2 py-1.5">
          <ul className="grid grid-cols-6">
            {tabs.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === '/'}
                  className="block"
                >
                  {({ isActive }) => (
                    <div className="relative flex flex-col items-center gap-0.5 py-2 transition-smooth">
                      {isActive && (
                        <motion.div
                          layoutId="active-tab"
                          className="absolute inset-1 rounded-2xl bg-primary/10"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        />
                      )}
                      <div className="relative">
                        <Icon
                          className={cn(
                            'w-[22px] h-[22px] transition-smooth',
                            isActive ? 'text-primary' : 'text-muted-foreground'
                          )}
                          strokeWidth={isActive ? 2.2 : 1.7}
                        />
                      </div>
                      <span
                        className={cn(
                          'relative text-[10px] tracking-tight transition-smooth',
                          isActive
                            ? 'text-primary font-semibold'
                            : 'text-muted-foreground font-medium'
                        )}
                      >
                        {label}
                      </span>
                    </div>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </nav>
  );
}
