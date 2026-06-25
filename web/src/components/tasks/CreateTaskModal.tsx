'use client';

import { useEffect, useRef } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { Task, TaskStatus, TaskPriority, ProjectMember } from '@/types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { extractApiError } from '@/lib/utils';

const schema = z.object({
  title: z.string().min(1, 'Title is required').max(300),
  description: z.string().max(5000).optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'DONE']).default('TODO'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
  assigneeId: z.string().optional(),
  dueDate: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

interface CreateTaskModalProps {
  projectId: string;
  members?: ProjectMember[];
  onClose: () => void;
}

export function CreateTaskModal({ projectId, members, onClose }: CreateTaskModalProps) {
  const qc = useQueryClient();
  const overlayRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      api.post<Task>(`/projects/${projectId}/tasks`, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks', projectId] });
      onClose();
    },
    onError: (err) => {
      setError('root', { message: extractApiError(err) });
    },
  });

  const onSubmit = (data: FormData) => mutation.mutate(data);

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 animate-fade-in"
      onClick={(e) => e.target === overlayRef.current && onClose()}
    >
      <div className="w-full sm:max-w-lg bg-white rounded-2xl shadow-modal animate-slide-up overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
          <h2 className="text-[17px] font-semibold text-neutral-900">Create Task</h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-700 transition-colors p-1 rounded">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
          {errors.root && (
            <p className="text-[13px] text-danger bg-danger-light border border-danger-mid rounded-lg px-3 py-2">
              {errors.root.message}
            </p>
          )}

          <Input
            label="Title *"
            placeholder="What needs to be done?"
            error={errors.title?.message}
            {...register('title')}
            fullWidth
            autoFocus
          />

          <div>
            <label className="text-[13px] font-medium text-neutral-700 block mb-1.5">Description</label>
            <textarea
              rows={3}
              placeholder="Add more detail (optional)"
              className="w-full resize-none rounded-btn border border-neutral-200 px-3 py-2 text-[14px] text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
              {...register('description')}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[13px] font-medium text-neutral-700 block mb-1.5">Status</label>
              <select
                className="w-full h-11 px-3 rounded-btn border border-neutral-200 bg-white text-[14px] text-neutral-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
                {...register('status')}
              >
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="DONE">Done</option>
              </select>
            </div>

            <div>
              <label className="text-[13px] font-medium text-neutral-700 block mb-1.5">Priority</label>
              <select
                className="w-full h-11 px-3 rounded-btn border border-neutral-200 bg-white text-[14px] text-neutral-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
                {...register('priority')}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {members && (
              <div>
                <label className="text-[13px] font-medium text-neutral-700 block mb-1.5">Assignee</label>
                <select
                  className="w-full h-11 px-3 rounded-btn border border-neutral-200 bg-white text-[14px] text-neutral-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
                  {...register('assigneeId')}
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => m.user && (
                    <option key={m.userId} value={m.userId}>{m.user.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="text-[13px] font-medium text-neutral-700 block mb-1.5">Due Date</label>
              <input
                type="date"
                className="w-full h-11 px-3 rounded-btn border border-neutral-200 bg-white text-[14px] text-neutral-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
                {...register('dueDate')}
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" fullWidth onClick={onClose}>Cancel</Button>
            <Button type="submit" fullWidth loading={isSubmitting || mutation.isPending} leftIcon={<Plus size={16} />}>
              Create Task
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
