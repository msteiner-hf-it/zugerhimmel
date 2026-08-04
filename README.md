# ZUGERHIMMEL Website

Statische Website, kein Build-Tool nötig (kein npm/Webpack).

## Dateien
- `index.html` – Startseite
- `impressum.html`, `datenschutz.html` – rechtliche Seiten
- `events.json` – zentrale Liste aller Veranstaltungen (hier neue Anlässe eintragen)
- `events-rss.xml` – automatisch generierter RSS-Feed (für Newsletter-Automatisierung, siehe unten)
- `assets/` – Bilder
- `scripts/build_rss.py` – erzeugt events-rss.xml aus events.json
- `.github/workflows/build-rss.yml` – GitHub Action, baut events-rss.xml automatisch bei jedem Push
- `CNAME` – für die eigene Domain zugerhimmel.ch via GitHub Pages

## Neue Veranstaltung hinzufügen
1. Neuen Eintrag in `events.json` ergänzen
2. Bild ggf. in `assets/` ablegen
3. Committen & pushen – RSS-Feed wird automatisch aktualisiert
