import sqlite3
import tempfile
import threading
import unittest
from datetime import date, timedelta
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen
from urllib.error import HTTPError
from app import initialize, change, render, server


class Study(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.day = date(2026,12,30)
        initialize(self.db, self.day)
        self.card = dict(action="add", topic="Code", question="What is <em>?", answer="Emphasis")

    def test_repeat_seed(self):
        initialize(self.db, self.day)
        self.assertIn("5 due now", render(self.db, self.day))

    def test_escaped_text(self):
        change(self.db, self.card, self.day)
        html = render(self.db, self.day, values=self.card)
        self.assertIn("6 due now", html)
        self.assertIn("&lt;em&gt;", html)
        self.assertNotIn("<em>", html)

    def test_duplicate(self):
        change(self.db, self.card, self.day)
        with self.assertRaisesRegex(ValueError, "already exists"):
            change(self.db, dict(self.card,question=" WHAT IS <EM>? "), self.day)

    def test_validation(self):
        for fields in [dict(topic="  "),dict(answer="a"*801),dict(question=""),dict(action="other")]:
            with self.assertRaises(ValueError):
                change(self.db, {**self.card,**fields}, self.day)

    def test_intervals(self):
        for days in (3,6,12,24,30,30):
            change(self.db, dict(action="known", id="1"), self.day)
            self.day += timedelta(days=days)
            self.assertEqual(self.db.execute("SELECT due FROM cards WHERE id=1").fetchone()[0],
                             self.day.isoformat())

    def test_empty_and_return(self):
        for key in range(1,6):
            change(self.db, dict(action="practice", id=str(key)), self.day)
        self.assertIn("All caught up", render(self.db,self.day))
        self.assertIn("5 due now", render(self.db,self.day+timedelta(days=1)))

    def test_stale(self):
        change(self.db, dict(action="known", id="1"), self.day)
        with self.assertRaises(ValueError):
            change(self.db, dict(action="practice", id="1"), self.day)

    def test_http(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)/"test.db"
            with server(path,0) as http:
                worker = threading.Thread(target=http.serve_forever,daemon=True)
                worker.start()
                url = "http://127.0.0.1:"+str(http.server_port)
                try:
                    with urlopen(url+"/style.css") as response:
                        self.assertEqual(response.headers.get_content_type(),"text/css")
                    with urlopen(url+"/",urlencode(self.card).encode()) as response:
                        self.assertIn(b"Card added.",response.read())
                    with urlopen(url+"/?added",b"action=practice&id=1") as response:
                        self.assertIn(b"Review saved.",response.read())
                    with self.assertRaises(HTTPError) as error:
                        urlopen(url+"/",b"action=add")
                    self.assertEqual(error.exception.code,422)
                    with self.assertRaises(HTTPError) as error:
                        urlopen(url+"/recall.sqlite3")
                    self.assertEqual(error.exception.code,404)
                finally:
                    http.shutdown()
                    worker.join()
            db = sqlite3.connect(path)
            self.assertEqual(db.execute("SELECT COUNT(*) FROM cards").fetchone()[0],6)
            db.close()


if __name__ == "__main__":
    unittest.main()
