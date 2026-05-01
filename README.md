# Streak Daily — Full Stack Habit Tracker

A complete web application to track daily habits, health metrics, career goals, and reminders.

**Tech Stack:** HTML · CSS · JavaScript · Node.js · Express · MongoDB

---

## Project Structure

```
streak-daily/
├── server.js          ← Node.js + Express backend (API + DB)
├── package.json       ← Project dependencies
├── .env               ← Environment variables (keep this private)
└── public/
    ├── index.html     ← Main frontend HTML
    ├── style.css      ← All styles (light + dark mode)
    └── app.js         ← Frontend JavaScript (API calls, rendering)
```

---

## Setup Instructions

### Step 1 — Install Node.js
Download the LTS version from https://nodejs.org and install it.

Verify installation:
```bash
node --version
npm --version
```

### Step 2 — Set up MongoDB
**Option A (Recommended) — MongoDB Atlas (Free Cloud)**
1. Go to https://cloud.mongodb.com and create a free account
2. Create a free M0 cluster
3. Go to Database Access → Add a database user
4. Go to Network Access → Allow access from anywhere (0.0.0.0/0)
5. Go to Databases → Connect → Drivers → Copy the connection string

**Option B — Local MongoDB**
1. Download from https://www.mongodb.com/try/download/community
2. Install and it will run automatically as a service
3. Your connection string will be: `mongodb://localhost:27017/streakdaily`

### Step 3 — Install project dependencies
```bash
cd streak-daily
npm install
npm install -g nodemon
```

### Step 4 — Configure environment variables
Edit the `.env` file and fill in your values:
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/streakdaily
JWT_SECRET=replace_with_a_long_random_string
```

If using MongoDB Atlas, replace MONGO_URI with your connection string:
```
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/streakdaily
```

### Step 5 — Run the application
```bash
# Development mode (auto-restarts on file changes)
npm run dev

# Production mode
npm start
```

### Step 6 — Open in browser
```
http://localhost:5000
```

---

## API Reference

### Authentication
| Method | Endpoint             | Description         |
|--------|----------------------|---------------------|
| POST   | /api/auth/register   | Create new account  |
| POST   | /api/auth/login      | Login and get token |

### Habits
| Method | Endpoint                  | Description              |
|--------|---------------------------|--------------------------|
| GET    | /api/habits               | Get all user habits      |
| POST   | /api/habits               | Create a new habit       |
| PATCH  | /api/habits/:id/toggle    | Toggle done for today    |
| DELETE | /api/habits/:id           | Delete a habit           |

### Health
| Method | Endpoint              | Description                  |
|--------|-----------------------|------------------------------|
| GET    | /api/health/today     | Get today's health log       |
| PATCH  | /api/health/today     | Update today's health data   |
| GET    | /api/health/history   | Get last 30 days of logs     |

### Career Goals
| Method | Endpoint        | Description            |
|--------|-----------------|------------------------|
| GET    | /api/goals      | Get all goals          |
| POST   | /api/goals      | Create a new goal      |
| PATCH  | /api/goals/:id  | Update goal progress   |
| DELETE | /api/goals/:id  | Delete a goal          |

### Reminders
| Method | Endpoint            | Description           |
|--------|---------------------|-----------------------|
| GET    | /api/reminders      | Get all reminders     |
| POST   | /api/reminders      | Create a reminder     |
| DELETE | /api/reminders/:id  | Delete a reminder     |

### Stats
| Method | Endpoint    | Description            |
|--------|-------------|------------------------|
| GET    | /api/stats  | Get dashboard summary  |

---

## MongoDB Collections

| Collection | Fields                                                      |
|------------|-------------------------------------------------------------|
| users      | name, email, password (hashed), createdAt                   |
| habits     | userId, name, emoji, streak, bestStreak, week[], doneToday  |
| healths    | userId, date, water, mood, sleepStart, sleepEnd, weight, bmi|
| goals      | userId, title, type, progress, skills[]                     |
| reminders  | userId, title, time, icon, active                           |

---

## Security

- Passwords are hashed using bcryptjs (10 salt rounds)
- Authentication uses JSON Web Tokens (JWT) with 30-day expiry
- All data routes are protected by the `auth` middleware
- Each user can only access their own data

---

## Troubleshooting

| Error                          | Fix                                                      |
|--------------------------------|----------------------------------------------------------|
| MongoDB connection failed      | Check MONGO_URI in .env, verify Atlas network access     |
| Cannot find module 'express'   | Run `npm install` in the project folder                  |
| Port 5000 already in use       | Change PORT to 5001 in .env                             |
| JWT_SECRET not defined         | Make sure .env file exists in the project root           |
| Invalid token on refresh       | Clear localStorage in browser and log in again           |

---

## Deploying to Production

1. Push your code to GitHub
2. Deploy the backend to Railway, Render, or Heroku
3. Use MongoDB Atlas for the database (not localhost)
4. Set all environment variables in the platform's dashboard
5. Your app will be live at a public URL
