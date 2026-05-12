import { IslamicStar } from './IslamicStar';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  greeting?: string;
}

export function PageHeader({ title, subtitle, greeting }: PageHeaderProps) {
  return (
    <header className="relative px-6 lg:px-0 pt-10 lg:pt-12 pb-6 lg:pb-8">
      {/* Nozik geometrik aksent */}
      <div className="absolute top-6 right-6 lg:right-0 text-primary/15">
        <IslamicStar size={48} strokeWidth={0.8} />
      </div>

      <div className="relative animate-fade-up">
        {greeting && (
          <p className="text-xs uppercase tracking-[0.2em] text-primary/70 font-semibold mb-2">
            {greeting}
          </p>
        )}
        <h1 className="font-display text-[2.5rem] lg:text-[3.5rem] leading-[1.05] font-light text-foreground tracking-tight text-balance">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-muted-foreground mt-2 font-medium">
            {subtitle}
          </p>
        )}
      </div>
    </header>
  );
}
