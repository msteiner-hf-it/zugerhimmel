#!/usr/bin/env python3
"""
Erzeugt events-rss.xml aus events.json.
Wird automatisch von der GitHub Action .github/workflows/build-rss.yml ausgeführt,
sobald events.json im Repo geändert und gepusht wird.

Ein Newsletter-Dienst (z. B. Brevo) kann events-rss.xml als RSS-Quelle abonnieren
und verschickt dann automatisch eine E-Mail an alle Abonnenten, sobald ein neuer
Eintrag im Feed erscheint.
"""
import json
import sys
from datetime import datetime, timezone
from email.utils import format_datetime
from html import escape
from pathlib import Path

SITE_URL = "https://zugerhimmel.ch"

def load_events(path: Path):
    with path.open(encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, list):
        raise ValueError("events.json muss eine Liste von Objekten sein")
    return data

def parse_date(value: str) -> datetime:
    dt = datetime.fromisoformat(value)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt

def build_rss(events):
    items = []
    for ev in events:
        title = escape(ev.get("title", "Veranstaltung"))
        summary = escape(ev.get("summary", ""))
        link = ev.get("link") or SITE_URL
        if not link.startswith("http"):
            link = f"{SITE_URL}/{link.lstrip('/')}"
        guid = ev.get("id", link)
        pub_date = format_datetime(parse_date(ev["date"])) if ev.get("date") else ""
        items.append(f"""    <item>
      <title>{title}</title>
      <link>{escape(link)}</link>
      <guid isPermaLink="false">{escape(guid)}</guid>
      <pubDate>{pub_date}</pubDate>
      <description>{summary}</description>
    </item>""")

    items_xml = "\n".join(items)
    now = format_datetime(datetime.now(timezone.utc))
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>ZUGERHIMMEL – Veranstaltungen</title>
    <link>{SITE_URL}</link>
    <description>Aktuelle Veranstaltungen und Anlässe von ZUGERHIMMEL</description>
    <lastBuildDate>{now}</lastBuildDate>
    <language>de-CH</language>
{items_xml}
  </channel>
</rss>
"""

def main():
    root = Path(__file__).resolve().parent.parent
    events_path = root / "events.json"
    output_path = root / "events-rss.xml"

    events = load_events(events_path)
    # Neueste zuerst im Feed, damit Newsletter-Dienste den neusten Eintrag oben sehen
    events_sorted = sorted(events, key=lambda e: e.get("date", ""), reverse=True)
    rss = build_rss(events_sorted)
    output_path.write_text(rss, encoding="utf-8")
    print(f"events-rss.xml geschrieben mit {len(events)} Einträgen.")

if __name__ == "__main__":
    sys.exit(main())
