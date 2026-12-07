# Software Project Report: WorkNest — Project & Workflow Management SaaS

---

## 1. Abstract

WorkNest is a web-based Software-as-a-Service (SaaS) project and workflow management platform built using the MERN stack (MongoDB, Express.js, React.js, Node.js). Designed for small engineering teams, student capstone groups, and freelancers, WorkNest provides multi-workspace data isolation, role-based access control (`owner` and `member`), project lifecycle tracking, task prioritization and search, a three-column Kanban board, automated deadline and assignment notifications, an audit trail via activity logs, and real-time productivity analytics powered by MongoDB aggregations.

---

## 2. Introduction

Modern software and academic projects require structured coordination across planning, task allocation, progress tracking, and deadline adherence. WorkNest centralizes these workflows inside a responsive web application backed by a modular Node.js/Express REST API and MongoDB database. Every metric displayed on the dashboard is computed dynamically from persisted records rather than static placeholders.

---

## 3. Problem Statement

Small teams and student groups frequently manage tasks across fragmented chat applications, shared documents, and ad-hoc spreadsheets. This creates four core problems:
1. Lack of centralized visibility into task status, priority, and ownership.
2. Inability to separate data cleanly across distinct teams or projects.
3. Delayed awareness of approaching or missed task deadlines.
4. Absence of automated project progress calculation and activity audit logs.

---

## 4. Objectives

1. Design a scalable, normalized MongoDB schema with proper indexing and referential integrity.
2. Implement secure JWT authentication with `bcryptjs` password hashing and non-leaky API serialization.
3. Enforce workspace-level multi-tenancy and role-based authorization on every protected API endpoint.
4. Build a responsive React SaaS dashboard featuring 11 dedicated pages, interactive Kanban workflows, and Recharts analytics.
5. Provide automated backend verification tests and API documentation for reproducible evaluation.

---

## 5. Existing System

Conventional lightweight tools either:
- Offer simple personal to-do lists without multi-user workspace isolation or role permissions, or
- Require complex enterprise configuration and paid tiers for basic Kanban boards, analytics, and team notifications.

Limitations of existing informal workflows include manual progress tracking, zero automated overdue alerts, and lack of centralized activity history.

---

## 6. Proposed System

WorkNest addresses these gaps through:
- **Workspace Isolation**: Every project, task, notification, and activity log references a `Workspace` ID validated by middleware (`requireWorkspaceMember`).
- **Role-Based Access Control (RBAC)**: Distinguishes workspace `owner` (manages workspace settings, team memberships, and project deletion) from `member` (collaborates on projects and tasks).
- **Unified Workflow Views**: Synchronizes table-based task filtering (`TasksPage`), project detail views (`ProjectDetailsPage`), and a 3-column Kanban board (`KanbanPage`) against the same MongoDB `Task` collection.
- **Automated Intelligence**: Dynamically computes project completion percentages and generates notifications for task assignments, approaching deadlines (within 48 hours), and overdue items.

---

## 7. Literature / Technology Review

- **MongoDB & Mongoose ODM**: Document-oriented storage fits hierarchical workspace/project/task data while supporting schema validation, unique compound indexes, and aggregation pipelines for project progress.
- **Node.js & Express.js (ES Modules)**: Lightweight, non-blocking HTTP runtime enabling clean separation into routes, controllers, services, and middleware using standard ES `import/export` syntax.
- **React 18 & Tailwind CSS**: Component-driven UI architecture paired with utility-first styling for rapid, consistent SaaS layout development.
- **Recharts**: Composable React charting library built on SVG for rendering pie and bar charts from live API JSON responses.
- **JWT & bcryptjs**: Industry-standard stateless bearer authentication and salted password hashing.

---

## 8. System Requirements

### Hardware Requirements (Development & Execution)
- Processor: Dual-core x64 CPU or better
- Memory: 4 GB RAM minimum (8 GB recommended)
- Storage: 1 GB free disk space

### Software Requirements
- Operating System: Windows 10/11, macOS, or Linux
- Runtime: Node.js v20+ and npm v10+
- Database: MongoDB 6.0+ (Local or MongoDB Atlas)
- Browser: Modern Chromium, Firefox, or Edge browser
- Tools: Visual Studio Code, Git, Postman

---

## 9. System Architecture

WorkNest follows a three-tier client-server architecture:

1. **Presentation Tier (`client/`)**: React SPA served by Vite, managing authentication state (`AuthContext`), active workspace context (`WorkspaceContext`), and toast feedback (`ToastContext`), communicating via an Axios client with JWT request interceptors.
2. **Application Tier (`server/`)**: Express.js REST API structured into:
   - `routes/` — HTTP endpoint definitions and middleware composition
   - `middleware/` — JWT verification (`protect`), workspace isolation (`requireWorkspaceMember`), RBAC (`requireWorkspaceOwner`), centralized error handling (`errorHandler`)
   - `controllers/` — Request/response orchestration
   - `services/` — Business logic, validation, progress aggregation, notification syncing, and activity logging
3. **Data Tier (MongoDB)**: 7 Mongoose collections with compound indexes and schema-level validation.

---

## 10. Database Design

| Collection / Model | Key Fields | Indexes & Constraints |
| --- | --- | --- |
| `User` | `name`, `email`, `password` (`select: false`), `jobTitle`, `bio`, `avatarColor` | `email` unique |
| `Workspace` | `name`, `slug`, `description`, `owner` (ref `User`) | `slug` unique; `{ name, owner }` |
| `WorkspaceMembership` | `workspace` (ref), `user` (ref), `role` (`owner` \| `member`), `joinedAt` | Unique compound `{ workspace, user }` |
| `Project` | `workspace` (ref), `name`, `description`, `status` (`active` \| `completed`), `deadline`, `createdBy`, `members[]` | `{ workspace, status }`, `{ workspace, createdAt }` |
| `Task` | `workspace` (ref), `project` (ref), `title`, `description`, `status` (`todo` \| `in_progress` \| `done`), `priority` (`low` \| `medium` \| `high`), `deadline`, `assignee`, `createdBy`, `completedAt` | `{ workspace, status, priority }`, `{ workspace, project, status }`, `{ workspace, deadline }` |
| `Notification` | `workspace` (ref), `recipient` (ref), `type`, `title`, `message`, `relatedTask`, `relatedProject`, `isRead` | `{ workspace, recipient, createdAt }`, `{ recipient, isRead }` |
| `ActivityLog` | `workspace` (ref), `actor` (ref), `action`, `entityType`, `entityId`, `summary`, `metadata` | `{ workspace, createdAt }` |

---

## 11. UML Use Case Diagram

```text
                        +---------------------------------------+
                        |           WorkNest Platform           |
                        |                                       |
   +-----------+        |  (Register / Login / Manage Profile)  |
   |   Guest   |------->|                                       |
   +-----------+        |  (Create / Switch Workspaces)         |
                        |  (Create / Edit / View Projects)      |
   +-----------+        |  (CRUD Tasks & Filter / Search)       |
   | Workspace |------->|  (Move Tasks on Kanban Board)         |
   |  Member   |        |  (View Analytics & Notifications)     |
   +-----------+        |                                       |
         ^              |  (Edit Workspace Settings)            |
         |              |  (Invite / Remove Members & Roles)    |
   +-----------+        |  (Delete Projects)                    |
   | Workspace |------->|                                       |
   |   Owner   |        +---------------------------------------+
   +-----------+
```

---

## 12. Data Flow Diagram (DFD Level 0 & Level 1)

### Level 0 (Context Diagram)
```text
[User] --(Auth / Workspace / Project / Task Requests)--> [WorkNest System] --(Dashboards, Kanban, Alerts, Analytics)--> [User]
```

### Level 1 (Core Process Flow)
```text
1. [User] -> (1.0 Authenticate) -> [User DB] -> JWT Token
2. [User + JWT] -> (2.0 Authorize Workspace) -> [WorkspaceMembership DB]
3. [Authorized Request] -> (3.0 Manage Projects/Tasks) -> [Project DB / Task DB]
4. (3.0 Manage Projects/Tasks) -> (4.0 Log Activity & Sync Notifications) -> [ActivityLog DB / Notification DB]
5. [User] -> (5.0 Compute Analytics) <- [Project DB + Task DB] -> Recharts JSON
```

---

## 13. Implementation

- **Backend (`server/src/`)**: Built with ES Modules (`"type": "module"`). Passwords are hashed via `bcryptjs` pre-save hooks on `User`. Errors throw custom `ApiError` instances caught by `asyncHandler` and formatted consistently by `errorHandler`.
- **Frontend (`client/src/`)**: Built with React 18, React Router v6 (`ProtectedRoute`, `DashboardLayout`), Tailwind CSS utility classes, and Recharts (`PieChart`, `BarChart`). All 11 pages are implemented (`LandingPage`, `RegisterPage`, `LoginPage`, `DashboardPage`, `WorkspacePage`, `ProjectsPage`, `ProjectDetailsPage`, `TasksPage`, `KanbanPage`, `AnalyticsPage`, `ProfilePage`).

---

## 14. Testing

Automated backend tests are implemented using **Vitest**, **Supertest**, and **mongodb-memory-server** across:
- `server/tests/auth.test.js`: Registration, duplicate email rejection, password hashing verification, login, invalid password rejection, protected route enforcement, profile updates.
- `server/tests/workspaceAndCrud.test.js`: Cross-workspace isolation (`403`), member vs. owner RBAC (`403`), full Project and Task CRUD, Kanban status transitions, analytics summary accuracy, notification generation, activity log recording, and malformed ID / missing field error handling (`400`, `404`).

Manual API testing is supported via `docs/WorkNest_Postman_Collection.json`.

---

## 15. Results and Screenshots

> **Pending Execution**: Screenshots of the live UI, Postman response captures, and end-user evaluation feedback are intentionally marked as **pending** until the project is run interactively and captured in the target presentation environment.

- `[Pending: Figure 15.1 — Landing Page & Registration Flow]`
- `[Pending: Figure 15.2 — Main Dashboard with Live Recharts Analytics]`
- `[Pending: Figure 15.3 — Kanban Board Task Movement]`
- `[Pending: Figure 15.4 — Workspace Member & Role Management]`
- `[Pending: Figure 15.5 — Postman API Test Execution Results]`

---

## 16. Limitations

- Notifications are synchronized on dashboard/notification API requests rather than pushed instantaneously over WebSockets.
- File attachments and threaded task comments are not included in the initial release.
- Email invitations assume the invited user has already registered on the platform (no external SMTP email dispatch configured).

---

## 17. Future Scope

- Real-time collaboration via Socket.IO for live Kanban updates across connected clients.
- Cloud object storage integration for task attachments and user avatars.
- External email/Slack reminders for upcoming deadlines.
- Role expansion (e.g., Viewer/Guest read-only role) and sprint velocity reporting.

---

## 18. Conclusion

WorkNest demonstrates end-to-end full-stack MERN software engineering: modular backend design with ES Modules, normalized MongoDB data modeling with indexing, strict JWT and workspace RBAC security, and a clean SaaS frontend powered by real database metrics.

---

## 19. References

1. MongoDB Documentation — Data Modeling & Aggregation Pipelines: https://www.mongodb.com/docs/
2. Mongoose ODM Documentation: https://mongoosejs.com/docs/
3. Express.js Guide & Middleware Architecture: https://expressjs.com/
4. React Documentation: https://react.dev/
5. Tailwind CSS Documentation: https://tailwindcss.com/docs
6. Recharts Documentation: https://recharts.org/
7. JSON Web Tokens (RFC 7519): https://datatracker.ietf.org/doc/html/rfc7519
