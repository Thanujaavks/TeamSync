import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { TaskPriority, TaskStatus } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ── Date helpers ──────────────────────────────────────────────────────────────

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function timeAgo(dateStr: string): string {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return formatDate(dateStr);
}

export function dueDateLabel(dateStr: string | null): { label: string; overdue: boolean } | null {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  const now = new Date();
  const isOverdue = date < now;
  const diff = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (diff === 0) return { label: 'Due today', overdue: false };
  if (diff === 1) return { label: 'Due tomorrow', overdue: false };
  if (diff === -1) return { label: 'Yesterday', overdue: true };
  if (isOverdue) return { label: `${Math.abs(diff)}d overdue`, overdue: true };
  if (diff <= 7) return { label: `${diff}d left`, overdue: false };
  return { label: formatDate(dateStr), overdue: false };
}

// ── Status & Priority display config ─────────────────────────────────────────

export const STATUS_CONFIG: Record<TaskStatus, { label: string; className: string; dotClass: string }> = {
  TODO: {
    label: 'To Do',
    className: 'bg-neutral-100 text-neutral-600',
    dotClass: 'bg-neutral-400',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    className: 'bg-primary-mid text-primary-dark',
    dotClass: 'bg-primary',
  },
  DONE: {
    label: 'Done',
    className: 'bg-success-mid text-success',
    dotClass: 'bg-success',
  },
};

export const PRIORITY_CONFIG: Record<TaskPriority, { label: string; className: string; accentClass: string }> = {
  LOW: {
    label: 'Low',
    className: 'bg-neutral-50 text-neutral-500 border border-neutral-200',
    accentClass: 'bg-neutral-300',
  },
  MEDIUM: {
    label: 'Medium',
    className: 'bg-warning-light text-warning border border-warning-mid',
    accentClass: 'bg-warning',
  },
  HIGH: {
    label: 'High',
    className: 'bg-danger-light text-danger border border-danger-mid',
    accentClass: 'bg-danger',
  },
};

// ── Misc helpers ──────────────────────────────────────────────────────────────

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

const AVATAR_COLORS = [
  'bg-blue-500', 'bg-purple-500', 'bg-pink-500', 'bg-amber-500',
  'bg-green-500', 'bg-cyan-500', 'bg-red-500', 'bg-indigo-500',
];

export function avatarColorClass(name: string): string {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) & 0xffff;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function extractApiError(error: unknown): string {
  if (error && typeof error === 'object' && 'response' in error) {
    const resp = (error as { response: { data: { message: string | string[] } } }).response;
    const msg = resp?.data?.message;
    if (Array.isArray(msg)) return msg[0];
    if (typeof msg === 'string') return msg;
  }
  if (error instanceof Error) return error.message;
  return 'An unexpected error occurred';
}
