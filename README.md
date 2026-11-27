# 🔥 HabitPulse — Daily Habit & Productivity Tracker

A modern, full-featured daily habit and routine tracking system built to cultivate consistency, monitor streaks, and provide weekly productivity insights. HabitPulse comes with both a **sleek responsive Web Application** and a **terminal Command-Line Interface (CLI)**, powered by persistent **SQLite** storage and **JSON** import/export capabilities.

---

## 🌟 Key Features

### 1. Habit Management (CRUD)
- **Add Habits**: Define name, description, category (*Health, Fitness, Productivity, Mindfulness, Learning, Personal Care*), frequency (*Daily, Weekdays, Weekends*), daily targets, units (e.g. `2500 ml`, `20 pages`, `30 mins`), color accents, and icons.
- **Update Habits**: Modify targets, descriptions, categories, or archive habits at any time.
- **Mark Complete / Incomplete**: Single-click toggling with sound feedback, confetti milestone animations, and partial progress logging (e.g. recording 1500 / 2500 ml water).
- **Delete Habits**: Safely remove habits and cascade delete associated historical logs.

### 2. Persistent Storage (SQLite & JSON)
- **SQLite Database (`habits.db`)**: Normalized relational schema storing habit metadata and date-indexed logs with foreign key constraints.
- **JSON Backup & Restore**: One-click full export of your habits and completion history to a portable JSON file, with instant restore capability.
- **Pre-seeded Realistic Demo**: Automatically boots with realistic habits and a 14-day history pattern so streaks and weekly analytics are visible right away.

### 3. Streak & Consistency Engine
- **Current Streak Calculation**: Consecutive completed days leading up to today (with intelligent grace logic preserving active streaks until today's window concludes).
- **Best / Longest Streak Tracking**: Historical peak continuous streaks recorded per habit.
- **7-Day Sparkline Dot Matrix**: At-a-glance visualization of the last 7 days directly on every habit card.

### 4. Weekly Statistics & Analytics
- **Weekly Completion Percentage**: Aggregate consistency score over rolling 7-day windows.
- **Day-by-Day Interactive Chart**: Visual bar graph comparing completion rates and counts for every day of the week.
- **Category Breakdown**: Progress bars highlighting consistency distribution across health, work, learning, and mindfulness.
- **Consistency Leaderboard**: Ranked habit list recognizing top current and all-time streak performers.
- **Perfect Days Counter**: Tracks days where 100% of daily habits were completed.

### 5. Dual Interfaces & Tablet Screen Experience
- **Tablet Screen Experience**: When launched, the application opens inside an iPad / tablet device mockup with realistic hardware bezels, front camera notch, OS status bar with live clock & battery, and touch scroll viewport.
- **Orientation & Viewport Switcher**: Instantly switch between **Tablet Portrait** (default 820px), **Tablet Landscape** (1080px), **Mobile Phone** (412px), or expand to **Full Screen**.
- **Web UI**: Modern glassmorphism design, dark/light theme toggle, date navigator, search & category filtering, modal editors, and Chart.js integration.
- **Terminal CLI**: Rich terminal interface using tables, colored progress bars, and an interactive prompt loop.

---

## 🚀 Quick Start Guide

### Launching the Tablet Web Application
Double-click `start.bat` or run:
```powershell
python run.py
```
- The web browser will automatically open: **[http://127.0.0.1:8000](http://127.0.0.1:8000)**
- You will immediately see the tablet screen view with the Habit Tracker ready to use!
- Interactive API Docs: **[http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)**

*(Optional arguments: `--port 8080`, `--no-browser`)*

---

## 💻 Terminal CLI Usage

### Interactive Shell Mode
Launch the interactive terminal dashboard:
```powershell
python cli.py
# or
python run.py --cli
```
Inside the interactive shell:
- `c <id>` — Check/complete a habit
- `u <id>` — Uncheck a habit
- `a` — Add a new habit via prompts
- `e <id>` — Edit habit properties
- `d <id>` — Delete habit
- `s` — View weekly statistics and daily bar charts
- `b` — Export JSON backup
- `q` — Quit

### Scriptable CLI Commands
You can also run direct commands without opening the interactive menu:
```powershell
# List habits and streaks for today
python cli.py list

# View weekly statistics and breakdown
python cli.py stats

# Mark habit ID 3 complete
python cli.py check 3

# Mark habit ID 3 incomplete
python cli.py uncheck 3

# Add a habit
python cli.py add "Evening Walk" --category "Health" --target 30 --unit "mins"

# Delete a habit
python cli.py delete 8

# Export data to JSON file
python cli.py export --output my_backup.json

# Import data from JSON file
python cli.py import my_backup.json
```

---

## 🧪 Running Automated Tests

A comprehensive unit test suite is included covering CRUD operations, edge-case streak calculations, weekly aggregations, JSON import/export, and API endpoints:
```powershell
python run.py --test
```

---

## 📁 Project Architecture

```
Habit Tracker/
├── backend/
│   ├── __init__.py
│   ├── database.py       # SQLite connection, schema definition, JSON export/import
│   ├── models.py         # Pydantic schemas for data validation
│   ├── tracker.py        # Core logic: CRUD, streak algorithm, weekly statistics engine
│   └── app.py            # FastAPI REST backend with static file mounting
├── frontend/
│   ├── index.html        # Modern responsive single-page web app
│   ├── styles.css        # Theme variables (dark/light), responsive grid, animations
│   └── app.js            # Client-side state, Chart.js graphs, audio synthesis & confetti
├── tests/
│   ├── __init__.py
│   └── test_tracker.py   # Unit and integration test suite
├── cli.py                # Rich terminal user interface
├── run.py                # Multi-mode launcher (Web, CLI, Test)
├── habits.db             # SQLite persistent database (created automatically)
└── README.md             # Project documentation
```

---

## 🔌 REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/habits` | List habits with today's status & streaks (supports `?date=YYYY-MM-DD`, `?category=...`) |
| `POST` | `/api/habits` | Create a new habit |
| `GET` | `/api/habits/{id}` | Get detailed habit information with recent 7-day history |
| `PUT` | `/api/habits/{id}` | Update habit attributes |
| `DELETE` | `/api/habits/{id}` | Delete habit and cascade delete logs |
| `POST` | `/api/habits/{id}/toggle` | Toggle completion status for today or specific date |
| `POST` | `/api/habits/{id}/log` | Log custom progress value and reflection notes |
| `GET` | `/api/stats/weekly` | Retrieve 7-day completion rate, daily stats, category stats, and leaderboard |
| `GET` | `/api/export` | Download full dataset as JSON |
| `POST` | `/api/import` | Restore habits and history from JSON payload |
| `POST` | `/api/seed` | Reseed demo habits with 14-day history |
