# TaskFlow 🚀

> A production-ready full-stack SaaS application for team project and task management. Built as a portfolio project demonstrating real-world architecture patterns, security practices, and scalable design.

[![Node.js](https://img.shields.io/badge/Node.js-18+-green?logo=node.js)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18-blue?logo=react)](https://reactjs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-7-green?logo=mongodb)](https://mongodb.com)
[![License](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Folder Structure](#-folder-structure)
- [Database Schema](#-database-schema)
- [API Routes](#-api-routes)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Deployment](#-deployment)
- [Role-Based Access](#-role-based-access)

---

## ✨ Features

### Core
- 🔐 **JWT Authentication** with refresh token rotation
- 👥 **Role-Based Access Control** (super_admin, admin, manager, member, viewer)
- 🏢 **Multi-tenant** organization model
- 📋 **Project Management** — create, manage, archive projects with members
- ✅ **Task Management** — full CRUD, subtasks, checklists, comments, attachments
- 📊 **Kanban Board** — drag-and-drop task organization by status
- 📈 **Dashboard Analytics** — real-time stats, charts, activity feed
- 👥 **Team Management** — member invites via email, role assignment
- 🔔 **Notifications** — in-app and email notification system

### Technical
- 🛡️ Helmet security headers
- 🚦 Rate limiting (global + auth routes)
- 🧼 MongoDB injection sanitization
- 📝 Winston structured logging
- 📧 Nodemailer email service with templates
- 🗜️ Response compression
- 🔄 Token refresh queue (handles concurrent 401s)
- ♻️ Soft deletes (archive, not destroy)
- 📦 React Query for server state caching
- 🎯 Zod schema validation on forms
- 🎨 Tailwind CSS with custom design system

---

## 🛠 Tech Stack

| Layer      | Technology                              |
|------------|-----------------------------------------|
| Frontend   | React 18, Vite, TypeScript, TailwindCSS |
| State      | TanStack Query v5, React Hook Form      |
| Routing    | React Router v6                         |
| Charts     | Recharts                                |
| Backend    | Node.js 18+, Express 4                  |
| Database   | MongoDB 7, Mongoose 8                   |
| Auth       | JWT (access + refresh tokens)           |
| Email      | Nodemailer (SMTP)                       |
| Logging    | Winston                                 |
| Validation | express-validator, Zod (client)         |
| Security   | Helmet, express-rate-limit, mongo-sanitize |

---

## 🏗 Architecture

```
┌────────────────────────────────────────────────┐
│                   Client (React)               │
│  Vite + TailwindCSS + React Query + Zod        │
└──────────────────┬─────────────────────────────┘
                   │ REST API (JSON)
                   │ /api/v1/*
┌──────────────────▼─────────────────────────────┐
│              Express API Server                │
│  Auth Middleware → Controllers → Services      │
│  Rate Limiting, Helmet, CORS, Compression      │
└──────────────────┬─────────────────────────────┘
                   │ Mongoose ODM
┌──────────────────▼─────────────────────────────┐
│                 MongoDB                        │
│  Users, Organizations, Projects, Tasks         │
└────────────────────────────────────────────────┘
```

---

## 📁 Folder Structure

```
taskflow/
├── package.json                  # Root monorepo scripts
│
├── server/                       # Node.js + Express API
│   ├── index.js                  # Entry point, middleware setup
│   ├── .env.example              # Environment variable template
│   ├── config/
│   │   ├── db.js                 # MongoDB connection
│   │   └── logger.js             # Winston logger
│   ├── controllers/
│   │   ├── authController.js     # Register, login, refresh, password reset
│   │   ├── projectController.js  # Project CRUD + members
│   │   ├── taskController.js     # Task CRUD + comments + checklist
│   │   └── dashboardController.js # Analytics aggregations
│   ├── middleware/
│   │   ├── auth.js               # JWT protect, authorize, project access
│   │   ├── asyncHandler.js       # Async error wrapper
│   │   └── errorHandler.js       # Global error handler
│   ├── models/
│   │   ├── User.js               # User schema + JWT methods
│   │   ├── Organization.js       # Tenant model
│   │   ├── Project.js            # Project schema + progress virtual
│   │   └── Task.js               # Task schema + comments, checklist, activity
│   ├── routes/
│   │   ├── auth.js               # /api/v1/auth/*
│   │   ├── users.js              # /api/v1/users/*
│   │   ├── projects.js           # /api/v1/projects/*
│   │   ├── tasks.js              # /api/v1/tasks/*
│   │   ├── teams.js              # /api/v1/teams/*
│   │   ├── dashboard.js          # /api/v1/dashboard
│   │   └── invites.js            # /api/v1/invites
│   ├── utils/
│   │   ├── AppError.js           # Custom error class
│   │   └── sendEmail.js          # Nodemailer wrapper + templates
│   └── logs/                     # Winston log files (gitignored)
│
└── client/                       # React + Vite frontend
    ├── index.html
    ├── vite.config.ts
    ├── tailwind.config.js
    └── src/
        ├── main.tsx              # App entry, providers
        ├── App.tsx               # Router config
        ├── api/
        │   ├── client.ts         # Axios instance + interceptors + token refresh
        │   └── services.ts       # API service functions per resource
        ├── context/
        │   └── AuthContext.tsx   # Auth state, login/logout/register
        ├── components/
        │   ├── common/
        │   │   ├── LoadingScreen.tsx
        │   │   └── LoadingSpinner.tsx
        │   └── layout/
        │       ├── AppLayout.tsx
        │       ├── AuthLayout.tsx
        │       ├── Sidebar.tsx
        │       └── Topbar.tsx
        ├── pages/
        │   ├── auth/
        │   │   ├── LoginPage.tsx
        │   │   ├── RegisterPage.tsx
        │   │   └── ForgotPasswordPage.tsx
        │   ├── DashboardPage.tsx
        │   ├── ProjectsPage.tsx
        │   ├── ProjectDetailPage.tsx  # Kanban board
        │   ├── TaskDetailPage.tsx
        │   ├── TeamPage.tsx
        │   ├── SettingsPage.tsx
        │   └── NotFoundPage.tsx
        ├── routes/
        │   └── ProtectedRoute.tsx
        └── styles/
            └── globals.css
```

---

## 🗄 Database Schema

### Users
| Field | Type | Notes |
|-------|------|-------|
| name | String | required, max 50 |
| email | String | unique, required |
| password | String | bcrypt hashed, min 8 |
| role | Enum | super_admin, admin, manager, member, viewer |
| organizationId | ObjectId → Organization | |
| isActive | Boolean | soft disable |
| isEmailVerified | Boolean | |
| lastLogin | Date | |
| preferences | Object | theme, notifications, timezone |
| refreshTokens | Array | auto-expires 30d |
| passwordResetToken | String | SHA256 hashed |

### Organizations
| Field | Type | Notes |
|-------|------|-------|
| name | String | required |
| slug | String | unique, auto-generated |
| ownerId | ObjectId → User | |
| plan | Enum | free, starter, pro, enterprise |
| planLimits | Object | maxMembers, maxProjects, maxStorage |
| settings | Object | allowInvites, visibility defaults |
| trialEndsAt | Date | 14-day trial |

### Projects
| Field | Type | Notes |
|-------|------|-------|
| name | String | required |
| organizationId | ObjectId | |
| ownerId | ObjectId → User | |
| status | Enum | planning, active, on_hold, completed, archived |
| priority | Enum | low, medium, high, critical |
| members | Array | { userId, role, joinedAt } |
| color | String | hex, for UI theming |
| stats | Object | totalTasks, completedTasks, totalHours |
| **Virtual** progress | Number | completedTasks/totalTasks % |

### Tasks
| Field | Type | Notes |
|-------|------|-------|
| title | String | required, full-text indexed |
| projectId | ObjectId → Project | |
| assignees | [ObjectId] → User | |
| status | Enum | backlog, todo, in_progress, in_review, done, cancelled |
| priority | Enum | none, low, medium, high, urgent |
| type | Enum | task, bug, feature, improvement, epic |
| position | Number | for Kanban ordering |
| checklist | [ChecklistItem] | text, isCompleted, completedBy |
| comments | [Comment] | author, content, mentions |
| attachments | [Attachment] | filename, url, mimeType, size |
| activity | [ActivityEntry] | audit trail of all changes |
| parentTaskId | ObjectId → Task | for subtasks |

---

## 🔌 API Routes

### Auth — `/api/v1/auth`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/register` | Register + create organization | Public |
| POST | `/login` | Login, receive tokens | Public |
| POST | `/logout` | Revoke refresh token | Protected |
| POST | `/refresh` | Rotate refresh token | Public |
| POST | `/forgot-password` | Send reset email | Public |
| PUT | `/reset-password/:token` | Reset password | Public |
| GET | `/me` | Get current user | Protected |

### Projects — `/api/v1/projects`
| Method | Endpoint | Description | Min Role |
|--------|----------|-------------|----------|
| GET | `/` | List org projects | member |
| POST | `/` | Create project | member |
| GET | `/:id` | Get project details | member |
| PUT | `/:id` | Update project | manager |
| DELETE | `/:id` | Archive project | admin |
| POST | `/:id/members` | Add project member | manager |
| DELETE | `/:id/members/:userId` | Remove member | manager |

### Tasks — `/api/v1/tasks`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/` | List tasks (filterable) | Protected |
| POST | `/` | Create task | Protected |
| GET | `/:id` | Get task details | Protected |
| PUT | `/:id` | Update task | Protected |
| DELETE | `/:id` | Archive task | Protected |
| POST | `/:id/comments` | Add comment | Protected |
| PATCH | `/:id/checklist/:itemId` | Toggle checklist | Protected |

### Users — `/api/v1/users`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | List org members |
| PUT | `/profile` | Update own profile |
| PUT | `/change-password` | Change password |
| PATCH | `/:id/role` | Change user role (admin+) |

### Other
- `GET /api/v1/dashboard` — Analytics stats, charts data
- `GET /api/v1/teams/overview` — Team + project overview
- `POST /api/v1/invites` — Invite member by email (admin+)

### Query Parameters (Tasks)
```
GET /api/v1/tasks?projectId=&status=todo,in_progress&priority=high&assignee=userId&dueDate=overdue|today|week&search=text&page=1&limit=50
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- MongoDB 6+ (local or Atlas)
- npm or yarn

### Installation

```bash
# Clone the repo
git clone https://github.com/yourusername/taskflow.git
cd taskflow

# Install all dependencies (root + server + client)
npm run install:all

# Setup environment variables
cp server/.env.example server/.env
# Edit server/.env with your values

# Run development (both server + client)
npm run dev
```

The app will be available at:
- **Frontend**: http://localhost:5173
- **API**: http://localhost:5000
- **Health check**: http://localhost:5000/health

---

## 🔧 Environment Variables

See `server/.env.example` for all required variables. Key ones:

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://localhost:27017/taskflow
JWT_SECRET=your_secret_key_here
JWT_EXPIRE=7d
JWT_REFRESH_SECRET=your_refresh_secret
JWT_REFRESH_EXPIRE=30d
CLIENT_URL=http://localhost:5173
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=your_user
SMTP_PASS=your_pass
```

---

## 🚢 Deployment

### Backend (Railway / Render / Fly.io)
```bash
# Build command: (none needed)
# Start command:
node index.js

# Environment: Set all variables from .env.example
# MongoDB: Use MongoDB Atlas connection string
```

### Frontend (Vercel / Netlify)
```bash
# Build command:
cd client && npm run build

# Output directory:
client/dist

# Environment variables:
VITE_API_URL=https://your-api-domain.com
```

Update `vite.config.ts` proxy target to your production API URL for the build.

---

## 🔑 Role-Based Access

| Permission | viewer | member | manager | admin | super_admin |
|-----------|--------|--------|---------|-------|-------------|
| View projects | ✅ | ✅ | ✅ | ✅ | ✅ |
| Create tasks | ❌ | ✅ | ✅ | ✅ | ✅ |
| Update tasks | ❌ | ✅ | ✅ | ✅ | ✅ |
| Add project members | ❌ | ❌ | ✅ | ✅ | ✅ |
| Create projects | ❌ | ✅ | ✅ | ✅ | ✅ |
| Delete projects | ❌ | ❌ | ❌ | ✅ | ✅ |
| Change user roles | ❌ | ❌ | ❌ | ✅ | ✅ |
| Invite members | ❌ | ❌ | ❌ | ✅ | ✅ |

---

## 📄 License

MIT © 2025 Your Name

---

*Built with ❤️ as a portfolio project demonstrating production-grade full-stack development.*
