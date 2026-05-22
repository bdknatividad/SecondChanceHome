# SCH-PATH — Second Chance Home Management System

A web-based case management system for residential youth facilities.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React + TypeScript + Vite (port 5173) |
| Backend | Node.js + Express (port 5000) |
| Database | MySQL via XAMPP |

---

## Prerequisites — Install These First

1. **[Node.js](https://nodejs.org/)** v18 or higher
2. **[XAMPP](https://www.apachefriends.org/)** — for MySQL database
3. **[Git](https://git-scm.com/)**

---

## Setup Guide (For New Classmates)

### Step 1 — Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/SecondChanceHome.git
cd SecondChanceHome
```

---

### Step 2 — Set up the database

1. Open **XAMPP Control Panel** and start **MySQL**
2. Open a terminal and run:

```bash
C:\NewXampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS sch_path_db;"
C:\NewXampp\mysql\bin\mysql.exe -u root sch_path_db < backend/src/database/schema.sql
```

---

### Step 3 — Create your backend `.env` file

The `.env` file is **not included in the repo** (it contains passwords).
You must create it manually by copying the example:

```bash
copy backend\.env.example backend\.env
```

Then open `backend/.env` and verify it looks like this:

```
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=sch_path_db
JWT_SECRET=any_random_string_here
```

> If your MySQL has a password, fill in `DB_PASSWORD=yourpassword`

---

### Step 4 — Install dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

---

### Step 5 — Run the app

Open **two separate terminals**:

**Terminal 1 — Backend:**
```bash
cd backend
npm start
```
You should see: `API URL: http://localhost:5000`

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```
Then open: **http://localhost:5173**

---

## Default Login Accounts

| Role | Username | Password |
|---|---|---|
| Center Head | centerhead | centerhead123 |
| Social Worker | socialworker | socialworker123 |
| Psychologist | psychologist | psychologist123 |

---

## Daily Git Workflow

```bash
# Get latest changes from teammates
git pull

# After making your changes
git add .
git commit -m "describe what you changed"
git push
```

---

## Common Errors & Fixes

| Error | Fix |
|---|---|
| `ECONNREFUSED` on backend start | XAMPP MySQL is not running — open XAMPP and start MySQL |
| `ER_ACCESS_DENIED` | Wrong DB password in `.env` |
| `Cannot find module` | Run `npm install` inside `backend/` or `frontend/` folder |
| Port 5000 already in use | Restart your PC or kill the process using port 5000 |
| Blank page on frontend | Make sure backend is running first on port 5000 |

