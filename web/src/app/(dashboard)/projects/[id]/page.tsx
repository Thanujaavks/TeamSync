'use client';

import { useState, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Plus, ListChecks, CheckSquare2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Project, Task, TaskFilters, PaginatedResponse, ProjectMember } from '@/types';
import { useAuth } from '@/providers/AuthProvider';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { TaskCard } from '@/components/tasks/TaskCard';
import { TaskFilters as TaskFiltersBar } from '@/components/tasks/TaskFilters';
import { CreateTaskModal } from '@/components/tasks/CreateTaskModal';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';

function buildQueryString(filters: TaskFilters): string {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.priority) params.set('priority', filters.priority);
  if (filters.assigneeId) params.set('assigneeId', filters.assigneeId);
  if (filters.sortBy) params.set('sortBy', filters.sortBy);
  if (filters.sortOrder) params.set('sortOrder', filters.sortOrder);
  params.set('page', String(filters.page ?? 1));
  params.set('limit', '50');
  return params.toString();
}

function ProjectStats({ tasks }: { tasks: Task[] }) {
  const todo = tasks.filter(t => t.status === 'TODO').length;
  const inProg = tasks.filter(t => t.status === 'IN_PROGRESS').length;
  const done = tasks.filter(t => t.status === 'DONE').length;
  const total = tasks.length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <div className="bg-white rounded-card border border-neutral-100 shadow-card p-4 flex flex-col sm:flex-row sm:items-center gap-4">
      <div className="flex gap-5">
        <div className="text-center">
          <div className="text-[22px] font-bold text-neutral-900">{total}</div>
          <div className="text-[11px] text-neutral-400 uppercase tracking-wide">Total</div>
        </div>
        <div className="text-center">
          <div className="text-[22px] font-bold text-neutral-500">{todo}</div>
          <div className="text-[11px] text-neutral-400 uppercase tracking-wide">To Do</div>
        </div>
        <div className="text-center">
          <div className="text-[22px] font-bold text-primary">{inProg}</div>
          <div className="text-[11px] text-neutral-400 uppercase tracking-wide">In Progress</div>
        </div>
        <div className="text-center">
          <div className="text-[22px] font-bold text-success">{done}</div>
          <div className="text-[11px] text-neutral-400 uppercase tracking-wide">Done</div>
        </div>
      </div>
      <div className="flex-1 sm:ml-4">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[12px] text-neutral-500">Progress</span>
          <span className="text-[12px] font-semibold text-neutral-700">{pct}%</span>
        </div>
        <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-success rounded-full transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [showCreate, setShowCreate] = useState(false);
  const [filters, setFilters] = useState<TaskFilters>({
    status: '',
    priority: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
  });

  const { data: project, isLoading: loadingProject } = useQuery({
    queryKey: ['project', id],
    queryFn: async () => { const { data } = await api.get<Project>(`/projects/${id}`); return data; },
    enabled: !!id,
  });

  const { data: tasksResp, isLoading: loadingTasks, isError, refetch } = useQuery({
    queryKey: ['tasks', id, filters],
    queryFn: async () => {
      const qs = buildQueryString(filters);
      const { data } = await api.get<PaginatedResponse<Task>>(`/projects/${id}/tasks?${qs}`);
      return data;
    },
    enabled: !!id,
  });

  const tasks = tasksResp?.data ?? [];

  const members: ProjectMember[] = useMemo(() => project?.members ?? [], [project]);

  const canCreate = user?.role === 'ADMIN' || user?.role === 'MANAGER' || members.some(
    m => m.userId === user?.id && m.role === 'MANAGER'
  );

  const handleFilterChange = (partial: Partial<TaskFilters>) => {
    setFilters(f => ({ ...f, ...partial, page: 1 }));
  };

  const topBarActions = canCreate ? (
    <Button size="sm" leftIcon={<Plus size={15} />} onClick={() => setShowCreate(true)}>
      Add Task
    </Button>
  ) : undefined;

  return (
    <DashboardShell
      topBarTitle={loadingProject ? 'Loading…' : (project?.name ?? 'Project')}
      topBarActions={topBarActions}
    >
      <div className="p-6 max-w-5xl mx-auto space-y-5">
        {/* Project header */}
        <div>
          {loadingProject ? (
            <div className="space-y-2">
              <Skeleton className="h-7 w-56" />
              <Skeleton className="h-4 w-80" />
            </div>
          ) : project ? (
            <>
              <h1 className="text-[26px] font-bold text-neutral-900 tracking-tight">{project.name}</h1>
              {project.description && (
                <p className="text-[14px] text-neutral-500 mt-0.5">{project.description}</p>
              )}
            </>
          ) : null}
        </div>

        {/* Stats bar */}
        {!loadingTasks && tasks.length > 0 && <ProjectStats tasks={tasks} />}

        {/* Filters */}
        <TaskFiltersBar filters={filters} onChange={handleFilterChange} members={members} />

        {/* Task list */}
        {loadingTasks ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-white rounded-card border border-neutral-100 p-4 shadow-card flex gap-3">
                <div className="w-1 rounded shrink-0 bg-neutral-200" />
                <div className="flex-1 space-y-2">
                  <div className="flex gap-2">
                    <Skeleton className="h-5 w-16 rounded-full" />
                    <Skeleton className="h-5 w-14 rounded-full" />
                  </div>
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-3.5 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <ErrorState message="Failed to load tasks" onRetry={refetch} />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={filters.status || filters.priority || filters.assigneeId ? ListChecks : CheckSquare2}
            title={filters.status || filters.priority || filters.assigneeId ? 'No matching tasks' : 'No tasks yet'}
            description={
              filters.status || filters.priority || filters.assigneeId
                ? 'Try clearing the filters to see all tasks.'
                : canCreate
                ? 'Add the first task to get this project moving.'
                : 'Tasks will appear here once they are created.'
            }
            actionLabel={canCreate && !(filters.status || filters.priority || filters.assigneeId) ? 'Add Task' : undefined}
            onAction={canCreate && !(filters.status || filters.priority || filters.assigneeId) ? () => setShowCreate(true) : undefined}
          />
        ) : (
          <div className="space-y-3">
            {tasks.map(task => (
              <TaskCard key={task.id} task={task} projectId={id} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {tasksResp && tasksResp.totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <span className="text-[13px] text-neutral-400">
              Page {tasksResp.page} of {tasksResp.totalPages} · {tasksResp.total} tasks
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={tasksResp.page <= 1}
                onClick={() => setFilters(f => ({ ...f, page: (f.page ?? 1) - 1 }))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={tasksResp.page >= tasksResp.totalPages}
                onClick={() => setFilters(f => ({ ...f, page: (f.page ?? 1) + 1 }))}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {showCreate && (
        <CreateTaskModal
          projectId={id}
          members={members}
          onClose={() => setShowCreate(false)}
        />
      )}
    </DashboardShell>
  );
}
