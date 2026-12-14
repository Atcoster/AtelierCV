import { cn } from '@/lib/cn';

export interface AtelierMarkProps {
  size?: number;
  className?: string;
}

export function AtelierMark({ size = 32, className }: AtelierMarkProps) {
  return (
    <img
      src="/logo.webp"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      decoding="async"
      fetchPriority="high"
      className={cn('shrink-0 object-contain select-none', className)}
    />
  );
}
