'use client';

import Link from 'next/link';
import { MessageSquare, Calendar } from 'lucide-react';
import { Task } from '@/types';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { cn, PRIORITY_CONFIG, dueDateLabel } from '@/lib/utils';

interface TaskCardProps {
  task: Task;
  projectId: string;
}

export function TaskCard({ task, projectId }: TaskCardProps) {
  const accentClass = PRIORITY_CONFIG[task.priority].accentClass;
  const commentCount = task._count?.comments ?? task.comments?.length ?? 0;
  const due = dueDateLabel(task.dueDate);

  return (
    <Link
      href={`/projects/${projectId}/tasks/${task.id}`}
      className="group flex bg-white rounded-card border border-neutral-100 shadow-card hover:shadow-card-hover hover:border-neutral-200 transition-all duration-150 animate-fade-in overflow-hidden"
    >
      {/* Priority accent */}
      <div className={cn('w-1 shrink-0 rounded-l-card', accentClass)} />

      <div className="flex-1 p-4 min-w-0">
        {/* Top row */}
        <div className="flex items-start gap-2 mb-2">
          <StatusBadge status={task.status} />
          <PriorityBadge priority={task.priority} />
        </div>

        {/* Title */}
        <p className="text-[15px] font-semibold text-neutral-900 leading-snug group-hover:text-primary transition-colors line-clamp-2 mb-1">
          {task.title}
        </p>

        {/* Description preview */}
        {task.description && (
          <p className="text-[13px] text-neutral-500 line-clamp-2 mb-3 leading-relaxed">
            {task.description}
          </p>
        )}

        {/* Footer */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Assignee */}
          {task.assignee && (
            <div className="flex items-center gap-1.5">
              <Avatar name={task.assignee.name} size="xs" />
              <span className="text-[12px] text-neutral-500">{task.assignee.name.split(' ')[0]}</span>
            </div>
          )}

          {/* Due date */}
          {due && (
            <div className={cn('flex items-center gap-1 text-[12px]', due.overdue ? 'text-danger' : 'text-neutral-400')}>
              <Calendar size={11} />
              <span>{due.label}</span>
            </div>
          )}

          {/* Comments */}
          {commentCount > 0 && (
            <div className="flex items-center gap-1 text-[12px] text-neutral-400 ml-auto">
              <MessageSquare size={11} />
              <span>{commentCount}</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
