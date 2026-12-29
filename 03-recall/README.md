# Recall

A local flashcard deck for revising programming concepts. Five fictional examples cover Python, JavaScript, SQL, CSS and React. Python renders the HTML, handles form submissions and saves progress in SQLite. No package downloads, API keys or accounts are needed.

## Run

Use Python 3.10+ with SQLite support. From the repository root run

```sh
cd 03-recall
python app.py
```

Open [Recall on localhost](http://127.0.0.1:8000/). On Windows, replace python with py if needed. Press Ctrl+C to stop. This single-user learning app binds to loopback only. Keep it local.

## Study a card

1. Try answering the current question before opening **Reveal answer**.
2. Pick **Practice tomorrow** for a one-day interval. **Got it** starts at three days, then doubles the previous interval with a minimum of three days and a maximum of thirty.
3. Check **Coming up** for the next five scheduled cards. Dates use the server's local calendar. Progress shows the fraction scheduled for future days.
4. Add a topic, question and answer. New cards join the due queue. Blank, oversized or duplicate questions are rejected. Duplicate checks ignore surrounding spaces and ASCII case.

The generated recall.sqlite3 file stays beside app.py and is ignored by Git. Restarting preserves cards. To start fresh, stop the server and move the database to a backup location.

## Tests

Run `python -m unittest -v` in this folder. The eight tests use in-memory SQLite or a temporary database. They exercise validation, escaping, scheduling across year boundaries, stale submissions, queue completion, redirects, persistence and HTTP error responses.

Manual UI check: narrow the window to 360px, use Tab and Enter to reveal a card, review it and check the counter. Submit a blank topic and check the validation message. Browser layout has not been visually verified.

## Learning exercise

Add a **Hard** review option that schedules a card two days ahead. Write a test for a December 31 review due on January 2.

## AI assistance

ChatGPT generated the implementation, tests and documentation and ran the automated tests. The spaced review intervals are a simple practice rule.
