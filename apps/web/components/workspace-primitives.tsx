import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Card } from './ui/card';

type WorkspaceHeadingProps = {
  kicker?: string;
  title: string;
  description?: string | undefined;
  actions?: ReactNode;
  className?: string;
};

/** Shared dashboard heading. All copy and actions come from the calling page. */
export function WorkspaceHeading({ kicker, title, description, actions, className }: WorkspaceHeadingProps) {
  return (
    <header className={cn('flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="min-w-0">
        {kicker ? (
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--tradenest-teal-ink)]">
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-[var(--tradenest-teal-action)]" />
            {kicker}
          </p>
        ) : null}
        <h1 className="mt-2 break-words text-2xl font-semibold leading-tight tracking-tight text-[var(--tradenest-navy)] sm:text-3xl lg:text-[2.125rem]">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--tradenest-text-secondary)]">{description}</p> : null}
      </div>
      {actions ? <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

const metricTones = {
  navy: 'bg-[#edf3f8] text-[var(--tradenest-navy)]',
  teal: 'bg-[var(--tradenest-teal-light)] text-[var(--tradenest-teal-ink)]',
  gold: 'bg-[var(--tradenest-gold-light)] text-[var(--tradenest-gold-ink)]',
  success: 'bg-green-50 text-[var(--tradenest-success-ink)]',
  danger: 'bg-red-50 text-[var(--tradenest-danger-ink)]',
};

type MetricCardProps = {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  icon?: ReactNode;
  tone?: keyof typeof metricTones;
  editorial?: boolean;
  className?: string;
};

/** A presentation-only metric; never assumes a trend, time range or currency. */
export function MetricCard({ label, value, detail, icon, tone = 'navy', editorial = false, className }: MetricCardProps) {
  return (
    <Card className={cn('flex min-w-0 flex-col gap-3 p-4 sm:p-5', className)}>
      <div className="flex min-w-0 items-center justify-between gap-3">
        <span className="min-w-0 break-words text-sm font-medium text-[var(--tradenest-text-secondary)]">{label}</span>
        {icon ? <span aria-hidden="true" className={cn('grid size-10 shrink-0 place-items-center rounded-[10px] [&_svg]:size-5', metricTones[tone])}>{icon}</span> : null}
      </div>
      <div className={cn('min-w-0 break-words text-2xl leading-tight tracking-tight tabular-nums text-[var(--tradenest-navy)] sm:text-3xl', editorial ? 'font-[family-name:var(--tn-font-editorial)] font-normal' : 'font-semibold')}>{value}</div>
      {detail != null ? <div className="min-w-0 break-words text-xs leading-5 text-[var(--tradenest-text-secondary)]">{detail}</div> : null}
    </Card>
  );
}
