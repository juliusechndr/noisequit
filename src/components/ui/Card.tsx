import type { HTMLAttributes } from 'react';
import { cx } from '@/lib/cx';

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx(
        'bg-card border border-border rounded-2xl shadow-sm shadow-black/[0.03]',
        className
      )}
      {...rest}
    />
  );
}

export function CardTitle({ className, ...rest }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cx('text-xs font-semibold uppercase tracking-wider text-muted', className)}
      {...rest}
    />
  );
}
