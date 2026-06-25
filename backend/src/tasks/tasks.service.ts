import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { Prisma, TaskPriority, TaskStatus, UserRole, ProjectRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskFilterDto } from './dto/task-filter.dto';
import { CreateCommentDto } from './dto/create-comment.dto';

// Priority sort order for Prisma raw ordering
const PRIORITY_ORDER: Record<TaskPriority, number> = {
  HIGH: 0,
  MEDIUM: 1,
  LOW: 2,
};

const TASK_INCLUDE = {
  assignee: { select: { id: true, name: true, email: true, role: true } },
  project: { select: { id: true, name: true } },
  _count: { select: { comments: true } },
} as const;

const TASK_DETAIL_INCLUDE = {
  assignee: { select: { id: true, name: true, email: true, role: true } },
  project: { select: { id: true, name: true } },
  comments: {
    include: {
      author: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'asc' as const },
  },
} as const;

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsService: ProjectsService,
  ) {}

  // ── Tasks for a specific project ──────────────────────────────────────────

  async findByProject(
    projectId: string,
    userId: string,
    userRole: UserRole,
    filters: TaskFilterDto,
  ) {
    await this.projectsService.assertMembership(projectId, userId, userRole);

    const { status, priority, assigneeId, page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = filters;

    const where: Prisma.TaskWhereInput = {
      projectId,
      ...(status && { status }),
      ...(priority && { priority }),
      ...(assigneeId && { assigneeId }),
    };

    const orderBy = this.buildOrderBy(sortBy, sortOrder);

    const [total, data] = await Promise.all([
      this.prisma.task.count({ where }),
      this.prisma.task.findMany({
        where,
        include: TASK_INCLUDE,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ── Tasks assigned to the current user (across all their projects) ─────────
  // Used by the mobile companion app

  async findMyTasks(userId: string, filters: TaskFilterDto) {
    const { status, priority, page = 1, limit = 50, sortBy = 'dueDate', sortOrder = 'asc' } = filters;

    const where: Prisma.TaskWhereInput = {
      assigneeId: userId,
      ...(status && { status }),
      ...(priority && { priority }),
    };

    const orderBy = this.buildOrderBy(sortBy, sortOrder);

    return this.prisma.task.findMany({
      where,
      include: TASK_INCLUDE,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  // ── Single task with full comment thread ──────────────────────────────────

  async findOne(taskId: string, userId: string, userRole: UserRole) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      include: TASK_DETAIL_INCLUDE,
    });

    if (!task) throw new NotFoundException(`Task ${taskId} not found`);

    // Ensure user has access to the project this task belongs to
    await this.projectsService.assertMembership(task.projectId, userId, userRole);

    return task;
  }

  // ── Create task ───────────────────────────────────────────────────────────

  async create(projectId: string, userId: string, userRole: UserRole, dto: CreateTaskDto) {
    await this.projectsService.assertMembership(projectId, userId, userRole);

    return this.prisma.task.create({
      data: {
        projectId,
        title: dto.title,
        description: dto.description ?? '',
        status: dto.status ?? TaskStatus.TODO,
        priority: dto.priority ?? TaskPriority.MEDIUM,
        assigneeId: dto.assigneeId ?? null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      },
      include: TASK_INCLUDE,
    });
  }

  // ── Update task ───────────────────────────────────────────────────────────
  // Allowed: assignee | project MANAGER | ADMIN

  async update(taskId: string, userId: string, userRole: UserRole, dto: UpdateTaskDto) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      select: { id: true, projectId: true, assigneeId: true },
    });
    if (!task) throw new NotFoundException(`Task ${taskId} not found`);

    await this.assertUpdatePermission(task, userId, userRole);

    return this.prisma.task.update({
      where: { id: taskId },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.priority !== undefined && { priority: dto.priority }),
        ...(dto.assigneeId !== undefined && { assigneeId: dto.assigneeId }),
        ...(dto.dueDate !== undefined && { dueDate: dto.dueDate ? new Date(dto.dueDate) : null }),
      },
      include: TASK_DETAIL_INCLUDE,
    });
  }

  // ── Comments ──────────────────────────────────────────────────────────────

  async addComment(taskId: string, userId: string, userRole: UserRole, dto: CreateCommentDto) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      select: { projectId: true },
    });
    if (!task) throw new NotFoundException(`Task ${taskId} not found`);

    await this.projectsService.assertMembership(task.projectId, userId, userRole);

    return this.prisma.comment.create({
      data: { taskId, authorId: userId, body: dto.body },
      include: { author: { select: { id: true, name: true, email: true } } },
    });
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private async assertUpdatePermission(
    task: { projectId: string; assigneeId: string | null },
    userId: string,
    userRole: UserRole,
  ): Promise<void> {
    if (userRole === UserRole.ADMIN) return;
    if (task.assigneeId === userId) return;

    const membership = await this.projectsService.getProjectMember(task.projectId, userId);
    if (membership?.role === ProjectRole.MANAGER) return;

    throw new ForbiddenException(
      'Only the task assignee, project manager, or an admin can update this task',
    );
  }

  buildOrderBy(
    sortBy: string,
    sortOrder: string,
  ): Prisma.TaskOrderByWithRelationInput | Prisma.TaskOrderByWithRelationInput[] {
    const dir = sortOrder === 'asc' ? 'asc' : 'desc';

    switch (sortBy) {
      case 'dueDate':
        // nulls last
        return [{ dueDate: dir }, { createdAt: 'desc' }];
      case 'priority':
        // Prisma doesn't support enum sort by custom order natively,
        // so we sort HIGH first by converting to secondary sort on createdAt
        return [{ priority: dir }, { createdAt: 'desc' }];
      case 'updatedAt':
        return { updatedAt: dir };
      default:
        return { createdAt: dir };
    }
  }
}
