import sys
import os
import argparse
import json
from datetime import date, datetime
from typing import Optional

try:
    from rich.console import Console
    from rich.table import Table
    from rich.panel import Panel
    from rich.text import Text
    from rich.prompt import Prompt, Confirm, IntPrompt
    from rich import box
    RICH_AVAILABLE = True
except ImportError:
    RICH_AVAILABLE = False

# Ensure backend can be imported
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from backend import tracker
from backend.database import init_db, export_to_json, import_from_json

console = Console() if RICH_AVAILABLE else None

def print_rich(text, style=""):
    if console:
        console.print(text, style=style)
    else:
        print(text)

def display_habits_table(habits, target_date: Optional[str] = None):
    t_date = target_date or date.today().strftime("%Y-%m-%d")
    
    if not RICH_AVAILABLE:
        print(f"\n--- Habits for {t_date} ---")
        for h in habits:
            status = "[X]" if h["completed_today"] else "[ ]"
            print(f"ID {h['id']:2d} | {status} {h['name']:<24} | Streak: {h['current_streak']:2d}d (Best: {h['longest_streak']:2d}d) | Weekly: {h['weekly_completion_rate']}%")
        return

    table = Table(
        title=f"🔥 Daily Habit Tracker — {t_date}",
        box=box.ROUNDED,
        header_style="bold cyan",
        show_lines=True
    )

    table.add_column("ID", justify="center", style="bold yellow", width=4)
    table.add_column("Status", justify="center", width=8)
    table.add_column("Habit Name", style="bold white")
    table.add_column("Category", style="magenta")
    table.add_column("Current Streak", justify="center")
    table.add_column("Best Streak", justify="center", style="dim")
    table.add_column("7-Day Rate", justify="right")
    table.add_column("Daily Target", justify="center", style="cyan")

    for h in habits:
        if h["completed_today"]:
            status_text = Text("✓ DONE", style="bold green")
        else:
            status_text = Text("○ PENDING", style="bold red")

        current_streak = h["current_streak"]
        streak_str = f"🔥 {current_streak}d" if current_streak > 0 else "0d"
        streak_style = "bold yellow" if current_streak >= 5 else ("yellow" if current_streak > 0 else "dim")

        rate_val = h["weekly_completion_rate"]
        rate_style = "bold green" if rate_val >= 80 else ("yellow" if rate_val >= 50 else "red")

        target_str = f"{h['today_count']}/{h['target_count']} {h['unit']}" if h['target_count'] > 1 else f"{h['unit']}"

        table.add_row(
            str(h["id"]),
            status_text,
            h["name"],
            h["category"],
            Text(streak_str, style=streak_style),
            f"{h['longest_streak']}d",
            Text(f"{rate_val}%", style=rate_style),
            target_str
        )

    console.print(table)

def display_stats(stats):
    if not RICH_AVAILABLE:
        print("\n--- Weekly Statistics ---")
        print(f"Range: {stats['start_date']} to {stats['end_date']}")
        print(f"Overall Completion: {stats['overall_completion_percentage']}%")
        print(f"Total Check-ins: {stats['total_completions']}")
        print(f"Perfect Days: {stats['perfect_days']}")
        return

    summary_panel = Panel(
        Text.from_markup(
            f"[bold]Weekly Range:[/bold] {stats['start_date']} to {stats['end_date']}\n"
            f"[bold]Active Habits:[/bold] {stats['total_active_habits']}\n"
            f"[bold]Overall Consistency:[/bold] [bold green]{stats['overall_completion_percentage']}%[/bold green]\n"
            f"[bold]Total Check-ins:[/bold] [bold cyan]{stats['total_completions']}[/bold cyan]\n"
            f"[bold]100% Perfect Days:[/bold] [bold yellow]{stats['perfect_days']}[/bold yellow]"
        ),
        title="📊 Weekly Consistency Summary",
        border_style="cyan",
        box=box.ROUNDED
    )
    console.print(summary_panel)

    # Daily breakdown table
    daily_table = Table(title="Daily Consistency Breakdown", box=box.SIMPLE_HEAD)
    daily_table.add_column("Date", style="dim")
    daily_table.add_column("Day", style="bold white")
    daily_table.add_column("Completions", justify="center")
    daily_table.add_column("Percentage", justify="right")
    daily_table.add_column("Bar Graph", width=25)

    for d in stats["daily_stats"]:
        pct = d["percentage"]
        bars_count = int(pct / 4)  # 0 to 25 chars
        bar_str = "█" * bars_count + "░" * (25 - bars_count)
        color = "green" if pct == 100 else ("cyan" if pct >= 60 else ("yellow" if pct > 0 else "red"))

        daily_table.add_row(
            d["date"],
            f"{d['day_name']} {'(Today)' if d['is_today'] else ''}",
            f"{d['completed_count']}/{d['total_habits']}",
            f"{pct}%",
            f"[{color}]{bar_str}[/{color}]"
        )
    console.print(daily_table)

    # Category breakdown table
    cat_table = Table(title="Category Consistency", box=box.SIMPLE_HEAD)
    cat_table.add_column("Category", style="bold magenta")
    cat_table.add_column("Habits", justify="center")
    cat_table.add_column("Completions", justify="center")
    cat_table.add_column("Percentage", justify="right")

    for cat, cdata in stats["category_breakdown"].items():
        pct = cdata["percentage"]
        color = "green" if pct >= 80 else ("yellow" if pct >= 50 else "red")
        cat_table.add_row(
            cat,
            str(cdata["habit_count"]),
            str(cdata["completions"]),
            f"[{color}]{pct}%[/{color}]"
        )
    console.print(cat_table)

def interactive_loop():
    init_db()
    tracker.seed_sample_habits()

    while True:
        habits = tracker.list_habits()
        print("\n" * 2)
        display_habits_table(habits)

        print("\nCommands: [c]heck <id> | [u]ncheck <id> | [a]dd | [e]dit <id> | [d]elete <id> | [s]tats | [b]ackup | [q]uit")
        cmd_input = Prompt.ask("Choose action") if RICH_AVAILABLE else input("Choose action: ")
        parts = cmd_input.strip().split()
        if not parts:
            continue

        cmd = parts[0].lower()

        if cmd in ("q", "quit", "exit"):
            print("Goodbye! Stay consistent! 🔥")
            break

        elif cmd in ("c", "check", "complete"):
            if len(parts) < 2:
                print("Usage: check <id>")
                continue
            try:
                hid = int(parts[1])
                h = tracker.toggle_habit_completion(hid)
                print_rich(f"[green]✓ Marked habit '{h['name']}' complete! Streak: {h['current_streak']} days[/green]")
            except Exception as e:
                print_rich(f"[red]Error: {e}[/red]")

        elif cmd in ("u", "uncheck"):
            if len(parts) < 2:
                print("Usage: uncheck <id>")
                continue
            try:
                hid = int(parts[1])
                h = tracker.log_habit_completion(hid, completed=False, count=0)
                print_rich(f"[yellow]Marked habit '{h['name']}' incomplete.[/yellow]")
            except Exception as e:
                print_rich(f"[red]Error: {e}[/red]")

        elif cmd in ("a", "add"):
            name = Prompt.ask("Habit Name") if RICH_AVAILABLE else input("Habit Name: ")
            if not name.strip():
                continue
            desc = Prompt.ask("Description (optional)", default="") if RICH_AVAILABLE else input("Description: ")
            cat = Prompt.ask("Category", default="General") if RICH_AVAILABLE else input("Category (default General): ") or "General"
            target = IntPrompt.ask("Daily Target", default=1) if RICH_AVAILABLE else int(input("Daily Target (default 1): ") or 1)
            unit = Prompt.ask("Unit", default="times") if RICH_AVAILABLE else input("Unit (default times): ") or "times"

            new_h = tracker.create_habit(name=name, description=desc, category=cat, target_count=target, unit=unit)
            print_rich(f"[green]✓ Created habit '{new_h['name']}' (ID: {new_h['id']})[/green]")

        elif cmd in ("e", "edit"):
            if len(parts) < 2:
                print("Usage: edit <id>")
                continue
            try:
                hid = int(parts[1])
                h = tracker.get_habit(hid)
                if not h:
                    print_rich("[red]Habit not found[/red]")
                    continue

                name = Prompt.ask(f"Name", default=h["name"]) if RICH_AVAILABLE else (input(f"Name [{h['name']}]: ") or h["name"])
                desc = Prompt.ask(f"Description", default=h["description"]) if RICH_AVAILABLE else (input(f"Description [{h['description']}]: ") or h["description"])
                cat = Prompt.ask(f"Category", default=h["category"]) if RICH_AVAILABLE else (input(f"Category [{h['category']}]: ") or h["category"])
                target = IntPrompt.ask(f"Target", default=h["target_count"]) if RICH_AVAILABLE else int(input(f"Target [{h['target_count']}]: ") or h["target_count"])

                tracker.update_habit(hid, {"name": name, "description": desc, "category": cat, "target_count": target})
                print_rich("[green]✓ Habit updated![/green]")
            except Exception as e:
                print_rich(f"[red]Error: {e}[/red]")

        elif cmd in ("d", "delete"):
            if len(parts) < 2:
                print("Usage: delete <id>")
                continue
            try:
                hid = int(parts[1])
                confirm = Confirm.ask(f"Permanently delete habit ID {hid}?") if RICH_AVAILABLE else (input(f"Delete ID {hid}? (y/n): ").lower() == 'y')
                if confirm:
                    tracker.delete_habit(hid)
                    print_rich("[green]✓ Habit deleted.[/green]")
            except Exception as e:
                print_rich(f"[red]Error: {e}[/red]")

        elif cmd in ("s", "stats"):
            stats = tracker.get_weekly_statistics()
            display_stats(stats)
            if RICH_AVAILABLE:
                Prompt.ask("\nPress Enter to return")
            else:
                input("\nPress Enter to return")

        elif cmd in ("b", "backup"):
            path = Prompt.ask("Export file path", default="habits_backup.json") if RICH_AVAILABLE else (input("Export file [habits_backup.json]: ") or "habits_backup.json")
            data = export_to_json()
            with open(path, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2)
            print_rich(f"[green]✓ Backup exported to {path}[/green]")

def main():
    parser = argparse.ArgumentParser(description="HabitPulse - Daily Habit & Productivity Tracker CLI")
    subparsers = parser.add_subparsers(dest="command", help="Command to run")

    # List
    p_list = subparsers.add_parser("list", help="List all habits and streaks")
    p_list.add_argument("--date", help="Specific date (YYYY-MM-DD)", default=None)

    # Check
    p_check = subparsers.add_parser("check", help="Mark a habit as complete")
    p_check.add_argument("id", type=int, help="Habit ID")
    p_check.add_argument("--date", help="Date to complete (YYYY-MM-DD)", default=None)

    # Uncheck
    p_uncheck = subparsers.add_parser("uncheck", help="Mark a habit as incomplete")
    p_uncheck.add_argument("id", type=int, help="Habit ID")
    p_uncheck.add_argument("--date", help="Date (YYYY-MM-DD)", default=None)

    # Add
    p_add = subparsers.add_parser("add", help="Add a new habit")
    p_add.add_argument("name", help="Habit name")
    p_add.add_argument("--category", default="General", help="Category")
    p_add.add_argument("--target", type=int, default=1, help="Daily target")
    p_add.add_argument("--unit", default="times", help="Unit of measurement")

    # Delete
    p_del = subparsers.add_parser("delete", help="Delete a habit")
    p_del.add_argument("id", type=int, help="Habit ID")

    # Stats
    p_stats = subparsers.add_parser("stats", help="Show weekly statistics and streaks")
    p_stats.add_argument("--date", help="Ending date for weekly window", default=None)

    # Export
    p_export = subparsers.add_parser("export", help="Export habits to JSON")
    p_export.add_argument("--output", default="habits_backup.json", help="Output file path")

    # Import
    p_import = subparsers.add_parser("import", help="Import habits from JSON")
    p_import.add_argument("file", help="Input JSON file")

    args = parser.parse_args()

    init_db()
    tracker.seed_sample_habits()

    if not args.command:
        # Launch interactive mode if no arguments provided
        interactive_loop()
        return

    if args.command == "list":
        habits = tracker.list_habits(target_date=args.date)
        display_habits_table(habits, target_date=args.date)

    elif args.command == "check":
        h = tracker.toggle_habit_completion(args.id, log_date=args.date)
        print(f"Habit '{h['name']}' status updated: completed={h['completed_today']}, streak={h['current_streak']} days.")

    elif args.command == "uncheck":
        h = tracker.log_habit_completion(args.id, log_date=args.date, completed=False, count=0)
        print(f"Habit '{h['name']}' marked incomplete.")

    elif args.command == "add":
        h = tracker.create_habit(name=args.name, category=args.category, target_count=args.target, unit=args.unit)
        print(f"Habit created: ID {h['id']} - {h['name']}")

    elif args.command == "delete":
        ok = tracker.delete_habit(args.id)
        if ok:
            print(f"Habit ID {args.id} deleted successfully.")
        else:
            print(f"Habit ID {args.id} not found.")

    elif args.command == "stats":
        stats = tracker.get_weekly_statistics(target_date=args.date)
        display_stats(stats)

    elif args.command == "export":
        data = export_to_json()
        with open(args.output, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
        print(f"Exported data to {args.output}")

    elif args.command == "import":
        with open(args.file, "r", encoding="utf-8") as f:
            data = json.load(f)
        import_from_json(data)
        print(f"Imported habits and logs from {args.file}")

if __name__ == "__main__":
    main()
