import { Link } from 'react-router';
import { Clapperboard } from 'lucide-react';
import { cn } from '../../lib/cn';

export function LogoMark({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid size-9 place-items-center rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 text-neutral-950 shadow-[0_6px_18px_-6px] shadow-amber-500/60',
        className,
      )}
    >
      <Clapperboard className="size-[19px]" strokeWidth={2.2} />
    </span>
  );
}

export function Logo({ className, onClick }) {
  return (
    <Link to="/" onClick={onClick} aria-label="YML, Your Movie List: home" className={cn('group/logo flex items-center gap-2.5 rounded-xl', className)}>
      <LogoMark className="transition-transform duration-300 group-hover/logo:-rotate-6" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[26px] leading-none tracking-tight text-fg">YML</span>
        <span className="mt-0.5 hidden text-[10px] font-medium uppercase tracking-[0.18em] text-fg-subtle sm:block">
          Your Movie List
        </span>
      </span>
    </Link>
  );
}
