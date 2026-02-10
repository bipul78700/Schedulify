# Schedulify – Smart Classroom Scheduler

A full-stack web application that automates classroom, teacher, and subject scheduling for educational institutions. It allocates classrooms and teachers, generates timetables automatically, and prevents scheduling conflicts.

## Tech Stack

- **Frontend:** HTML, CSS, JavaScript, React (Vite)
- **Backend:** Node.js with Express
- **Database:** MongoDB

## Features

- **Authentication:** JWT-based login/register, role-based access (Admin, Teacher, Student)
- **Admin:** CRUD for Teachers, Classrooms, Subjects, Time Slots; auto timetable generation; manual schedule editing; conflict detection; dashboard stats; export to Excel and Print/PDF
- **Teacher:** View personal timetable and assigned classrooms
- **Student:** View class timetable, subject timings, room information
- **Scheduling:** Auto-assign available teacher, classroom, and time slot; prevent teacher/room clash and duplicate bookings

## Project Structure

```
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── styles/
│   └── package.json
├── server/                 # Express backend
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── scripts/
│   └── package.json
└── README.md
```

## Setup

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)

### 1. Clone and install

```bash
cd "Schedulify – Intelligent Timetable Generator"
npm install --prefix server
npm install --prefix client
```

### 2. Environment (backend)

Create `server/.env` (copy from `server/.env.example`):

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/schedulify
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRE=7d
NODE_ENV=development
```

For MongoDB Atlas, set `MONGODB_URI` to your connection string.

### 3. Seed database (optional)

Creates an admin user and sample data:

```bash
cd server
node scripts/seed.js
```

**Default admin:** `admin@schedulify.com` / `admin123`

### 4. Run backend

```bash
cd server
npm run dev
```

API runs at `http://localhost:5000`.

### 5. Run frontend

```bash
cd client
npm run dev
```

App runs at `http://localhost:5173` and proxies `/api` to the backend.

### 6. First steps

1. Login as admin (`admin@schedulify.com` / `admin123`).
2. Add or edit **Teachers** (assign subjects and availability).
3. Ensure **Classrooms**, **Subjects**, and **Time Slots** exist (seed adds samples).
4. Go to **Timetable Generator** and click **Generate Timetable**.
5. Open **Schedule View** to see the grid, add/edit/delete entries, export Excel, or Print/PDF.

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST   | /api/auth/register | Register user |
| POST   | /api/auth/login    | Login (returns JWT) |
| GET    | /api/auth/me       | Current user (Bearer token) |
| GET    | /api/stats         | Dashboard stats (admin) |
| GET/POST/PUT/DELETE | /api/teachers   | Teachers CRUD |
| GET/POST/PUT/DELETE | /api/classrooms | Classrooms CRUD |
| GET/POST/PUT/DELETE | /api/subjects   | Subjects CRUD |
| GET/POST/PUT/DELETE | /api/time-slots | Time slots CRUD |
| GET    | /api/schedule      | List schedule (filters: teacherId, classroomId, day, classGroup) |
| POST   | /api/schedule/generate | Auto-generate timetable |
| GET    | /api/schedule/conflicts | Conflict check (admin) |
| GET    | /api/schedule/export/excel | Download Excel (admin) |
| POST/PUT/DELETE | /api/schedule, /api/schedule/:id | Add/update/delete entry |

All protected routes require header: `Authorization: Bearer <token>`.

## Deployment

- **Backend:** Set `NODE_ENV=production`, `MONGODB_URI`, and `JWT_SECRET`. Run `node index.js` or use a process manager (PM2).
- **Frontend:** Run `npm run build` in `client`, then serve the `dist` folder and proxy `/api` to the backend.
- Use environment variables for all secrets and URLs.

## License

MIT.
