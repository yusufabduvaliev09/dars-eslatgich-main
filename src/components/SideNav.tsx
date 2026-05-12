import { NavLink } from 'react-router-dom';
import { Home, Calendar, ListChecks, BarChart3, Sparkles, Settings as SettingsIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const tabs = [
  { to: '/', label: 'Bugun', icon: Home },
  { to: '/jadval', label: 'Jadval', icon: Calendar },
  { to: '/murabbiy', label: 'Murabbiy', icon: Sparkles },
  { to: '/vazifalar', label: 'Amallar', icon: ListChecks },
  { to: '/statistika', label: 'Hisobot', icon: BarChart3 },
  { to: '/sozlamalar', label: 'Sozlama', icon: SettingsIcon },
];

export function SideNav() {
  return (
    <aside className="hidden lg:flex fixed left-0 top-0 bottom-0 w-56 xl:w-64 z-40 flex-col border-r border-border/60 bg-card/40 backdrop-blur-xl">
      <div className="px-7 py-8">
        <p className="font-display text-2xl font-medium tracking-tight text-foreground">
          Idrors
        </p>
        <p className="text-xs text-muted-foreground mt-1 font-medium">
          Kunlik intizom
        </p>
      </div>

      <nav className="flex-1 px-4">
        <ul className="space-y-1">
          {tabs.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-md transition-smooth text-sm',
                    isActive
                      ? 'bg-primary/8 text-primary font-semibold'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/60 font-medium'
                  )
                }
              >
                <Icon className="w-[18px] h-[18px]" strokeWidth={1.8} />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="px-7 py-6 border-t border-border/40">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground/70 font-semibold">
          Bismillah
        </p>
      </div>
    </aside>
  );
}
