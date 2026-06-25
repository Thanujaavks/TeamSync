'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FolderKanban, Plus, Users, CheckSquare, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '@/lib/api';
import { Project } from '@/types';
import { useAuth } from '@/providers/AuthProvider';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { extractApiError, formatDate } from '@/lib/utils';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const schema = z.object({
  name: z.string().min(1, 'Project name is required').max(200),
  description: z.string().max(1000).optional(),
});
type FormData = z.infer<typeof schema>;

function CreateProjectModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [apiError, setApiError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const mutation = useMutation({
    mutationFn: (data: FormData) => api.post<Project>('/projects', data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['projects'] }); onClose(); },
    onError: (err) => setApiError(extractApiError(err)),
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 animate-fade-in">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-modal animate-slide-up overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
          <h2 className="text-[17px] font-semibold text-neutral-900">New Project</h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-700 transition-colors p-1 rounded"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="p-5 space-y-4">
          {apiError && <p className="text-[13px] text-danger bg-danger-light border border-danger-mid rounded-lg px-3 py-2">{apiError}</p>}
          <Input label="Project name *" placeholder="e.g. TeamSync MVP" error={errors.name?.message} {...register('name')} fullWidth autoFocus />
          <div>
            <label className="text-[13px] font-medium text-neutral-700 block mb-1.5">Description</label>
            <textarea rows={3} placeholder="What is this project about?" className="w-full resize-none rounded-btn border border-neutral-200 px-3 py-2 text-[14px] text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all" {...register('description')} />
          </div>
          <div className="flex gap-3 pt-1">
            <Button type="button" variant="outline" fullWidth onClick={onClose}>Cancel</Button>
            <Button type="submit" fullWidth loading={isSubmitting || mutation.isPending}>Create</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ProjectsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const { user } = useAuth();
  const canCreate = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  const { data: projects, isLoading, isError, refetch } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => { const { data } = await api.get<Project[]>('/projects'); return data; },
  });

  return (
    <DashboardShell
      topBarTitle="Projects"
      topBarActions={canCreate && (
        <Button size="sm" leftIcon={<Plus size={15} />} onClick={() => setShowCreate(true)}>
          New Project
        </Button>
      )}
    >
      <div className="p-6 max-w-5xl mx-auto">
        <div className="mb-6">
          <h1 className="text-[26px] font-bold text-neutral-900 tracking-tight">Your Projects</h1>
          <p className="text-[14px] text-neutral-500 mt-0.5">Select a project to view and manage tasks</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-card border border-neutral-100 p-5 space-y-3 shadow-card">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-3.5 w-1/2" />
                <div className="flex gap-4 pt-1">
                  <Skeleton className="h-3.5 w-16" />
                  <Skeleton className="h-3.5 w-16" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <ErrorState message="Failed to load projects" onRetry={refetch} />
        ) : !projects?.length ? (
          <EmptyState
            icon={FolderKanban}
            title="No projects yet"
            description={canCreate ? 'Create your first project to start tracking tasks.' : 'You haven\'t been added to any projects yet.'}
            actionLabel={canCreate ? 'Create Project' : undefined}
            onAction={canCreate ? () => setShowCreate(true) : undefined}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="group bg-white rounded-card border border-neutral-100 p-5 shadow-card hover:shadow-card-hover hover:border-neutral-200 transition-all duration-150 animate-fade-in flex flex-col gap-3"
              >
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-xl bg-primary-light flex items-center justify-center text-[13px] font-bold text-primary">
                    {project.name.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="text-[11px] text-neutral-400">{formatDate(project.createdAt)}</span>
                </div>

                <div>
                  <h3 className="text-[15px] font-semibold text-neutral-900 group-hover:text-primary transition-colors mb-0.5">{project.name}</h3>
                  {project.description && (
                    <p className="text-[13px] text-neutral-500 line-clamp-2">{project.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-4 text-[12px] text-neutral-400 mt-auto pt-1 border-t border-neutral-50">
                  <span className="flex items-center gap-1">
                    <CheckSquare size={12} />
                    {project._count?.tasks ?? 0} tasks
                  </span>
                  <span className="flex items-center gap-1">
                    <Users size={12} />
                    {project.members?.length ?? 0} members
                  </span>
                  {project.owner && (
                    <span className="flex items-center gap-1.5 ml-auto">
                      <Avatar name={project.owner.name} size="xs" />
                      <span>{project.owner.name.split(' ')[0]}</span>
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {showCreate && <CreateProjectModal onClose={() => setShowCreate(false)} />}
    </DashboardShell>
  );
}
