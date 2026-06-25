import { LucideIcon } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon: Icon, title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 gap-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-neutral-100 flex items-center justify-center">
        <Icon size={28} className="text-neutral-300" />
      </div>
      <div className="space-y-1">
        <p className="text-[17px] font-semibold text-neutral-700">{title}</p>
        {description && <p className="text-[14px] text-neutral-400 max-w-sm">{description}</p>}
      </div>
      {actionLabel && onAction && (
        <Button variant="outline" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message = 'Something went wrong', onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 gap-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-danger-light flex items-center justify-center">
        <span className="text-danger text-2xl">⚠</span>
      </div>
      <div className="space-y-1">
        <p className="text-[17px] font-semibold text-neutral-700">Failed to load</p>
        <p className="text-[14px] text-neutral-400 max-w-sm">{message}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
