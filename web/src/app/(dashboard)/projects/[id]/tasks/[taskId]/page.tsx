'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Calendar, User, Flag, Tag, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Task, TaskStatus, TaskPriority, Project } from '@/types';
import { useAuth } from '@/providers/AuthProvider';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { CommentThread } from '@/components/tasks/CommentThread';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/EmptyState';
import { cn, STATUS_CONFIG, PRIORITY_CONFIG, formatDate, dueDateLabel, extractApiError } from '@/lib/utils';
import Link from 'next/link';

const STATUS_ORDER: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'DONE'];
const PRIORITY_ORDER: TaskPriority[] = ['LOW', 'MEDIUM', 'HIGH'];

function StatusPicker({ current, onChange, disabled }: { current: TaskStatus; onChange: (s: TaskStatus) => void; disabled?: boolean }) {
  return (
    <div className="flex gap-2 flex-wrap">
      {STATUS_ORDER.map((status) => {
        const cfg = STATUS_CONFIG[status];
        const active = current === status;
        return (
          <button
            key={status}
            disabled={disabled}
            onClick={() => !active && onChange(status)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium border transition-all',
              active
                ? cfg.className + ' border-current/20 ring-2 ring-current/15 scale-100'
                : 'bg-white border-neutral-200 text-neutral-500 hover:border-neutral-300 hover:text-neutral-700',
              disabled && 'opacity-50 cursor-not-allowed'
            )}
          >
            <span className={cn('w-2 h-2 rounded-full', active ? cfg.dotClass : 'bg-neutral-300')} />
            {cfg.label}
          </button>
        );
      })}
    </div>
  );
}

function PriorityPicker({ current, onChange, disabled }: { current: TaskPriority; onChange: (p: TaskPriority) => void; disabled?: boolean }) {
  return (
    <div className="flex gap-2 flex-wrap">
      {PRIORITY_ORDER.map((priority) => {
        const cfg = PRIORITY_CONFIG[priority];
        const active = current === priority;
        return (
          <button
            key={priority}
            disabled={disabled}
            onClick={() => !active && onChange(priority)}
            className={cn(
              'px-3 py-1.5 rounded-full text-[13px] font-medium border transition-all',
              active
                ? cfg.className + ' ring-2 ring-current/15'
                : 'bg-white border-neutral-200 text-neutral-500 hover:border-neutral-300 hover:text-neutral-700',
              disabled && 'opacity-50 cursor-not-allowed'
            )}
          >
            {cfg.label}
          </button>
        );
      })}
    </div>
  );
}

export default function TaskDetailPage() {
  const { id: projectId, taskId } = useParams<{ id: string; taskId: string }>();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [updateError, setUpdateError] = useState('');

  const { data: task, isLoading, isError, refetch } = useQuery({
    queryKey: ['task', taskId],
    queryFn: async () => { const { data } = await api.get<Task>(`/tasks/${taskId}`); return data; },
    enabled: !!taskId,
  });

  const { data: project } = useQuery({
    queryKey: ['project', projectId],
    queryFn: async () => { const { data } = await api.get<Project>(`/projects/${projectId}`); return data; },
    enabled: !!projectId,
  });

  const members = project?.members ?? [];
  const isAdmin = user?.role === 'ADMIN';
  const isAssignee = task?.assigneeId === user?.id;
  const isProjectManager = members.some(m => m.userId === user?.id && m.role === 'MANAGER');
  const canEdit = isAdmin || isAssignee || isProjectManager;

  const updateMutation = useMutation({
    mutationFn: (patch: Partial<Task>) =>
      api.patch<Task>(`/tasks/${taskId}`, patch).then(r => r.data),

    onMutate: async (patch) => {
      setUpdateError('');
      await qc.cancelQueries({ queryKey: ['task', taskId] });
      const snapshot = qc.getQueryData<Task>(['task', taskId]);
      qc.setQueryData<Task>(['task', taskId], old => old ? { ...old, ...patch } : old);
      return { snapshot };
    },

    onError: (_err, _vars, ctx) => {
      if (ctx?.snapshot) qc.setQueryData(['task', taskId], ctx.snapshot);
      setUpdateError(extractApiError(_err));
    },

    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['task', taskId] });
      qc.invalidateQueries({ queryKey: ['tasks', projectId] });
    },
  });

  const due = task ? dueDateLabel(task.dueDate) : null;

  return (
    <DashboardShell
      topBarTitle={task?.title ?? 'Task Detail'}
      topBarActions={
        <Link
          href={`/projects/${projectId}`}
          className="flex items-center gap-1.5 text-[13px] text-neutral-500 hover:text-neutral-800 transition-colors"
        >
          <ArrowLeft size={15} />
          Back to project
        </Link>
      }
    >
      <div className="p-6 max-w-3xl mx-auto">
        {isLoading ? (
          <div className="space-y-6">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <div className="flex gap-3">
              <Skeleton className="h-7 w-20 rounded-full" />
              <Skeleton className="h-7 w-20 rounded-full" />
            </div>
          </div>
        ) : isError ? (
          <ErrorState message="Failed to load task" onRetry={refetch} />
        ) : !task ? null : (
          <div className="space-y-6 animate-fade-in">
            {/* Title + badges */}
            <div className="bg-white rounded-card border border-neutral-100 shadow-card p-5">
              <h1 className="text-[22px] font-bold text-neutral-900 leading-snug">
                {task.title}
              </h1>

              <div className="flex flex-wrap gap-2 mt-3">
                <StatusBadge status={task.status} />
                <PriorityBadge priority={task.priority} />
              </div>

              {task.description && (
                <p className="mt-4 text-[15px] text-neutral-600 leading-relaxed whitespace-pre-wrap">
                  {task.description}
                </p>
              )}
            </div>

            {updateError && (
              <div className="flex items-center gap-2 bg-danger-light border border-danger-mid rounded-lg px-4 py-2.5 text-[13px] text-danger">
                ⚠ {updateError}
              </div>
            )}

            {/* Status control */}
            <section className="bg-white rounded-card border border-neutral-100 shadow-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <Tag size={15} className="text-neutral-400" />
                <h2 className="text-[13px] font-semibold text-neutral-500 uppercase tracking-wide">Status</h2>
                {updateMutation.isPending && <Loader2 size={13} className="animate-spin text-primary ml-auto" />}
              </div>
              <StatusPicker
                current={task.status}
                onChange={(status) => updateMutation.mutate({ status })}
                disabled={!canEdit || updateMutation.isPending}
              />
            </section>

            {/* Priority control */}
            <section className="bg-white rounded-card border border-neutral-100 shadow-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <Flag size={15} className="text-neutral-400" />
                <h2 className="text-[13px] font-semibold text-neutral-500 uppercase tracking-wide">Priority</h2>
              </div>
              <PriorityPicker
                current={task.priority}
                onChange={(priority) => updateMutation.mutate({ priority })}
                disabled={!canEdit || updateMutation.isPending}
              />
            </section>

            {/* Meta: assignee + due date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white rounded-card border border-neutral-100 shadow-card p-5">
                <div className="flex items-center gap-2 mb-3">
                  <User size={15} className="text-neutral-400" />
                  <h2 className="text-[13px] font-semibold text-neutral-500 uppercase tracking-wide">Assignee</h2>
                </div>
                {task.assignee ? (
                  <div className="flex items-center gap-3">
                    <Avatar name={task.assignee.name} size="md" />
                    <div>
                      <p className="text-[14px] font-semibold text-neutral-900">{task.assignee.name}</p>
                      <p className="text-[12px] text-neutral-400">{task.assignee.email}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-[13px] text-neutral-400">Unassigned</p>
                )}
                {canEdit && members.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-neutral-50">
                    <select
                      value={task.assigneeId ?? ''}
                      onChange={(e) => updateMutation.mutate({ assigneeId: e.target.value || null })}
                      disabled={updateMutation.isPending}
                      className="w-full h-9 px-3 rounded-btn border border-neutral-200 bg-white text-[13px] text-neutral-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all disabled:opacity-50"
                    >
                      <option value="">Unassigned</option>
                      {members.map(m => m.user && (
                        <option key={m.userId} value={m.userId}>{m.user.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-card border border-neutral-100 shadow-card p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Calendar size={15} className="text-neutral-400" />
                  <h2 className="text-[13px] font-semibold text-neutral-500 uppercase tracking-wide">Due Date</h2>
                </div>
                {due ? (
                  <p className={cn('text-[15px] font-medium', due.overdue ? 'text-danger' : 'text-neutral-900')}>
                    {due.label}
                    <span className="block text-[12px] text-neutral-400 font-normal mt-0.5">
                      {formatDate(task.dueDate)}
                    </span>
                  </p>
                ) : (
                  <p className="text-[13px] text-neutral-400">No due date</p>
                )}
                {canEdit && (
                  <div className="mt-3 pt-3 border-t border-neutral-50">
                    <input
                      type="date"
                      value={task.dueDate ? task.dueDate.slice(0, 10) : ''}
                      onChange={(e) => updateMutation.mutate({ dueDate: e.target.value || null })}
                      disabled={updateMutation.isPending}
                      className="w-full h-9 px-3 rounded-btn border border-neutral-200 bg-white text-[13px] text-neutral-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all disabled:opacity-50"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Created / Updated */}
            <div className="flex flex-wrap gap-4 text-[12px] text-neutral-400 px-1">
              <span>Created {formatDate(task.createdAt)}</span>
              <span>Updated {formatDate(task.updatedAt)}</span>
              {task.project && (
                <span>
                  Project:{' '}
                  <Link href={`/projects/${projectId}`} className="text-primary hover:underline">
                    {task.project.name}
                  </Link>
                </span>
              )}
            </div>

            {/* Comment thread */}
            <section className="bg-white rounded-card border border-neutral-100 shadow-card p-5">
              <h2 className="text-[15px] font-semibold text-neutral-900 mb-4">
                Comments
                {(task.comments?.length ?? 0) > 0 && (
                  <span className="ml-2 text-[12px] font-normal text-neutral-400">
                    ({task.comments!.length})
                  </span>
                )}
              </h2>
              <CommentThread
                taskId={taskId}
                comments={task.comments ?? []}
                currentUserId={user?.id}
              />
            </section>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
