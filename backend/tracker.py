import sqlite3
from datetime import datetime, date, timedelta
from typing import Optional, List, Dict, Any, Tuple
from .database import get_connection, init_db

def _parse_date(d: Optional[Any]) -> date:
    if d is None:
        return date.today()
    if isinstance(d, date):
        return d
    if isinstance(d, datetime):
        return d.date()
    return datetime.strptime(str(d), "%Y-%m-%d").date()

def create_habit(
    name: str,
    description: str = "",
    category: str = "General",
    frequency: str = "daily",
    target_count: int = 1,
    unit: str = "times",
    color: str = "#6366F1",
    icon: str = "check-circle",
    db_path: Optional[str] = None
) -> Dict[str, Any]:
    """Creates a new habit entry and returns its dictionary representation."""
    init_db(db_path)
    now_iso = datetime.now().isoformat()
    conn = get_connection(db_path)
    with conn:
        cur = conn.execute("""
            INSERT INTO habits (name, description, category, frequency, target_count, unit, color, icon, created_at, archived)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
        """, (name.strip(), description.strip(), category.strip(), frequency, max(1, target_count), unit.strip(), color, icon, now_iso))
        habit_id = cur.lastrowid
    conn.close()
    return get_habit(habit_id, db_path=db_path)

def update_habit(
    habit_id: int,
    updates: Dict[str, Any],
    db_path: Optional[str] = None
) -> Optional[Dict[str, Any]]:
    """Updates attributes of an existing habit."""
    allowed_keys = {"name", "description", "category", "frequency", "target_count", "unit", "color", "icon", "archived"}
    filtered_updates = {k: v for k, v in updates.items() if k in allowed_keys and v is not None}
    
    if not filtered_updates:
        return get_habit(habit_id, db_path=db_path)
    
    set_clauses = []
    values = []
    for k, v in filtered_updates.items():
        if k == "archived":
            v = 1 if v else 0
        elif k == "target_count":
            v = max(1, int(v))
        elif isinstance(v, str):
            v = v.strip()
        set_clauses.append(f"{k} = ?")
        values.append(v)
    values.append(habit_id)
    
    conn = get_connection(db_path)
    with conn:
        cur = conn.execute(f"UPDATE habits SET {', '.join(set_clauses)} WHERE id = ?", values)
        if cur.rowcount == 0:
            conn.close()
            return None
    conn.close()
    return get_habit(habit_id, db_path=db_path)

def delete_habit(habit_id: int, db_path: Optional[str] = None) -> bool:
    """Deletes a habit and all associated logs."""
    conn = get_connection(db_path)
    with conn:
        cur = conn.execute("DELETE FROM habits WHERE id = ?", (habit_id,))
        deleted = cur.rowcount > 0
    conn.close()
    return deleted

def log_habit_completion(
    habit_id: int,
    log_date: Optional[Any] = None,
    completed: bool = True,
    count: Optional[int] = 1,
    notes: str = "",
    db_path: Optional[str] = None
) -> Dict[str, Any]:
    """Records or updates completion for a habit on a specific date."""
    d = _parse_date(log_date)
    date_str = d.strftime("%Y-%m-%d")
    now_iso = datetime.now().isoformat()
    
    conn = get_connection(db_path)
    with conn:
        # Check habit target
        cur = conn.execute("SELECT target_count FROM habits WHERE id = ?", (habit_id,))
        row = cur.fetchone()
        if not row:
            conn.close()
            raise ValueError(f"Habit with ID {habit_id} does not exist.")
        
        target = row["target_count"]
        val_count = count if count is not None else (target if completed else 0)
        is_completed = 1 if (completed or val_count >= target) else 0

        conn.execute("""
            INSERT INTO habit_logs (habit_id, date, completed, count, notes, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(habit_id, date) DO UPDATE SET
                completed = excluded.completed,
                count = excluded.count,
                notes = excluded.notes,
                updated_at = excluded.updated_at
        """, (habit_id, date_str, is_completed, val_count, notes.strip(), now_iso))
    conn.close()
    return get_habit(habit_id, target_date=d, db_path=db_path)

def toggle_habit_completion(
    habit_id: int,
    log_date: Optional[Any] = None,
    db_path: Optional[str] = None
) -> Dict[str, Any]:
    """Toggles completion status for a habit on a given date."""
    d = _parse_date(log_date)
    date_str = d.strftime("%Y-%m-%d")
    
    conn = get_connection(db_path)
    with conn:
        cur = conn.execute("SELECT target_count FROM habits WHERE id = ?", (habit_id,))
        h_row = cur.fetchone()
        if not h_row:
            conn.close()
            raise ValueError(f"Habit with ID {habit_id} does not exist.")
        target = h_row["target_count"]
        
        cur = conn.execute("SELECT completed, count FROM habit_logs WHERE habit_id = ? AND date = ?", (habit_id, date_str))
        log_row = cur.fetchone()
        
        if log_row and log_row["completed"] == 1:
            new_completed = 0
            new_count = 0
        else:
            new_completed = 1
            new_count = target
            
    conn.close()
    return log_habit_completion(habit_id, d, completed=(new_completed == 1), count=new_count, db_path=db_path)

def calculate_streaks(
    habit_id: int,
    ref_date: Optional[Any] = None,
    db_path: Optional[str] = None
) -> Tuple[int, int]:
    """
    Calculates (current_streak, longest_streak) for a habit.
    Current streak considers consecutive completed days up to today (or yesterday if today is not yet marked).
    """
    today = _parse_date(ref_date)
    conn = get_connection(db_path)
    cur = conn.cursor()
    cur.execute("""
        SELECT date FROM habit_logs 
        WHERE habit_id = ? AND completed = 1
        ORDER BY date ASC
    """, (habit_id,))
    rows = cur.fetchall()
    conn.close()

    if not rows:
        return 0, 0

    completed_dates = set()
    sorted_date_objs = []
    for r in rows:
        d = datetime.strptime(r["date"], "%Y-%m-%d").date()
        completed_dates.add(d)
        sorted_date_objs.append(d)

    # Calculate Longest Streak
    longest_streak = 0
    current_run = 0
    prev_date = None
    for d in sorted_date_objs:
        if prev_date is None:
            current_run = 1
        elif d == prev_date + timedelta(days=1):
            current_run += 1
        elif d == prev_date:
            pass  # duplicate date safeguard
        else:
            current_run = 1
        if current_run > longest_streak:
            longest_streak = current_run
        prev_date = d

    # Calculate Current Streak relative to ref_date (today)
    # Check if today is completed
    current_streak = 0
    check_day = today
    if check_day in completed_dates:
        while check_day in completed_dates:
            current_streak += 1
            check_day -= timedelta(days=1)
    else:
        # If today is not completed, check if yesterday was completed
        yesterday = today - timedelta(days=1)
        if yesterday in completed_dates:
            check_day = yesterday
            while check_day in completed_dates:
                current_streak += 1
                check_day -= timedelta(days=1)
        else:
            current_streak = 0

    return current_streak, max(longest_streak, current_streak)

def get_habit(
    habit_id: int,
    target_date: Optional[Any] = None,
    db_path: Optional[str] = None
) -> Optional[Dict[str, Any]]:
    """Fetches a single habit with streaks, today's status, and recent 7-day history."""
    t_date = _parse_date(target_date)
    t_date_str = t_date.strftime("%Y-%m-%d")
    
    conn = get_connection(db_path)
    cur = conn.cursor()
    cur.execute("SELECT * FROM habits WHERE id = ?", (habit_id,))
    row = cur.fetchone()
    if not row:
        conn.close()
        return None
    
    habit = dict(row)
    habit["archived"] = bool(habit["archived"])
    
    # Today's log
    cur.execute("SELECT completed, count, notes FROM habit_logs WHERE habit_id = ? AND date = ?", (habit_id, t_date_str))
    log = cur.fetchone()
    habit["completed_today"] = bool(log["completed"]) if log else False
    habit["today_count"] = log["count"] if log else 0
    habit["today_notes"] = log["notes"] if log else ""
    
    # Recent 7 days history
    seven_days_ago = t_date - timedelta(days=6)
    cur.execute("""
        SELECT date, completed, count FROM habit_logs 
        WHERE habit_id = ? AND date >= ? AND date <= ?
    """, (habit_id, seven_days_ago.strftime("%Y-%m-%d"), t_date_str))
    log_map = {r["date"]: bool(r["completed"]) for r in cur.fetchall()}
    
    recent_history = {}
    completed_days_in_week = 0
    for i in range(7):
        day_str = (seven_days_ago + timedelta(days=i)).strftime("%Y-%m-%d")
        done = log_map.get(day_str, False)
        recent_history[day_str] = done
        if done:
            completed_days_in_week += 1
            
    conn.close()
    
    current_streak, longest_streak = calculate_streaks(habit_id, ref_date=t_date, db_path=db_path)
    habit["current_streak"] = current_streak
    habit["longest_streak"] = longest_streak
    habit["weekly_completion_rate"] = round((completed_days_in_week / 7.0) * 100, 1)
    habit["recent_history"] = recent_history
    
    return habit

def list_habits(
    include_archived: bool = False,
    category: Optional[str] = None,
    target_date: Optional[Any] = None,
    db_path: Optional[str] = None
) -> List[Dict[str, Any]]:
    """Lists all habits enriched with streaks and target date completion status."""
    init_db(db_path)
    t_date = _parse_date(target_date)
    conn = get_connection(db_path)
    cur = conn.cursor()
    
    query = "SELECT id FROM habits WHERE 1=1"
    params = []
    if not include_archived:
        query += " AND archived = 0"
    if category and category.lower() != "all":
        query += " AND category = ?"
        params.append(category)
    query += " ORDER BY id ASC"
    
    cur.execute(query, params)
    ids = [r["id"] for r in cur.fetchall()]
    conn.close()
    
    return [get_habit(hid, target_date=t_date, db_path=db_path) for hid in ids]

def get_weekly_statistics(
    target_date: Optional[Any] = None,
    db_path: Optional[str] = None
) -> Dict[str, Any]:
    """
    Computes weekly statistics:
    - 7-day period ending on target_date
    - Overall completion percentage
    - Total completions and perfect days
    - Daily statistics with completion rates
    - Category-wise breakdown
    - Streaks leaderboard
    """
    init_db(db_path)
    t_date = _parse_date(target_date)
    start_date = t_date - timedelta(days=6)
    
    habits = list_habits(include_archived=False, target_date=t_date, db_path=db_path)
    total_active = len(habits)
    
    start_str = start_date.strftime("%Y-%m-%d")
    end_str = t_date.strftime("%Y-%m-%d")
    
    conn = get_connection(db_path)
    cur = conn.cursor()
    cur.execute("""
        SELECT hl.date, hl.habit_id, hl.completed, h.category
        FROM habit_logs hl
        JOIN habits h ON hl.habit_id = h.id
        WHERE hl.date >= ? AND hl.date <= ? AND hl.completed = 1 AND h.archived = 0
    """, (start_str, end_str))
    completed_logs = cur.fetchall()
    conn.close()
    
    # Map logs by date and category
    daily_completions: Dict[str, int] = {
        (start_date + timedelta(days=i)).strftime("%Y-%m-%d"): 0 for i in range(7)
    }
    category_counts: Dict[str, int] = {}
    
    for row in completed_logs:
        d = row["date"]
        cat = row["category"] or "General"
        if d in daily_completions:
            daily_completions[d] += 1
        category_counts[cat] = category_counts.get(cat, 0) + 1

    total_completions = sum(daily_completions.values())
    max_possible = total_active * 7
    overall_percentage = round((total_completions / max_possible * 100), 1) if max_possible > 0 else 0.0

    perfect_days = sum(1 for count in daily_completions.values() if total_active > 0 and count >= total_active)

    daily_stats = []
    for day_str, count in daily_completions.items():
        day_obj = datetime.strptime(day_str, "%Y-%m-%d").date()
        pct = round((count / total_active * 100), 1) if total_active > 0 else 0.0
        daily_stats.append({
            "date": day_str,
            "day_name": day_obj.strftime("%a"),
            "full_day": day_obj.strftime("%A"),
            "completed_count": count,
            "total_habits": total_active,
            "percentage": pct,
            "is_today": (day_str == t_date.strftime("%Y-%m-%d"))
        })

    # Category breakdown with active habits per category
    category_breakdown = {}
    cat_habit_counts: Dict[str, int] = {}
    for h in habits:
        c = h["category"] or "General"
        cat_habit_counts[c] = cat_habit_counts.get(c, 0) + 1
        
    for cat, habit_count in cat_habit_counts.items():
        done = category_counts.get(cat, 0)
        poss = habit_count * 7
        pct = round((done / poss * 100), 1) if poss > 0 else 0.0
        category_breakdown[cat] = {
            "habit_count": habit_count,
            "completions": done,
            "percentage": pct
        }

    # Streaks leaderboard
    leaderboard = [
        {
            "id": h["id"],
            "name": h["name"],
            "category": h["category"],
            "color": h["color"],
            "icon": h["icon"],
            "current_streak": h["current_streak"],
            "longest_streak": h["longest_streak"],
            "weekly_rate": h["weekly_completion_rate"]
        }
        for h in habits
    ]
    leaderboard.sort(key=lambda x: (x["current_streak"], x["longest_streak"], x["weekly_rate"]), reverse=True)

    return {
        "start_date": start_str,
        "end_date": end_str,
        "total_active_habits": total_active,
        "overall_completion_percentage": overall_percentage,
        "total_completions": total_completions,
        "perfect_days": perfect_days,
        "daily_stats": daily_stats,
        "category_breakdown": category_breakdown,
        "streaks_leaderboard": leaderboard
    }

def seed_sample_habits(db_path: Optional[str] = None, force: bool = False):
    """Seeds realistic habits with 14-day historical logs if the database is fresh."""
    init_db(db_path)
    conn = get_connection(db_path)
    cur = conn.cursor()
    cur.execute("SELECT COUNT(*) as count FROM habits")
    count = cur.fetchone()["count"]
    conn.close()

    if count > 0 and not force:
        return

    sample_habits = [
        {
            "name": "Morning Meditation",
            "description": "10 minutes of mindfulness and breathing exercise",
            "category": "Mindfulness",
            "frequency": "daily",
            "target_count": 10,
            "unit": "mins",
            "color": "#8B5CF6",
            "icon": "brain",
            "history_pattern": [1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1]  # 5-day current streak
        },
        {
            "name": "Drink 2.5L Water",
            "description": "Stay hydrated throughout work and workouts",
            "category": "Health",
            "frequency": "daily",
            "target_count": 2500,
            "unit": "ml",
            "color": "#06B6D4",
            "icon": "droplet",
            "history_pattern": [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]  # 14-day current streak
        },
        {
            "name": "Read 20 Pages",
            "description": "Non-fiction, books on tech, strategy, or psychology",
            "category": "Learning",
            "frequency": "daily",
            "target_count": 20,
            "unit": "pages",
            "color": "#10B981",
            "icon": "book-open",
            "history_pattern": [0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1]  # 4-day current streak
        },
        {
            "name": "Daily Workout / Cardio",
            "description": "Calisthenics, gym workout, or 30 min brisk walk",
            "category": "Fitness",
            "frequency": "daily",
            "target_count": 30,
            "unit": "mins",
            "color": "#F59E0B",
            "icon": "flame",
            "history_pattern": [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1]  # 1-day current streak
        },
        {
            "name": "Deep Work Session",
            "description": "90 minutes focused coding / project building without social media",
            "category": "Productivity",
            "frequency": "daily",
            "target_count": 90,
            "unit": "mins",
            "color": "#EC4899",
            "icon": "zap",
            "history_pattern": [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1]  # 8-day current streak
        }
    ]

    today = date.today()
    for s in sample_habits:
        h = create_habit(
            name=s["name"],
            description=s["description"],
            category=s["category"],
            frequency=s["frequency"],
            target_count=s["target_count"],
            unit=s["unit"],
            color=s["color"],
            icon=s["icon"],
            db_path=db_path
        )
        hid = h["id"]
        pattern = s["history_pattern"]
        # Pattern covers 14 days up to today
        for idx, done in enumerate(pattern):
            day_offset = len(pattern) - 1 - idx
            log_d = today - timedelta(days=day_offset)
            if done:
                log_habit_completion(
                    habit_id=hid,
                    log_date=log_d,
                    completed=True,
                    count=s["target_count"],
                    notes="Daily consistency goal met!",
                    db_path=db_path
                )
