# Database Design — TeamSync (Part D)

## Entity Relationship Diagram

```
┌─────────────┐         ┌──────────────────┐         ┌─────────────┐
│    users    │         │ project_members  │         │  projects   │
│─────────────│         │──────────────────│         │─────────────│
│ id (PK)     │◄───────►│ id (PK)          │◄───────►│ id (PK)     │
│ name        │  1   N  │ projectId (FK)   │  N   1  │ name        │
│ email       │         │ userId (FK)      │         │ description │
│ password    │         │ role (ENUM)      │         │ ownerId(FK) │
│ role (ENUM) │         └──────────────────┘         │ createdAt   │
│ createdAt   │                                       └─────────────┘
└─────────────┘                                              │
       │                                                     │ 1
       │ 1                                                   │
       │                                                     ▼ N
       │                                             ┌─────────────┐
       │ N                                           │    tasks    │
       ▼                                             │─────────────│
┌─────────────┐                                     │ id (PK)     │
│  comments   │                                     │ projectId(FK│
│─────────────│                                     │ title       │
│ id (PK)     │  N                               1  │ description │
│ taskId (FK) │◄───────────────────────────────────►│ status(ENUM)│
│ authorId(FK)│                                     │ priority    │
│ body        │                                     │ assigneeId  │
│ createdAt   │                                     │ dueDate     │
└─────────────┘                                     │ createdAt   │
                                                    │ updatedAt   │
                                                    └─────────────┘
```

### Enum types

| Enum | Values |
|------|--------|
| `UserRole` | `ADMIN`, `MANAGER`, `MEMBER` |
| `TaskStatus` | `TODO`, `IN_PROGRESS`, `DONE` |
| `TaskPriority` | `LOW`, `MEDIUM`, `HIGH` |
| `ProjectRole` | `MANAGER`, `MEMBER` |

---

## Indexing Strategy

### Primary Keys

Every table uses a UUIDv4 primary key generated at the application layer. UUIDs avoid sequential ID leakage, are safe to expose in URLs, and simplify horizontal scaling (no auto-increment collision between shards).

### Unique Constraints

- `users.email` — enforces one account per email address; the uniqueness check happens at DB level, not just application code.
- `project_members(projectId, userId)` — prevents duplicate membership rows via a composite unique constraint.

### Composite Index on `tasks(projectId, status, assigneeId)`

The task list is always scoped to a project and typically filtered by status and/or assignee. A composite index on these three columns in this order allows PostgreSQL to satisfy the most common query patterns with a single index scan:

1. `WHERE projectId = ?` — task list for a project
2. `WHERE projectId = ? AND status = ?` — filtered by status tab
3. `WHERE projectId = ? AND status = ? AND assigneeId = ?` — filtered by status + assignee

Because PostgreSQL can use a composite index for any left-prefix of the columns, all three variants above benefit from a single index rather than three separate single-column indexes. The index is also a covering index for the `findByProject` query when only status/assigneeId conditions are applied.

### Index on `tasks(dueDate)`

Due date is exposed as a sort option. Without this index, sorting 10,000 tasks by `dueDate` would require a full table scan and an in-memory sort. The B-tree index lets PostgreSQL return rows in due-date order directly. The index intentionally allows NULLs — rows with no due date land at the end in ascending order (PostgreSQL NULL-last default), which is the expected UX behaviour.

### Why no full-text index on `tasks.title`?

The current search scope is a single project list with at most hundreds of tasks. Adding a GIN full-text index would be premature at this scale. If cross-project global search were added, a `pg_trgm` or `tsvector` index on `title || ' ' || description` would be the right upgrade.
