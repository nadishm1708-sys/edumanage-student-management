# EduManage – Student Management System

EduManage is a full-stack, responsive education management platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **PostgreSQL**, **Prisma ORM**, and **Recharts**.

It centralizes student enrollment, teacher management, daily attendance tracking, examinations & automated grading, fee management & payment histories, academic records, and downloadable institutional reports with strict **role-based access control** for **Admin**, **Teacher**, and **Student** users.

---

## Features & Modules

- **Authentication & RBAC (`/login`, `/register`)**
  - Secure `bcryptjs` password hashing and `jose` HTTP-only JWT session cookies.
  - Edge-compatible middleware protecting all dashboard and management routes.
  - Role-based redirection (`ADMIN` → `/admin/dashboard`, `TEACHER` → `/teacher/dashboard`, `STUDENT` → `/student/dashboard`).
  - Authorized registration with optional `REGISTRATION_ADMIN_CODE` and `REGISTRATION_TEACHER_CODE`.
- **Admin Dashboard (`/admin/dashboard`)**
  - Live KPI cards (Total Students, Teachers, Classes, Today's Attendance, Pending Fees).
  - Master Control Panel with quick actions across every module.
  - Attendance By Class bar chart, Attendance Trend area chart, Academic Performance overview, System Alerts, and Recent Student Registrations table.
- **Teacher Dashboard (`/teacher/dashboard`)**
  - Assigned classes & subjects, today's attendance summary, examinations overview, class performance vs. attendance chart, and student roster.
- **Student Dashboard (`/student/dashboard`)**
  - Personal profile, attendance percentage & history, overall exam average/grade, subject score chart, and fee records/payment history.
- **Student Management (`/students`, `/students/[id]`)**
  - Full CRUD, search by name/ID/email/guardian, class & status filters, optional student login creation, CSV export, and printable student academic summaries.
- **Teacher Management (`/teachers`)**
  - Full CRUD, search & filter, homeroom and subject assignment overview, optional teacher login creation, CSV export.
- **Attendance Management (`/attendance`)**
  - Daily marking (Present / Absent / Late) with bulk actions and remarks.
  - Atomic database upsert enforced by `@@unique([studentId, date])` prevents duplicate records.
  - Full attendance history & logs tab.
- **Examination Management (`/examinations`, `/examinations/[id]`)**
  - Create examinations, configure subjects & max/passing marks, spreadsheet-style marks entry with live auto-grade calculation (`A+` through `F`), and complete student results sheet.
- **Fee Management (`/fees`)**
  - Create fee records, record installment payments into `FeePayment`, automatic recalculation of `paidAmount` and status (`PAID`, `PARTIALLY_PAID`, `PENDING`), payment history modal, and CSV export.
- **Academic Records (`/academics`)**
  - Manage classes, subjects, credit hours, and class–subject–teacher assignments.
- **Reports Center (`/reports`)**
  - Interactive charts, print support, and CSV exports for: Enrollment, Teachers, Attendance, Examinations, and Fee Collection.
- **User Account Management (`/users`) & Settings (`/settings`)**
  - Admin management of user accounts, role updates, activation/deactivation, and password resets; self-service password updates for all roles.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4
- **Database:** PostgreSQL
- **ORM:** Prisma 6
- **Auth:** `jose` (JWT cookies) + `bcryptjs`
- **Validation:** Zod
- **Charts:** Recharts
- **Icons:** Lucide React

---

## Quick Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and update `DATABASE_URL` with your PostgreSQL connection string:

```bash
cp .env.example .env
```

Example `.env`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/edumanage?schema=public"
JWT_SECRET="replace-with-a-long-random-secret-key-at-least-32-chars"
REGISTRATION_ADMIN_CODE="EDU-ADMIN-2026"
REGISTRATION_TEACHER_CODE="EDU-TEACH-2026"
NEXT_PUBLIC_APP_NAME="EduManage"
NEXT_PUBLIC_ACADEMIC_YEAR="2025-2026"
```

> **Note:** On Windows PowerShell, if `npm` scripts are blocked by execution policy, use `npm.cmd` and `npx.cmd`.

### 3. Generate Prisma Client, Run Migrations, and Seed

Make sure your PostgreSQL database is running and the `edumanage` database exists, then run:

```bash
npm run db:generate
npx prisma migrate dev --name init
npm run db:seed
```

*(Alternatively, for quick local sync without creating a migration file, run `npm run db:push && npm run db:seed`.)*

### 4. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Demo Accounts (after running `npm run db:seed`)

| Role | Email | Password | Access |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@edumanage.edu` | `Admin@123` | Full institutional control |
| **Teacher** | `teacher@edumanage.edu` | `Teacher@123` | Assigned classes, attendance & grading |
| **Student** | `student@edumanage.edu` | `Student@123` | Personal profile, attendance, results & fees |

---

## Project Structure

```text
prisma/
  schema.prisma        # PostgreSQL relational schema (12 models)
  seed.ts              # Realistic idempotent demo seed data
src/
  app/
    (auth)/            # Login & authorized registration pages
    (portal)/          # Protected role-based dashboards & modules
      admin/dashboard/
      teacher/dashboard/
      student/         # dashboard, profile, attendance, results, fees
      students/        # list + [id] profile
      teachers/
      attendance/
      examinations/    # list + [id] marks & results matrix
      fees/
      academics/
      reports/
      users/
      settings/
    api/               # RESTful backend API routes with Zod & RBAC
  components/
    layout/AppShell.tsx
    ui/Primitives.tsx
    ui/Toast.tsx
  lib/
    auth.ts            # Session & RBAC helpers
    session-token.ts   # Edge-safe JWT signing/verification
    prisma.ts          # Singleton Prisma client
    validators.ts      # Zod schemas
    utils.ts           # Grading, currency, CSV, date & error helpers
  middleware.ts        # Protected route & role boundary enforcement
```
