"""Recall: a local, single-user study deck."""
from contextlib import closing
from datetime import date, timedelta
from html import escape
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import sqlite3
from urllib.parse import parse_qs

ROOT = Path(__file__).resolve().parent
DB = ROOT / "recall.sqlite3"
SEEDS = [
    ("Python", "What does a[1:4] return?", "Items at positions 1, 2 and 3, if present. The stop index is excluded."),
    ("JavaScript", "What does a closure remember?", "It keeps access to bindings from its surrounding lexical scope."),
    ("SQL", "How do you count rows in a table?", "SELECT COUNT(*) FROM books;"),
    ("CSS", "How can a grid give two columns equal space?", "Use display: grid and grid-template-columns: repeat(2, minmax(0, 1fr))."),
    ("React", "Why give list items stable keys?", "Keys help React match items between renders, even after reordering."),
]


def initialize(db, today):
    db.execute("""CREATE TABLE IF NOT EXISTS cards (
        id INTEGER PRIMARY KEY, topic TEXT NOT NULL, question TEXT UNIQUE COLLATE NOCASE,
        answer TEXT NOT NULL, due TEXT NOT NULL, gap INTEGER DEFAULT 0)""")
    if not db.execute("SELECT 1 FROM cards LIMIT 1").fetchone():
        db.executemany("INSERT INTO cards(topic, question, answer, due) VALUES (?,?,?,?)",
                       [(*seed, today.isoformat()) for seed in SEEDS])
    db.commit()


def change(db, values, today):
    if values.get("action") == "add":
        fields = []
        for name, limit in (("topic", 35), ("question", 180), ("answer", 800)):
            value = values.get(name, "").strip()
            if not 1 <= len(value) <= limit or "\x00" in value:
                raise ValueError(f"Enter a {name} of 1 to {limit} characters.")
            fields.append(value)
        try:
            db.execute("INSERT INTO cards(topic,question,answer,due) VALUES(?,?,?,?)",
                       (*fields, today.isoformat()))
        except sqlite3.IntegrityError:
            raise ValueError("That question already exists.") from None
        return "added"
    if values.get("action") not in ("practice", "known"):
        raise ValueError("Choose a review option.")
    key = values.get("id", "")
    if not key.isascii() or not key.isdigit() or len(key) > 18:
        raise ValueError("Invalid card number.")
    row = db.execute("SELECT gap FROM cards WHERE id=? AND due<=?", (key, today.isoformat())).fetchone()
    if row is None:
        raise ValueError("This card is no longer due. Refresh the deck.")
    gap = 1 if values["action"] == "practice" else min(30, max(3, row[0]*2))
    db.execute("UPDATE cards SET gap=?, due=? WHERE id=?",
               (gap, (today+timedelta(days=gap)).isoformat(), key))
    return "reviewed"


def render(db, today, message="", error=False, values=None):
    values = values or {}
    total, due, nearest = db.execute(
        "SELECT COUNT(*), SUM(due<=?), MIN(due) FROM cards", (today.isoformat(),)).fetchone()
    row = db.execute("""SELECT id,topic,question,answer,gap FROM cards
        WHERE due<=? ORDER BY due,id LIMIT 1""", (today.isoformat(),)).fetchone()
    if row:
        key, topic, question, answer, gap = row
        days = min(30, max(3, gap*2))
        panel = f"""<small>{escape(topic)}</small><h2>{escape(question)}</h2>
        <details><summary>Reveal answer</summary><p>{escape(answer)}</p>
        <form method="post"><input type="hidden" name="id" value="{key}">
        <button name="action" value="practice">Practice tomorrow</button>
        <button name="action" value="known">Got it · {days} days</button></form></details>"""
    else:
        panel = f"<small>All caught up</small><h2>Next review on {nearest}</h2><p>Add a question to keep studying.</p>"
    recent = db.execute("SELECT question,due FROM cards WHERE due>? ORDER BY due,id LIMIT 5",
                        (today.isoformat(),)).fetchall()
    upcoming = "".join(f"<li>{escape(q)} <time>{d}</time></li>" for q,d in recent)
    def field(name):
        return escape(values.get(name, ""))
    return f"""<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Recall · Study deck</title><link rel="stylesheet" href="/style.css">
    <header><strong>◈ Recall</strong><span>Local study deck</span></header>
    <main><h1>Today's review</h1>
    <div class="stats"><b>{due} due now</b><span>{total-due} scheduled · {total} cards</span></div>
    <progress aria-label="Cards scheduled for later" max="{total}" value="{total-due}"></progress>
    <div role="{'alert' if error else 'status'}">{escape(message)}</div>
    <div class="layout"><div><article>{panel}</article>
    <h2>Coming up</h2><ul>{upcoming or '<li>Reviewed cards will appear here.</li>'}</ul></div>
    <aside><h2>New card</h2><form method="post">
    <label>Topic<input name="topic" required maxlength="35" placeholder="Python" value="{field('topic')}"></label>
    <label>Question<textarea name="question" required maxlength="180" rows="2">{field('question')}</textarea></label>
    <label>Answer<textarea name="answer" required maxlength="800" rows="4">{field('answer')}</textarea></label>
    <button name="action" value="add">+ Add to deck</button></form></aside></div>
    <footer>Stored in SQLite on this device · Dates follow your local clock</footer></main></html>"""


class Handler(BaseHTTPRequestHandler):
    def send(self, code, body, mime="text/html"):
        payload = body.encode()
        self.send_response(code)
        self.send_header("Content-Type", mime+"; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", "default-src 'self'; form-action 'self'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        if self.path == "/style.css":
            return self.send(200, (ROOT/"style.css").read_text(encoding="utf8"), "text/css")
        messages = {"/": "", "/?added": "Card added.", "/?reviewed": "Review saved."}
        if self.path not in messages:
            return self.send_error(404)
        with closing(sqlite3.connect(self.server.db)) as db:
            self.send(200, render(db, date.today(), messages[self.path]))

    def do_POST(self):
        if self.path not in ("/", "/?added", "/?reviewed"):
            return self.send_error(404)
        if self.headers.get("Sec-Fetch-Site") == "cross-site":
            return self.send_error(403)
        if self.headers.get_content_type() != "application/x-www-form-urlencoded":
            return self.send_error(415)
        length = self.headers.get("Content-Length", "")
        if not length.isascii() or not length.isdigit() or len(length)>5 or int(length)>16000:
            return self.send_error(413)
        raw = self.rfile.read(int(length)).decode("utf8", "replace")
        data = {k:v[0] for k,v in parse_qs(raw).items()}
        today = date.today()
        with closing(sqlite3.connect(self.server.db)) as db:
            try:
                with db:
                    outcome = change(db, data, today)
            except ValueError as exc:
                return self.send(422, render(db, today, str(exc), True, data))
        self.send_response(303)
        self.send_header("Location", "/?"+outcome)
        self.end_headers()


def server(path=DB, port=8000):
    with closing(sqlite3.connect(path)) as db:
        initialize(db, date.today())
    http = HTTPServer(("127.0.0.1", port), Handler)
    http.db = path
    return http


if __name__ == "__main__":
    with server() as http:
        print("Recall running at http://127.0.0.1:8000/")
        http.serve_forever()
