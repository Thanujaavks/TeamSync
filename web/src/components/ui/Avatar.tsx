import { cn, getInitials, avatarColorClass } from '@/lib/utils';

interface AvatarProps {
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'w-5 h-5 text-[9px]',
  sm: 'w-7 h-7 text-[11px]',
  md: 'w-8 h-8 text-[13px]',
  lg: 'w-10 h-10 text-[15px]',
};

export function Avatar({ name, size = 'md', className }: AvatarProps) {
  return (
    <div
      className={cn(
        'rounded-full flex items-center justify-center text-white font-bold shrink-0',
        avatarColorClass(name),
        SIZE_CLASSES[size],
        className
      )}
      title={name}
    >
      {getInitials(name)}
    </div>
  );
}
