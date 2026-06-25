'use client';

import { TaskFilters as TFilters, TaskStatus, TaskPriority, ProjectMember } from '@/types';
import { cn } from '@/lib/utils';

interface TaskFiltersProps {
  filters: TFilters;
  onChange: (f: Partial<TFilters>) => void;
  members?: ProjectMember[];
}

const STATUS_TABS: { value: TaskStatus | ''; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'TODO', label: 'To Do' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'DONE', label: 'Done' },
];

const PRIORITIES: { value: TaskPriority | ''; label: string }[] = [
  { value: '', label: 'All priorities' },
  { value: 'HIGH', label: '🔴 High' },
  { value: 'MEDIUM', label: '🟡 Medium' },
  { value: 'LOW', label: '⚪ Low' },
];

export function TaskFilters({ filters, onChange, members }: TaskFiltersProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
      {/* Status tabs */}
      <div className="flex items-center bg-neutral-100 rounded-lg p-1 gap-0.5 w-fit">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => onChange({ status: tab.value as TaskStatus | '' })}
            className={cn(
              'px-3 py-1.5 rounded-md text-[13px] font-medium transition-all',
              filters.status === tab.value
                ? 'bg-white text-neutral-900 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-700'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Priority filter */}
      <select
        value={filters.priority ?? ''}
        onChange={(e) => onChange({ priority: e.target.value as TaskPriority | '' })}
        className="h-9 px-3 rounded-lg border border-neutral-200 bg-white text-[13px] text-neutral-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all cursor-pointer"
      >
        {PRIORITIES.map((p) => (
          <option key={p.value} value={p.value}>{p.label}</option>
        ))}
      </select>

      {/* Assignee filter */}
      {members && members.length > 0 && (
        <select
          value={filters.assigneeId ?? ''}
          onChange={(e) => onChange({ assigneeId: e.target.value || undefined })}
          className="h-9 px-3 rounded-lg border border-neutral-200 bg-white text-[13px] text-neutral-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all cursor-pointer"
        >
          <option value="">All assignees</option>
          {members.map((m) => (
            m.user && (
              <option key={m.userId} value={m.userId}>{m.user.name}</option>
            )
          ))}
        </select>
      )}

      {/* Sort */}
      <select
        value={`${filters.sortBy ?? 'createdAt'}:${filters.sortOrder ?? 'desc'}`}
        onChange={(e) => {
          const [sortBy, sortOrder] = e.target.value.split(':') as [TFilters['sortBy'], TFilters['sortOrder']];
          onChange({ sortBy, sortOrder });
        }}
        className="h-9 px-3 rounded-lg border border-neutral-200 bg-white text-[13px] text-neutral-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all cursor-pointer"
      >
        <option value="createdAt:desc">Newest first</option>
        <option value="createdAt:asc">Oldest first</option>
        <option value="dueDate:asc">Due date ↑</option>
        <option value="dueDate:desc">Due date ↓</option>
        <option value="priority:asc">Priority ↑</option>
      </select>
    </div>
  );
}
