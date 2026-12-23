# ZUGERHIMMEL Website

Statische Website für GitHub Pages, ohne Build-Tool.

| Datei | Inhalt |
|---|---|
| `index.html` | Startseite mit Kontaktformular |
| `fragen.html` | Fragen zum Glauben, Wege weiter |
| `veranstaltungen.html` | Kalender, Liste und Rückblick |
| `unternehmer.html` | Betriebe und Bedingungen |
| `vernetzen.html` | Gemeinden, Gebet, Projekte, Unternehmer |
| `impressum.html`, `datenschutz.html`, `danke.html`, `404.html` | Rechtliches und Hilfsseiten |
| `events.json` | **Hier Anlässe eintragen** |
| `unternehmer.json` | **Hier Betriebe eintragen** |
| `css/style.css`, `js/main.js` | Gestaltung und Funktionen |
| `events-rss.xml`, `events.ics` | Feed und abonnierbarer Kalender, von der GitHub Action erzeugt |

Kopf- und Fusszeile stehen in jeder HTML-Datei. Änderungen am Menü also überall nachführen.

## Lokal ansehen
Nicht per Doppelklick öffnen, sonst laden die Anlässe nicht. Stattdessen im Projektordner:

    python3 -m http.server 8000

und im Browser http://localhost:8000 öffnen.

## Anlass eintragen
Neuen Block in `events.json` ergänzen, committen, pushen. Vergangene Anlässe wandern von selbst in den Rückblick.

    {
      "id": "eindeutiger-name-2027",
      "title": "Titel",
      "category": "Gemeinschaft",
      "published": "2027-01-15",
      "start": "2027-02-20",
      "time": "19.00 Uhr",
      "place": "Ort",
      "host": "Veranstalter",
      "summary": "Ein bis zwei Sätze.",
      "link": "https://…",
      "linkLabel": "Mehr dazu",
      "image": "assets/flyer.png"
    }

Für das Datum genau eine Variante verwenden:
- `"start"` – ein Tag, mit zusätzlichem `"end"` mehrere Tage
- `"dates": ["2027-01-22", "2027-02-26"]` – mehrere Einzeltermine
- `"weekly": 1` – jede Woche (0 = Sonntag, 1 = Montag … 6 = Samstag)
- `"monthly": {"week": 1, "day": 2}` – jeden ersten Dienstag im Monat

Mit `"except": ["2027-01-11"]` fällt ein einzelner Termin aus.

`time`, `place`, `host`, `link`, `linkLabel` und `image` sind freiwillig. Neue Kategorien erscheinen automatisch im Filter.

## Unternehmer eintragen
In `unternehmer.json`. Sobald ein Eintrag da ist, verschwindet das Beispiel. `satz`, `link` und `bild` sind freiwillig.

    [
      {
        "firma": "Firmenname",
        "name": "Vorname Name",
        "branche": "Branche",
        "ort": "Ort",
        "satz": "Was mich bei der Arbeit trägt.",
        "link": "https://…",
        "bild": "assets/logo.png"
      }
    ]

## Vor dem Start
1. Mailbox `kontakt@zugerhimmel.ch` einrichten.
2. Formular einmal testen. FormSubmit schickt eine Bestätigungsmail an diese Adresse, dort aktivieren.
3. DNS von zugerhimmel.ch auf GitHub Pages umstellen.
4. In GitHub unter Settings → Pages die Domain `zugerhimmel.ch` eintragen (erstellt die Datei `CNAME`) und «Enforce HTTPS» einschalten.

## Sicherheit
- Zwei-Faktor-Anmeldung für GitHub, Domain-Anbieter und Mailbox einschalten.
- Vor der DNS-Umstellung die Domain in den persönlichen GitHub-Einstellungen unter «Pages» bestätigen. Den TXT-Eintrag danach stehen lassen und keinen Wildcard-Eintrag (`*.zugerhimmel.ch`) setzen.
- Die Formulare verwenden den FormSubmit-Code statt der Mailadresse. Er gehört zu kontakt@zugerhimmel.ch. Nach der DNS-Umstellung muss das Formular auf zugerhimmel.ch einmal neu bestätigt werden (Mail «Activate FormSubmit»).
- Jede Seite enthält eine Content-Security-Policy. Sie erlaubt nur eigene Dateien. Wer einen neuen Dienst einbindet (z. B. Brevo), muss dessen Adresse dort ergänzen, für Formulare bei `form-action`. Attribute wie `style="…"` und `onclick="…"` sind blockiert.
- Keine Passwörter, Schlüssel oder Mailadressen von Abonnenten ins Repo legen, es ist öffentlich.

## Newsletter
Anmeldungen kommen vorerst als E-Mail an kontakt@zugerhimmel.ch. So stellst du auf Brevo um:
1. In Brevo eine Liste und ein Anmeldeformular mit Double-Opt-in erstellen.
2. In `index.html` und `veranstaltungen.html` beim Newsletter-Formular die `action` durch die Brevo-Adresse ersetzen, das E-Mail-Feld in `EMAIL` umbenennen und die drei Felder mit `_` am Anfang entfernen.
3. Die Brevo-Adresse auf beiden Seiten in der Content-Security-Policy bei `form-action` ergänzen.
4. In `datenschutz.html` im Abschnitt «Newsletter» FormSubmit durch Brevo ersetzen.
5. Bisherige Adressen in Brevo importieren.
