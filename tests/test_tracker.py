import unittest
import os
import tempfile
from datetime import date, timedelta
from backend import tracker
from backend.database import init_db, export_to_json, import_from_json, get_connection

class TestHabitTrackerCore(unittest.TestCase):
    def setUp(self):
        self.temp_db_fd, self.temp_db_path = tempfile.mkstemp(suffix=".db")
        os.close(self.temp_db_fd)
        init_db(self.temp_db_path)

    def tearDown(self):
        if os.path.exists(self.temp_db_path):
            try:
                os.remove(self.temp_db_path)
            except OSError:
                pass

    def test_create_and_get_habit(self):
        habit = tracker.create_habit(
            name="Morning Run",
            description="Run 5km every morning",
            category="Fitness",
            target_count=5,
            unit="km",
            db_path=self.temp_db_path
        )
        self.assertIsNotNone(habit["id"])
        self.assertEqual(habit["name"], "Morning Run")
        self.assertEqual(habit["category"], "Fitness")
        self.assertEqual(habit["target_count"], 5)
        self.assertEqual(habit["unit"], "km")
        self.assertEqual(habit["current_streak"], 0)
        self.assertFalse(habit["completed_today"])

    def test_update_habit(self):
        habit = tracker.create_habit(name="Read", category="Learning", db_path=self.temp_db_path)
        hid = habit["id"]

        updated = tracker.update_habit(hid, {"name": "Read 30 Mins", "target_count": 30, "unit": "mins"}, db_path=self.temp_db_path)
        self.assertEqual(updated["name"], "Read 30 Mins")
        self.assertEqual(updated["target_count"], 30)
        self.assertEqual(updated["unit"], "mins")

    def test_delete_habit(self):
        habit = tracker.create_habit(name="Meditate", db_path=self.temp_db_path)
        hid = habit["id"]
        tracker.toggle_habit_completion(hid, db_path=self.temp_db_path)

        deleted = tracker.delete_habit(hid, db_path=self.temp_db_path)
        self.assertTrue(deleted)

        fetched = tracker.get_habit(hid, db_path=self.temp_db_path)
        self.assertIsNone(fetched)

    def test_toggle_and_log_completion(self):
        habit = tracker.create_habit(name="Drink Water", target_count=8, unit="glasses", db_path=self.temp_db_path)
        hid = habit["id"]

        # Toggle on
        t1 = tracker.toggle_habit_completion(hid, db_path=self.temp_db_path)
        self.assertTrue(t1["completed_today"])
        self.assertEqual(t1["today_count"], 8)
        self.assertEqual(t1["current_streak"], 1)

        # Toggle off
        t2 = tracker.toggle_habit_completion(hid, db_path=self.temp_db_path)
        self.assertFalse(t2["completed_today"])
        self.assertEqual(t2["today_count"], 0)
        self.assertEqual(t2["current_streak"], 0)

        # Partial log (less than target)
        l1 = tracker.log_habit_completion(hid, count=4, completed=False, db_path=self.temp_db_path)
        self.assertFalse(l1["completed_today"])
        self.assertEqual(l1["today_count"], 4)

        # Reaching target count
        l2 = tracker.log_habit_completion(hid, count=8, db_path=self.temp_db_path)
        self.assertTrue(l2["completed_today"])
        self.assertEqual(l2["today_count"], 8)

    def test_streak_calculations(self):
        habit = tracker.create_habit(name="Coding", db_path=self.temp_db_path)
        hid = habit["id"]
        today = date.today()

        # Complete 5 consecutive days up to yesterday
        for i in range(1, 6):
            d = today - timedelta(days=i)
            tracker.log_habit_completion(hid, log_date=d, completed=True, db_path=self.temp_db_path)

        # Today is not completed yet, but streak should be maintained from yesterday (5 days)
        h = tracker.get_habit(hid, target_date=today, db_path=self.temp_db_path)
        self.assertFalse(h["completed_today"])
        self.assertEqual(h["current_streak"], 5)
        self.assertEqual(h["longest_streak"], 5)

        # Now complete today -> streak becomes 6
        h_today = tracker.toggle_habit_completion(hid, log_date=today, db_path=self.temp_db_path)
        self.assertTrue(h_today["completed_today"])
        self.assertEqual(h_today["current_streak"], 6)
        self.assertEqual(h_today["longest_streak"], 6)

        # Simulate broken streak: create another habit completed 3 days ago, but not yesterday or today
        h_broken = tracker.create_habit(name="Stretching", db_path=self.temp_db_path)
        hbid = h_broken["id"]
        tracker.log_habit_completion(hbid, log_date=today - timedelta(days=3), completed=True, db_path=self.temp_db_path)
        tracker.log_habit_completion(hbid, log_date=today - timedelta(days=4), completed=True, db_path=self.temp_db_path)

        hb_fetched = tracker.get_habit(hbid, target_date=today, db_path=self.temp_db_path)
        self.assertEqual(hb_fetched["current_streak"], 0)
        self.assertEqual(hb_fetched["longest_streak"], 2)

    def test_weekly_statistics(self):
        h1 = tracker.create_habit(name="H1", category="Health", db_path=self.temp_db_path)
        h2 = tracker.create_habit(name="H2", category="Fitness", db_path=self.temp_db_path)
        today = date.today()

        # Complete both habits for the last 3 days
        for i in range(3):
            d = today - timedelta(days=i)
            tracker.log_habit_completion(h1["id"], log_date=d, completed=True, db_path=self.temp_db_path)
            tracker.log_habit_completion(h2["id"], log_date=d, completed=True, db_path=self.temp_db_path)

        stats = tracker.get_weekly_statistics(target_date=today, db_path=self.temp_db_path)
        self.assertEqual(stats["total_active_habits"], 2)
        self.assertEqual(stats["total_completions"], 6)  # 2 habits * 3 days
        # Max possible = 2 * 7 = 14. 6 / 14 = 42.9%
        self.assertEqual(stats["overall_completion_percentage"], 42.9)
        self.assertEqual(stats["perfect_days"], 3)
        self.assertIn("Health", stats["category_breakdown"])
        self.assertIn("Fitness", stats["category_breakdown"])
        self.assertEqual(len(stats["daily_stats"]), 7)

    def test_export_and_import_json(self):
        h = tracker.create_habit(name="Guitar Practice", category="Hobby", db_path=self.temp_db_path)
        tracker.log_habit_completion(h["id"], completed=True, notes="Learned chord progression", db_path=self.temp_db_path)

        # Export
        data = export_to_json(db_path=self.temp_db_path)
        self.assertEqual(len(data["habits"]), 1)
        self.assertEqual(len(data["logs"]), 1)
        self.assertEqual(data["habits"][0]["name"], "Guitar Practice")

        # Create another clean database
        fd2, path2 = tempfile.mkstemp(suffix=".db")
        os.close(fd2)
        try:
            init_db(path2)
            import_from_json(data, db_path=path2)
            imported_habits = tracker.list_habits(db_path=path2)
            self.assertEqual(len(imported_habits), 1)
            self.assertEqual(imported_habits[0]["name"], "Guitar Practice")
            self.assertTrue(imported_habits[0]["completed_today"])
            self.assertEqual(imported_habits[0]["current_streak"], 1)
        finally:
            if os.path.exists(path2):
                os.remove(path2)

class TestHabitAPI(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from fastapi.testclient import TestClient
        from backend.app import app
        cls.client = TestClient(app)

    def test_frontend_routes(self):
        index_res = self.client.get("/")
        self.assertEqual(index_res.status_code, 200)
        self.assertIn("HabitPulse", index_res.text)

        css_res = self.client.get("/static/styles.css")
        self.assertEqual(css_res.status_code, 200)
        self.assertIn("--primary", css_res.text)

        js_res = self.client.get("/static/app.js")
        self.assertEqual(js_res.status_code, 200)
        self.assertIn("HabitPulse", js_res.text)

    def test_api_list_and_create_habits(self):
        # Create habit
        res = self.client.post("/api/habits", json={
            "name": "API Test Habit",
            "category": "Testing",
            "target_count": 2,
            "unit": "times"
        })
        self.assertEqual(res.status_code, 201)
        data = res.json()
        hid = data["id"]
        self.assertEqual(data["name"], "API Test Habit")

        # Toggle habit
        toggle_res = self.client.post(f"/api/habits/{hid}/toggle")
        self.assertEqual(toggle_res.status_code, 200)
        self.assertTrue(toggle_res.json()["completed_today"])

        # Weekly stats
        stats_res = self.client.get("/api/stats/weekly")
        self.assertEqual(stats_res.status_code, 200)
        self.assertIn("overall_completion_percentage", stats_res.json())

        # Cleanup
        del_res = self.client.delete(f"/api/habits/{hid}")
        self.assertEqual(del_res.status_code, 200)

if __name__ == "__main__":
    unittest.main()
