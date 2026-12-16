import { cn } from '../../lib/cn';

const VARIANTS = {
  primary: 'bg-accent text-accent-fg hover:bg-accent-strong shadow-[0_6px_20px_-6px] shadow-accent/50',
  secondary: 'bg-surface-2 text-fg ring-1 ring-inset ring-line hover:bg-surface-3',
  ghost: 'text-fg-muted hover:bg-surface-2 hover:text-fg',
  outline: 'text-fg ring-1 ring-inset ring-line-strong hover:bg-surface-2',
  danger: 'bg-danger text-white hover:brightness-110',
  'danger-soft': 'text-danger ring-1 ring-inset ring-danger/30 hover:bg-danger/10',
  glass: 'glass text-white ring-1 ring-inset ring-white/15 hover:bg-white/15',
  white: 'bg-white text-neutral-950 hover:bg-white/85 shadow-[0_8px_30px_-8px] shadow-black/60',
};

const SIZES = {
  xs: 'h-7 gap-1 rounded-lg px-2.5 text-xs',
  sm: 'h-8 gap-1.5 rounded-lg px-3 text-[13px]',
  md: 'h-10 gap-2 rounded-xl px-4 text-sm',
  lg: 'h-12 gap-2.5 rounded-xl px-6 text-[15px]',
};

const ICON_SIZES = {
  xs: 'size-7 rounded-lg',
  sm: 'size-8 rounded-lg',
  md: 'size-10 rounded-xl',
  lg: 'size-12 rounded-xl',
};

export function buttonClasses({ variant = 'secondary', size = 'md', iconOnly = false, className } = {}) {
  return cn(
    'relative inline-flex shrink-0 select-none items-center justify-center font-medium whitespace-nowrap',
    'transition-[background-color,color,box-shadow,transform,filter] duration-150 active:scale-[0.97]',
    'disabled:pointer-events-none disabled:opacity-50',
    VARIANTS[variant],
    iconOnly ? ICON_SIZES[size] : SIZES[size],
    className,
  );
}
