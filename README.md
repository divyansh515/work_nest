# WorkNest — Project & Workflow Management SaaS

WorkNest is a full-stack **MERN (MongoDB, Express.js, React.js, Node.js)** Software-as-a-Service (SaaS) application built for organizing workspaces, managing projects, assigning tasks, visualizing Kanban workflows, monitoring deadlines, and analyzing team productivity.

---

## Table of Contents

1. [Project Introduction](#1-project-introduction)
2. [Problem Statement](#2-problem-statement)
3. [Objectives](#3-objectives)
4. [Technology Stack](#4-technology-stack)
5. [Key Features](#5-key-features)
6. [System Architecture](#6-system-architecture)
7. [Folder Structure](#7-folder-structure)
8. [Installation & Local Setup](#8-installation--local-setup)
9. [Running, Seeding & Testing](#9-running-seeding--testing)
10. [API Documentation](#10-api-documentation)
11. [Deployment Guide](#11-deployment-guide)
12. [Screenshots (Placeholders)](#12-screenshots-placeholders)
13. [Future Scope](#13-future-scope)

---

## 1. Project Introduction

Small engineering teams, student project groups, and freelancers frequently rely on scattered spreadsheets, chat threads, and disconnected checklists to track deliverables. WorkNest consolidates project planning, task execution, deadline alerts, and progress analytics inside isolated multi-user workspaces.

## 2. Problem Statement

Teams collaborating without a centralized workflow system face:
- Poor visibility into task ownership, priority, and approaching deadlines.
- Lack of workspace isolation when managing multiple teams or client engagements.
- Manual status reporting instead of automated real-time completion metrics.
- Missing audit trails for who created, assigned, or completed tasks.

## 3. Objectives

- Build a secure, JWT-authenticated MERN SaaS platform using JavaScript ES Modules (`import/export`).
- Enforce strict workspace-level data isolation and role-based access control (`owner` vs. `member`).
- Provide real-time project progress tracking, a 3-column Kanban board, and Recharts analytics computed directly from MongoDB.
- Deliver automated deadline/assignment notifications and persistent activity logs.

## 4. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, JavaScript (ES6+), React Router DOM v6, Axios, Tailwind CSS, Recharts, Lucide React |
| **Backend** | Node.js, Express.js (ES Modules), JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, Morgan |
| **Database** | MongoDB, Mongoose ODM |
| **Testing** | Vitest, Supertest, `mongodb-memory-server`, Postman |

## 5. Key Features

- **Authentication & Profile**: Registration (auto-creates a default workspace), login, password hashing, JWT route protection, profile and password updates.
- **Workspace Management**: Create/switch workspaces, edit settings (owners only), invite team members by email, update roles, remove members.
- **Project Management**: Full CRUD, deadlines, active/completed status, member assignment, live task-derived progress percentages.
- **Task Management & Kanban Board**: Create/update/delete tasks, priority (`low`, `medium`, `high`), filtering & search, drag-and-drop or selector-based transitions across **To Do**, **In Progress**, and **Done**.
- **Dashboard & Analytics**: Live counts for total projects, total/completed/pending/overdue tasks, completion rate, Recharts status & priority visualizations, project progress bars.
- **Notifications & Activity Logs**: Automatic alerts on task assignment, approaching deadlines (within 48 hours), and overdue tasks, plus workspace audit logs.

## 6. System Architecture

```text
+-------------------+       HTTPS / REST JSON       +------------------------+
|   React Client    | <---------------------------> |  Express.js REST API   |
|  (Vite + Tailwind |    Authorization: Bearer JWT  | (Routes -> Controllers |
|  + Recharts)      |                               |  -> Services -> Models)|
+-------------------+                               +-----------+------------+
                                                                |
                                                                v
                                                    +------------------------+
                                                    |   MongoDB + Mongoose   |
                                                    | (7 Indexed Collections)|
                                                    +------------------------+
```

## 7. Folder Structure

```text
WorkNest/
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       └── services/
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── vitest.config.js
│   ├── tests/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── scripts/
│       ├── services/
│       ├── utils/
│       ├── app.js
│       └── server.js
├── docs/
│   ├── PROJECT_REPORT.md
│   └── WorkNest_Postman_Collection.json
├── .gitignore
└── README.md
```

## 8. Installation & Local Setup

### Prerequisites
- Node.js `v20+` and npm `v10+`
- MongoDB Community Server (local `mongodb://127.0.0.1:27017/worknest`) or MongoDB Atlas URI

### Backend Setup

```bash
cd WorkNest/server
npm install
cp .env.example .env
```

Edit `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/worknest
JWT_SECRET=your_super_secret_random_string_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### Frontend Setup

```bash
cd WorkNest/client
npm install
cp .env.example .env
```

Edit `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

## 9. Running, Seeding & Testing

### Seed Sample Data

Ensure MongoDB is running, then run:
```bash
cd WorkNest/server
npm run seed
```

**Seeded Demo Credentials** (password for all accounts: `Password@123`):
- Workspace Owner: `aarav@worknest.dev`
- Workspace Member: `priya@worknest.dev`
- Workspace Member: `rohan@worknest.dev`

### Start Development Servers

Terminal 1 (Backend):
```bash
cd WorkNest/server
npm run dev
```

Terminal 2 (Frontend):
```bash
cd WorkNest/client
npm run dev
```

Open `http://localhost:5173` in your browser.

### Run Backend Tests

```bash
cd WorkNest/server
npm test
```

### Postman API Testing

Import `docs/WorkNest_Postman_Collection.json` into Postman, run `Auth -> Login` (or `Register`) first—the test script automatically captures `token` and `workspaceId`—then execute Workspace, Project, Task, Kanban, Notification, and Analytics requests.

## 10. API Documentation

Base URL: `/api` (all protected routes require `Authorization: Bearer <token>`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API health status |
| `POST` | `/api/auth/register` | Public | Register user & create default workspace |
| `POST` | `/api/auth/login` | Public | Authenticate user & issue JWT |
| `GET` | `/api/auth/me` | Auth | Get current user profile |
| `PUT` | `/api/auth/profile` | Auth | Update profile details |
| `PUT` | `/api/auth/password` | Auth | Change password |
| `GET` | `/api/workspaces` | Auth | List workspaces for current user |
| `POST` | `/api/workspaces` | Auth | Create a new workspace |
| `GET` | `/api/workspaces/:workspaceId` | Member | Get workspace details & members |
| `PUT` | `/api/workspaces/:workspaceId` | Owner | Update workspace name/description |
| `POST` | `/api/workspaces/:workspaceId/members` | Owner | Add member by email |
| `PATCH` | `/api/workspaces/:workspaceId/members/:userId` | Owner | Change member role |
| `DELETE` | `/api/workspaces/:workspaceId/members/:userId` | Owner | Remove member from workspace |
| `GET` | `/api/workspaces/:workspaceId/projects` | Member | List projects with progress stats |
| `POST` | `/api/workspaces/:workspaceId/projects` | Member | Create project |
| `GET` | `/api/workspaces/:workspaceId/projects/:projectId` | Member | Get project details |
| `PUT` | `/api/workspaces/:workspaceId/projects/:projectId` | Member | Update project |
| `DELETE` | `/api/workspaces/:workspaceId/projects/:projectId` | Owner | Delete project & its tasks |
| `GET` | `/api/workspaces/:workspaceId/tasks` | Member | Filter/search tasks |
| `POST` | `/api/workspaces/:workspaceId/tasks` | Member | Create task |
| `GET` | `/api/workspaces/:workspaceId/tasks/:taskId` | Member | Get task details |
| `PUT` | `/api/workspaces/:workspaceId/tasks/:taskId` | Member | Update task |
| `PATCH` | `/api/workspaces/:workspaceId/tasks/:taskId/status` | Member | Update Kanban status |
| `DELETE` | `/api/workspaces/:workspaceId/tasks/:taskId` | Member | Delete task |
| `GET` | `/api/workspaces/:workspaceId/analytics` | Member | Live dashboard & chart analytics |
| `GET` | `/api/workspaces/:workspaceId/notifications` | Member | Fetch & sync user notifications |
| `PATCH` | `/api/workspaces/:workspaceId/notifications/:notificationId/read` | Member | Mark notification as read |
| `PATCH` | `/api/workspaces/:workspaceId/notifications/read-all` | Member | Mark all notifications as read |
| `GET` | `/api/workspaces/:workspaceId/activities` | Member | Workspace activity log |

## 11. Deployment Guide

1. **MongoDB Atlas**:
   - Create an M0/Shared cluster on MongoDB Atlas.
   - Add a database user and configure Network Access (`0.0.0.0/0` or hosting provider IPs).
   - Copy the `mongodb+srv://...` connection string.
2. **Backend (Render / Railway / Fly.io)**:
   - Root directory: `WorkNest/server`
   - Build command: `npm install`
   - Start command: `npm start`
   - Set environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `CLIENT_URL=https://your-frontend-domain.vercel.app`.
3. **Frontend (Vercel / Netlify)**:
   - Root directory: `WorkNest/client`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Set environment variable: `VITE_API_URL=https://your-backend-domain.onrender.com/api`.
   - Configure SPA rewrite rules so unknown routes serve `index.html`.

## 12. Screenshots (Placeholders)

*Status: Pending capture after running the application locally or in staging.*

- `[Screenshot Placeholder 1: Landing Page]`
- `[Screenshot Placeholder 2: Dashboard Overview & Charts]`
- `[Screenshot Placeholder 3: Projects & Project Details View]`
- `[Screenshot Placeholder 4: 3-Column Kanban Board]`
- `[Screenshot Placeholder 5: Workspace & Team Role Management]`
- `[Screenshot Placeholder 6: Analytics & Notifications]`

## 13. Future Scope

- Real-time collaborative updates over WebSockets (Socket.IO).
- Task comments, file attachments (S3/Cloudinary), and subtask checklists.
- Email and Slack/Discord webhook notifications for upcoming deadlines.
- Sprint velocity burndown charts and CSV/PDF report exports.
