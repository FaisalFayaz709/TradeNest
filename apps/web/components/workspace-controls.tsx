'use client';

import type { ComponentProps } from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { Input } from './ui/input';

type FilterOption<T extends string> = { value: T; label: string; count?: number };

/** Controlled filter buttons, not route tabs. The page owns the selected value and filtering. */
export function FilterTabs<T extends string>({ label, options, value, onChange, className }: {
  label: string;
  options: readonly FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn('flex min-w-0 flex-wrap items-center gap-1 rounded-xl bg-muted p-1', className)}>
      {options.map((option) => (
        <Button key={option.value} type="button" variant="ghost" size="sm" aria-pressed={value === option.value} onClick={() => onChange(option.value)} className={cn('gap-1.5 text-sm', value === option.value && 'bg-white text-[var(--tradenest-navy)] shadow-sm hover:bg-white hover:text-[var(--tradenest-navy)]')}>
          {option.label}
          {option.count != null ? <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-xs tabular-nums text-[var(--tradenest-text-secondary)]">{option.count}</span> : null}
        </Button>
      ))}
    </div>
  );
}

type SearchFieldProps = Omit<ComponentProps<typeof Input>, 'type' | 'aria-label'> & { label: string; wrapperClassName?: string };

/** Native search input; callers retain ownership of query state and submit behavior. */
export function SearchField({ label, wrapperClassName, className, ...props }: SearchFieldProps) {
  return (
    <div className={cn('relative min-w-0 w-full sm:max-w-xs', wrapperClassName)}>
      <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--tradenest-text-secondary)]" />
      <Input {...props} type="search" aria-label={label} className={cn('pl-9', className)} />
    </div>
  );
}
