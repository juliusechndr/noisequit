import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';

type Variant = 'primary' | 'surface' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const variants: Record<Variant, string> = {
  primary: 'bg-accent text-on-accent hover:bg-accent-hover',
  surface: 'bg-card border border-border text-fg hover:border-accent/50',
  ghost: 'text-muted hover:text-fg hover:bg-sage-50 dark:hover:bg-sage-900/40',
  danger: 'bg-terra/10 text-terra border border-terra/40 hover:bg-terra/20',
};

const sizes: Record<Size, string> = {
  sm: 'px-3 h-9 text-sm rounded-lg',
  md: 'px-4 h-11 text-[15px] rounded-xl',
  lg: 'px-5 h-12 text-base rounded-xl',
};

export function Button({ variant = 'primary', size = 'md', className, ...rest }: ButtonProps) {
  return (
    <button
      className={cx(
        'inline-flex items-center justify-center gap-2 font-medium transition-colors select-none',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        'active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...rest}
    />
  );
}
