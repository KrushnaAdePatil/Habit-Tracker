import sys
import os
import argparse
import webbrowser
import uvicorn

def main():
    parser = argparse.ArgumentParser(description="HabitPulse Launcher")
    parser.add_argument("--cli", action="store_true", help="Launch interactive CLI")
    parser.add_argument("--test", action="store_true", help="Run automated test suite")
    parser.add_argument("--port", type=int, default=8000, help="Port for web server (default: 8000)")
    parser.add_argument("--no-browser", action="store_true", help="Do not automatically open browser")
    args = parser.parse_args()

    if args.cli:
        import cli
        cli.interactive_loop()
        return

    if args.test:
        import unittest
        loader = unittest.TestLoader()
        suite = loader.discover("tests")
        runner = unittest.TextTestRunner(verbosity=2)
        result = runner.run(suite)
        sys.exit(0 if result.wasSuccessful() else 1)

    print("=" * 60)
    print("🔥 Starting HabitPulse Server...")
    print(f"👉 Web App URL: http://127.0.0.1:{args.port}")
    print(f"👉 API Docs:    http://127.0.0.1:{args.port}/docs")
    print("=" * 60)

    if not args.no_browser:
        try:
            webbrowser.open(f"http://127.0.0.1:{args.port}")
        except Exception:
            pass

    uvicorn.run("backend.app:app", host="127.0.0.1", port=args.port, reload=False)

if __name__ == "__main__":
    main()
