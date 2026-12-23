#!/usr/bin/env python3
"""Erzeugt events-rss.xml und events.ics aus events.json.

Läuft automatisch über .github/workflows/build-rss.yml, sobald events.json
gepusht wird. Den Feed kann ein Newsletter-Dienst (z. B. Brevo) lesen, die
Datei events.ics lässt sich in Handy- und Computerkalendern abonnieren.
"""
import json
import re
from datetime import date, datetime, timedelta, timezone
from email.utils import format_datetime
from html import escape
from pathlib import Path

SITE = "https://zugerhimmel.ch"
ROOT = Path(__file__).resolve().parent.parent
DAYS = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"]
ICS_DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"]
NTH = ["", "ersten", "zweiten", "dritten", "vierten"]


def d(s):
    return date.fromisoformat(s).strftime("%d.%m.%Y")


def when(ev):
    if ev.get("weekly") is not None:
        text = f"Jeden {DAYS[ev['weekly']]}"
    elif ev.get("monthly"):
        text = f"Jeden {NTH[ev['monthly']['week']]} {DAYS[ev['monthly']['day']]} im Monat"
    elif ev.get("dates"):
        text = ", ".join(d(x) for x in ev["dates"])
    else:
        text = d(ev["start"]) + (f" bis {d(ev['end'])}" if ev.get("end") else "")
    return ", ".join(x for x in (text, ev.get("time"), ev.get("place")) if x)


def rfc(s):
    return format_datetime(datetime.fromisoformat(s).replace(hour=8, tzinfo=timezone.utc))


def rss(events):
    items = "".join(f"""
    <item>
      <title>{escape(e['title'])}</title>
      <link>{escape(e.get('link') or SITE + '/veranstaltungen.html')}</link>
      <guid isPermaLink="false">{escape(e['id'])}</guid>
      <pubDate>{rfc(e['published'])}</pubDate>
      <description>{escape(when(e) + '. ' + e.get('summary', '') + (f" Veranstalter: {e['host']}." if e.get('host') else ''))}</description>
    </item>""" for e in sorted(events, key=lambda e: e["published"], reverse=True))
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>ZUGERHIMMEL – Anlässe</title>
    <link>{SITE}</link>
    <description>Neue Anlässe auf ZUGERHIMMEL</description>
    <language>de-CH</language>
    <lastBuildDate>{format_datetime(datetime.now(timezone.utc))}</lastBuildDate>{items}
  </channel>
</rss>
"""


# ---------- Kalender (iCalendar) ----------
def text(s):
    return s.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


def fold(line):
    """Zeilen auf höchstens 75 Bytes umbrechen, wie es der Standard verlangt."""
    out, cur = [], ""
    for ch in line:
        if len((cur + ch).encode()) > 73:
            out.append(cur)
            cur = " "
        cur += ch
    return "\r\n".join(out + [cur])


def first_day(ev):
    """Erster Termin eines wiederkehrenden Anlasses ab dem Datum der Veröffentlichung."""
    x = date.fromisoformat(ev["published"])
    while True:
        wd = (x.weekday() + 1) % 7
        if wd == ev.get("weekly") or (ev.get("monthly") and wd == ev["monthly"]["day"] and (x.day + 6) // 7 == ev["monthly"]["week"]):
            return x
        x += timedelta(days=1)


def ics(events):
    lines = """BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//ZUGERHIMMEL//Anlaesse//DE
X-WR-CALNAME:ZUGERHIMMEL
REFRESH-INTERVAL;VALUE=DURATION:P1D
BEGIN:VTIMEZONE
TZID:Europe/Zurich
BEGIN:DAYLIGHT
TZOFFSETFROM:+0100
TZOFFSETTO:+0200
DTSTART:19810329T020000
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU
END:DAYLIGHT
BEGIN:STANDARD
TZOFFSETFROM:+0200
TZOFFSETTO:+0100
DTSTART:19961027T030000
RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU
END:STANDARD
END:VTIMEZONE""".split("\n")
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    for e in events:
        rule = None
        if e.get("weekly") is not None:
            days, rule = [first_day(e)], f"FREQ=WEEKLY;BYDAY={ICS_DAYS[e['weekly']]}"
        elif e.get("monthly"):
            days, rule = [first_day(e)], f"FREQ=MONTHLY;BYDAY={e['monthly']['week']}{ICS_DAYS[e['monthly']['day']]}"
        else:
            days = [date.fromisoformat(x) for x in e.get("dates") or [e["start"]]]
        times = [h.zfill(2) + m + "00" for h, m in re.findall(r"(\d{1,2})\.(\d\d)", e.get("time", ""))]
        for x in days:
            day = x.strftime("%Y%m%d")
            lines += ["BEGIN:VEVENT", f"UID:{e['id']}-{day}@zugerhimmel.ch", f"DTSTAMP:{stamp}"]
            if times:
                lines.append(f"DTSTART;TZID=Europe/Zurich:{day}T{times[0]}")
                if len(times) > 1:
                    lines.append(f"DTEND;TZID=Europe/Zurich:{day}T{times[1]}")
                lines += [f"EXDATE;TZID=Europe/Zurich:{q.replace('-', '')}T{times[0]}" for q in e.get("except", [])]
            else:
                last = date.fromisoformat(e.get("end") or x.isoformat()) + timedelta(days=1)
                lines += [f"DTSTART;VALUE=DATE:{day}", f"DTEND;VALUE=DATE:{last:%Y%m%d}"]
            if rule:
                lines.append("RRULE:" + rule)
            lines += ["SUMMARY:" + text(e["title"]), "DESCRIPTION:" + text(e.get("summary", "") + (f"\nVeranstalter: {e['host']}" if e.get("host") else ""))]
            if e.get("place"):
                lines.append("LOCATION:" + text(e["place"]))
            if e.get("link"):
                lines.append("URL:" + e["link"])
            lines.append("END:VEVENT")
    return "\r\n".join(fold(x) for x in lines + ["END:VCALENDAR"]) + "\r\n"


def main():
    events = json.loads((ROOT / "events.json").read_text(encoding="utf-8"))
    (ROOT / "events-rss.xml").write_text(rss(events), encoding="utf-8")
    (ROOT / "events.ics").write_bytes(ics(events).encode("utf-8"))
    print(f"events-rss.xml und events.ics geschrieben mit {len(events)} Anlässen.")


if __name__ == "__main__":
    main()
