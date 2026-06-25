import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { TaskStatus, TaskPriority, UserRole, ProjectRole } from '@prisma/client';
import { TasksService } from '../src/tasks/tasks.service';
import { ProjectsService } from '../src/projects/projects.service';
import { PrismaService } from '../src/prisma/prisma.service';

// ── Minimal stubs ─────────────────────────────────────────────────────────────

const makePrismaStub = () => ({
  task: {
    count: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  comment: {
    create: jest.fn(),
  },
});

const makeProjectsStub = () => ({
  assertMembership: jest.fn().mockResolvedValue(undefined),
  getProjectMember: jest.fn(),
});

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeTask(overrides = {}) {
  return {
    id: 'task-1',
    projectId: 'proj-1',
    title: 'Test task',
    description: '',
    status: TaskStatus.TODO,
    priority: TaskPriority.MEDIUM,
    assigneeId: 'user-2',
    dueDate: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('TasksService', () => {
  let service: TasksService;
  let prisma: ReturnType<typeof makePrismaStub>;
  let projects: ReturnType<typeof makeProjectsStub>;

  beforeEach(async () => {
    prisma = makePrismaStub();
    projects = makeProjectsStub();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: PrismaService, useValue: prisma },
        { provide: ProjectsService, useValue: projects },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
  });

  afterEach(() => jest.clearAllMocks());

  // ── findByProject ──────────────────────────────────────────────────────────

  describe('findByProject', () => {
    it('returns paginated tasks with correct skip/take', async () => {
      prisma.task.count.mockResolvedValue(45);
      prisma.task.findMany.mockResolvedValue([makeTask()]);

      const result = await service.findByProject('proj-1', 'user-1', UserRole.MEMBER, {
        page: 3,
        limit: 10,
      });

      expect(prisma.task.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 20, take: 10 }),
      );
      expect(result.total).toBe(45);
      expect(result.totalPages).toBe(5);
      expect(result.page).toBe(3);
    });

    it('filters by status when provided', async () => {
      prisma.task.count.mockResolvedValue(2);
      prisma.task.findMany.mockResolvedValue([]);

      await service.findByProject('proj-1', 'user-1', UserRole.MEMBER, {
        status: TaskStatus.IN_PROGRESS,
      });

      expect(prisma.task.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: TaskStatus.IN_PROGRESS }),
        }),
      );
    });

    it('filters by priority when provided', async () => {
      prisma.task.count.mockResolvedValue(1);
      prisma.task.findMany.mockResolvedValue([]);

      await service.findByProject('proj-1', 'user-1', UserRole.MEMBER, {
        priority: TaskPriority.HIGH,
      });

      expect(prisma.task.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ priority: TaskPriority.HIGH }),
        }),
      );
    });

    it('filters by assigneeId when provided', async () => {
      prisma.task.count.mockResolvedValue(3);
      prisma.task.findMany.mockResolvedValue([]);

      await service.findByProject('proj-1', 'user-1', UserRole.MEMBER, {
        assigneeId: 'user-42',
      });

      expect(prisma.task.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ assigneeId: 'user-42' }),
        }),
      );
    });

    it('combines multiple filters', async () => {
      prisma.task.count.mockResolvedValue(1);
      prisma.task.findMany.mockResolvedValue([]);

      await service.findByProject('proj-1', 'user-1', UserRole.MEMBER, {
        status: TaskStatus.DONE,
        priority: TaskPriority.LOW,
        assigneeId: 'user-5',
      });

      expect(prisma.task.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            projectId: 'proj-1',
            status: TaskStatus.DONE,
            priority: TaskPriority.LOW,
            assigneeId: 'user-5',
          },
        }),
      );
    });

    it('does not include undefined filter keys when filters are absent', async () => {
      prisma.task.count.mockResolvedValue(0);
      prisma.task.findMany.mockResolvedValue([]);

      await service.findByProject('proj-1', 'user-1', UserRole.MEMBER, {});

      const callArgs = prisma.task.findMany.mock.calls[0][0];
      expect(callArgs.where).not.toHaveProperty('status');
      expect(callArgs.where).not.toHaveProperty('priority');
      expect(callArgs.where).not.toHaveProperty('assigneeId');
    });

    it('sorts by dueDate when sortBy=dueDate', async () => {
      prisma.task.count.mockResolvedValue(0);
      prisma.task.findMany.mockResolvedValue([]);

      await service.findByProject('proj-1', 'user-1', UserRole.MEMBER, {
        sortBy: 'dueDate',
        sortOrder: 'asc',
      });

      const callArgs = prisma.task.findMany.mock.calls[0][0];
      expect(callArgs.orderBy[0]).toEqual({ dueDate: 'asc' });
    });

    it('throws ForbiddenException when user is not a member', async () => {
      projects.assertMembership.mockRejectedValue(new ForbiddenException());

      await expect(
        service.findByProject('proj-1', 'user-outside', UserRole.MEMBER, {}),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('calculates totalPages correctly for exact multiples', async () => {
      prisma.task.count.mockResolvedValue(40);
      prisma.task.findMany.mockResolvedValue([]);

      const result = await service.findByProject('proj-1', 'u', UserRole.ADMIN, {
        page: 1,
        limit: 10,
      });

      expect(result.totalPages).toBe(4);
    });

    it('calculates totalPages correctly for non-exact multiples', async () => {
      prisma.task.count.mockResolvedValue(41);
      prisma.task.findMany.mockResolvedValue([]);

      const result = await service.findByProject('proj-1', 'u', UserRole.ADMIN, {
        page: 1,
        limit: 10,
      });

      expect(result.totalPages).toBe(5);
    });
  });

  // ── findMyTasks ───────────────────────────────────────────────────────────

  describe('findMyTasks', () => {
    it('filters tasks by the current user as assignee', async () => {
      prisma.task.findMany.mockResolvedValue([]);

      await service.findMyTasks('user-42', {});

      expect(prisma.task.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ assigneeId: 'user-42' }),
        }),
      );
    });

    it('applies status filter on top of assignee filter', async () => {
      prisma.task.findMany.mockResolvedValue([]);

      await service.findMyTasks('user-1', { status: TaskStatus.IN_PROGRESS });

      const callArgs = prisma.task.findMany.mock.calls[0][0];
      expect(callArgs.where).toEqual(
        expect.objectContaining({
          assigneeId: 'user-1',
          status: TaskStatus.IN_PROGRESS,
        }),
      );
    });
  });

  // ── update — authorization ────────────────────────────────────────────────

  describe('update — authorization', () => {
    it('allows ADMIN to update any task', async () => {
      const task = makeTask({ assigneeId: 'other-user' });
      prisma.task.findUnique.mockResolvedValue(task);
      prisma.task.update.mockResolvedValue(task);

      await expect(
        service.update('task-1', 'admin-id', UserRole.ADMIN, { title: 'New title' }),
      ).resolves.toBeDefined();
    });

    it('allows assignee to update their own task', async () => {
      const task = makeTask({ assigneeId: 'user-42' });
      prisma.task.findUnique.mockResolvedValue(task);
      prisma.task.update.mockResolvedValue(task);

      await expect(
        service.update('task-1', 'user-42', UserRole.MEMBER, { status: TaskStatus.DONE }),
      ).resolves.toBeDefined();
    });

    it('allows project MANAGER to update tasks they are not assigned to', async () => {
      const task = makeTask({ assigneeId: 'different-user' });
      prisma.task.findUnique.mockResolvedValue(task);
      prisma.task.update.mockResolvedValue(task);
      projects.getProjectMember.mockResolvedValue({ role: ProjectRole.MANAGER });

      await expect(
        service.update('task-1', 'manager-id', UserRole.MEMBER, { priority: TaskPriority.HIGH }),
      ).resolves.toBeDefined();
    });

    it('throws ForbiddenException for a MEMBER who is not the assignee', async () => {
      const task = makeTask({ assigneeId: 'other-user' });
      prisma.task.findUnique.mockResolvedValue(task);
      projects.getProjectMember.mockResolvedValue({ role: ProjectRole.MEMBER });

      await expect(
        service.update('task-1', 'random-member', UserRole.MEMBER, { status: TaskStatus.DONE }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('throws NotFoundException when task does not exist', async () => {
      prisma.task.findUnique.mockResolvedValue(null);

      await expect(
        service.update('ghost-task', 'user-1', UserRole.ADMIN, {}),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  // ── buildOrderBy helper ───────────────────────────────────────────────────

  describe('buildOrderBy', () => {
    it.each([
      ['dueDate', 'asc', [{ dueDate: 'asc' }, { createdAt: 'desc' }]],
      ['dueDate', 'desc', [{ dueDate: 'desc' }, { createdAt: 'desc' }]],
      ['priority', 'asc', [{ priority: 'asc' }, { createdAt: 'desc' }]],
      ['createdAt', 'desc', { createdAt: 'desc' }],
      ['updatedAt', 'asc', { updatedAt: 'asc' }],
    ])('sortBy=%s sortOrder=%s → %j', (sortBy, sortOrder, expected) => {
      expect(service.buildOrderBy(sortBy, sortOrder)).toEqual(expected);
    });
  });
});
