export type UserRole = 'ADMIN' | 'MANAGER' | 'MEMBER';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type ProjectRole = 'MANAGER' | 'MEMBER';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  createdAt: string;
  owner?: Pick<User, 'id' | 'name' | 'email'>;
  members?: ProjectMember[];
  _count?: { tasks: number };
}

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  role: ProjectRole;
  user?: Pick<User, 'id' | 'name' | 'email' | 'role'>;
}

export interface Task {
  id: string;
  projectId: string;
  project?: Pick<Project, 'id' | 'name'>;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  assignee?: Pick<User, 'id' | 'name' | 'email'> | null;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  comments?: Comment[];
  _count?: { comments: number };
}

export interface Comment {
  id: string;
  taskId: string;
  authorId: string;
  author?: Pick<User, 'id' | 'name' | 'email'>;
  body: string;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AuthUser {
  user: User;
  accessToken: string;
}

export interface TaskFilters {
  status?: TaskStatus | '';
  priority?: TaskPriority | '';
  assigneeId?: string;
  page?: number;
  limit?: number;
  sortBy?: 'dueDate' | 'priority' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export interface ApiError {
  statusCode: number;
  error: string;
  message: string | string[];
}
