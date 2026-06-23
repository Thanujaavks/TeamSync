import { api } from './api';
import { Task, Comment, TaskFilters, PaginatedResponse } from '../types';
import { saveTasksCache, getTasksCache } from './storage';

// ── My tasks ─────────────────────────────────────────────────────────────────

export async function getMyTasks(filters: TaskFilters = {}): Promise<Task[]> {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.priority) params.set('priority', filters.priority);
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit ?? 20));
  if (filters.sortBy) params.set('sortBy', filters.sortBy);
  if (filters.sortOrder) params.set('sortOrder', filters.sortOrder ?? 'asc');

  // Fetch tasks assigned to the current user across all their projects
  // The backend supports filtering by assigneeId; we use a special endpoint for "mine"
  const { data } = await api.get<Task[]>('/tasks/my', { params });

  await saveTasksCache(data);
  return data;
}

export async function getCachedTasks(): Promise<{ data: Task[]; cachedAt: number } | null> {
  return getTasksCache<Task[]>();
}

// ── Single task ───────────────────────────────────────────────────────────────

export async function getTask(taskId: string): Promise<Task> {
  const { data } = await api.get<Task>(`/tasks/${taskId}`);
  return data;
}

// ── Update task ───────────────────────────────────────────────────────────────

export async function updateTask(
  taskId: string,
  payload: Partial<Pick<Task, 'status' | 'title' | 'description' | 'priority' | 'dueDate'>>
): Promise<Task> {
  const { data } = await api.patch<Task>(`/tasks/${taskId}`, payload);
  return data;
}

// ── Comments ──────────────────────────────────────────────────────────────────

export async function addComment(taskId: string, body: string): Promise<Comment> {
  const { data } = await api.post<Comment>(`/tasks/${taskId}/comments`, { body });
  return data;
}
