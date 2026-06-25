// Plain-JS seed — runs in the production Docker image (no ts-node required)
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database…');

  const PASSWORD_HASH = await bcrypt.hash('Password1!', 12);

  // ── Users ─────────────────────────────────────────────────────────────────
  const admin = await prisma.user.upsert({
    where: { email: 'admin@teamsync.dev' },
    update: {},
    create: { email: 'admin@teamsync.dev', passwordHash: PASSWORD_HASH, name: 'Alex Admin', role: 'ADMIN' },
  });

  const manager = await prisma.user.upsert({
    where: { email: 'manager@teamsync.dev' },
    update: {},
    create: { email: 'manager@teamsync.dev', passwordHash: PASSWORD_HASH, name: 'Morgan Manager', role: 'MANAGER' },
  });

  const alice = await prisma.user.upsert({
    where: { email: 'alice@teamsync.dev' },
    update: {},
    create: { email: 'alice@teamsync.dev', passwordHash: PASSWORD_HASH, name: 'Alice Chen', role: 'MEMBER' },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob@teamsync.dev' },
    update: {},
    create: { email: 'bob@teamsync.dev', passwordHash: PASSWORD_HASH, name: 'Bob Rivera', role: 'MEMBER' },
  });

  console.log('Users:', [admin.email, manager.email, alice.email, bob.email].join(', '));

  // ── Projects ──────────────────────────────────────────────────────────────
  const project = await prisma.project.upsert({
    where: { id: 'seed-project-1' },
    update: {},
    create: {
      id: 'seed-project-1',
      name: 'TeamSync MVP',
      description: 'Build the first production release of the TeamSync platform.',
      ownerId: manager.id,
    },
  });

  const project2 = await prisma.project.upsert({
    where: { id: 'seed-project-2' },
    update: {},
    create: {
      id: 'seed-project-2',
      name: 'Marketing Website',
      description: 'Redesign and launch the new marketing site.',
      ownerId: admin.id,
    },
  });

  console.log('Projects:', [project.name, project2.name].join(', '));

  // ── Project members ───────────────────────────────────────────────────────
  const memberSeeds = [
    { projectId: project.id, userId: manager.id, role: 'MANAGER' },
    { projectId: project.id, userId: alice.id,   role: 'MEMBER' },
    { projectId: project.id, userId: bob.id,     role: 'MEMBER' },
    { projectId: project.id, userId: admin.id,   role: 'MANAGER' },
    { projectId: project2.id, userId: admin.id,  role: 'MANAGER' },
    { projectId: project2.id, userId: alice.id,  role: 'MEMBER' },
  ];

  for (const m of memberSeeds) {
    await prisma.projectMember.upsert({
      where: { projectId_userId: { projectId: m.projectId, userId: m.userId } },
      update: {},
      create: m,
    });
  }

  // ── Tasks ─────────────────────────────────────────────────────────────────
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  const taskSeeds = [
    {
      id: 'seed-task-1',
      projectId: project.id,
      title: 'Set up NestJS backend with Prisma',
      description: 'Scaffold the NestJS project, configure Prisma with PostgreSQL, and set up the initial schema.',
      status: 'DONE',
      priority: 'HIGH',
      assigneeId: bob.id,
      dueDate: new Date('2024-01-15'),
    },
    {
      id: 'seed-task-2',
      projectId: project.id,
      title: 'Implement JWT authentication',
      description: 'Build register, login, and refresh token endpoints with short-lived access tokens and long-lived refresh tokens.',
      status: 'DONE',
      priority: 'HIGH',
      assigneeId: alice.id,
      dueDate: new Date('2024-01-20'),
    },
    {
      id: 'seed-task-3',
      projectId: project.id,
      title: 'Build task filtering and pagination API',
      description: 'Implement GET /projects/:id/tasks with filters for status, priority, assignee; pagination with page/limit; sorting by dueDate or priority.',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      assigneeId: alice.id,
      dueDate: new Date(now + 2 * day),
    },
    {
      id: 'seed-task-4',
      projectId: project.id,
      title: 'Next.js web dashboard',
      description: 'Create the project sidebar, task board view, and task detail screen using the design tokens specified.',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      assigneeId: bob.id,
      dueDate: new Date(now + 4 * day),
    },
    {
      id: 'seed-task-5',
      projectId: project.id,
      title: 'React Native mobile companion app',
      description: 'Build the Expo mobile app with offline-first cache, pull-to-refresh, and optimistic comment updates.',
      status: 'TODO',
      priority: 'MEDIUM',
      assigneeId: alice.id,
      dueDate: new Date(now + 7 * day),
    },
    {
      id: 'seed-task-6',
      projectId: project.id,
      title: 'Write unit and integration tests',
      description: 'Cover RBAC guard behaviour and task filtering/pagination logic with Jest.',
      status: 'TODO',
      priority: 'LOW',
      assigneeId: bob.id,
      dueDate: new Date(now + 10 * day),
    },
    {
      id: 'seed-task-7',
      projectId: project2.id,
      title: 'Homepage redesign',
      description: 'Redesign the homepage with the new brand guidelines.',
      status: 'TODO',
      priority: 'MEDIUM',
      assigneeId: alice.id,
      dueDate: new Date(now + 14 * day),
    },
    {
      id: 'seed-task-8',
      projectId: project2.id,
      title: 'Set up CI/CD pipeline',
      description: 'Configure GitHub Actions to run tests and deploy on merge to main.',
      status: 'TODO',
      priority: 'HIGH',
      assigneeId: admin.id,
      dueDate: new Date(now + 3 * day),
    },
    {
      id: 'seed-task-9',
      projectId: project.id,
      title: 'API documentation review',
      description: 'Review Swagger docs and verify all endpoints are documented with correct response schemas.',
      status: 'IN_PROGRESS',
      priority: 'LOW',
      assigneeId: admin.id,
      dueDate: new Date(now + 1 * day),
    },
  ];

  for (const t of taskSeeds) {
    await prisma.task.upsert({
      where: { id: t.id },
      update: {},
      create: t,
    });
  }

  console.log(`${taskSeeds.length} tasks created`);

  // ── Comments ──────────────────────────────────────────────────────────────
  const commentSeeds = [
    { id: 'seed-comment-1', taskId: 'seed-task-1', authorId: manager.id, body: 'Great work! Migration looks clean and all FK constraints are in place.' },
    { id: 'seed-comment-2', taskId: 'seed-task-1', authorId: bob.id,     body: 'Thanks! Added indexes on the Task table for the most common query patterns.' },
    { id: 'seed-comment-3', taskId: 'seed-task-2', authorId: alice.id,   body: 'Refresh token logic complete. Access token is 15m, refresh is 7d.' },
    { id: 'seed-comment-4', taskId: 'seed-task-3', authorId: manager.id, body: 'Make sure pagination returns totalPages so the frontend can disable the next button.' },
    { id: 'seed-comment-5', taskId: 'seed-task-4', authorId: bob.id,     body: 'Starting with the dashboard layout. Will use React Query for data fetching.' },
  ];

  for (const c of commentSeeds) {
    await prisma.comment.upsert({
      where: { id: c.id },
      update: {},
      create: c,
    });
  }

  console.log(`${commentSeeds.length} comments created`);
  console.log('\nSeed complete! All users share password: Password1!');
  console.log('  admin@teamsync.dev    ADMIN    (2 tasks)');
  console.log('  manager@teamsync.dev  MANAGER  (0 tasks assigned)');
  console.log('  alice@teamsync.dev    MEMBER   (4 tasks)');
  console.log('  bob@teamsync.dev      MEMBER   (3 tasks)');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
