import { ReactNode } from 'react';
import { BottomNav } from './BottomNav';
import { SideNav } from './SideNav';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen relative">
      {/* Yumshoq fon naqshi */}
      <div className="fixed inset-0 pattern-geometric opacity-40 pointer-events-none" />

      {/* Desktop sidebar (lg+) */}
      <SideNav />

      {/* Asosiy kontent — mobil-first, desktop'da kengayadi */}
      <div className="relative mx-auto pb-32 lg:pb-12 safe-top w-full max-w-md sm:max-w-xl md:max-w-3xl lg:max-w-5xl xl:max-w-6xl lg:pl-64">
        <div className="lg:px-8">
          {children}
        </div>
      </div>

      {/* Mobil bottom nav (lg gacha) */}
      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}
