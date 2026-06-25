import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskFilterDto } from './dto/task-filter.dto';
import { CreateCommentDto } from './dto/create-comment.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';

@ApiTags('Tasks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  // ── My tasks (mobile companion) ───────────────────────────────────────────

  @Get('tasks/my')
  @ApiOperation({
    summary: "Get all tasks assigned to the current user (across all projects)",
    description: "Used by the mobile companion app for the personal task list view.",
  })
  @ApiResponse({ status: 200, description: 'Array of tasks assigned to the current user' })
  getMyTasks(@CurrentUser() user: RequestUser, @Query() filters: TaskFilterDto) {
    return this.tasksService.findMyTasks(user.sub, filters);
  }

  // ── Tasks within a project ────────────────────────────────────────────────

  @Get('projects/:projectId/tasks')
  @ApiOperation({ summary: 'List tasks for a project with filtering, pagination, and sorting' })
  @ApiResponse({ status: 200, description: 'Paginated task list' })
  @ApiResponse({ status: 403, description: 'Not a project member' })
  findByProject(
    @Param('projectId') projectId: string,
    @CurrentUser() user: RequestUser,
    @Query() filters: TaskFilterDto,
  ) {
    return this.tasksService.findByProject(projectId, user.sub, user.role as UserRole, filters);
  }

  @Post('projects/:projectId/tasks')
  @ApiOperation({ summary: 'Create a task in a project' })
  @ApiResponse({ status: 201, description: 'Task created' })
  createTask(
    @Param('projectId') projectId: string,
    @CurrentUser() user: RequestUser,
    @Body() dto: CreateTaskDto,
  ) {
    return this.tasksService.create(projectId, user.sub, user.role as UserRole, dto);
  }

  // ── Individual task ───────────────────────────────────────────────────────

  @Get('tasks/:id')
  @ApiOperation({ summary: 'Get a task by ID — includes assignee and full comment thread' })
  @ApiResponse({ status: 200, description: 'Task detail' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  findOne(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    return this.tasksService.findOne(id, user.sub, user.role as UserRole);
  }

  @Patch('tasks/:id')
  @ApiOperation({
    summary: 'Update a task',
    description: 'Only the task assignee, project manager, or an ADMIN can update a task.',
  })
  @ApiResponse({ status: 200, description: 'Updated task' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  updateTask(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasksService.update(id, user.sub, user.role as UserRole, dto);
  }

  // ── Comments ──────────────────────────────────────────────────────────────

  @Post('tasks/:id/comments')
  @ApiOperation({ summary: 'Add a comment to a task' })
  @ApiResponse({ status: 201, description: 'Comment added' })
  addComment(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body() dto: CreateCommentDto,
  ) {
    return this.tasksService.addComment(id, user.sub, user.role as UserRole, dto);
  }
}
