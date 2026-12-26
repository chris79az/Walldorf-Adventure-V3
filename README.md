> **Umgezogen (26.12.2026):** Dieses Repo gilt nicht mehr. Alles liegt im privaten Repo `chris79az/walldorf-adventure`.

# Walldorf Adventure V3

Ein Point-and-Click-Adventure für den Browser, mit dem Kinder ab 11 Jahren Englisch-Vokabeln üben. Es läuft auf dem iPhone in Safari und am Computer.

**Stand, offene Punkte und Nachweise:** nur in [Issue #1](https://github.com/chris79az/Walldorf-Adventure-V3/issues/1).

## Was es kann

- Drei Kapitel mit Rätseln, Gesprächen, Karte, Inventar und gestuften Hinweisen
- Vokabeln: Wortfragen im Spiel, „Kurz üben“ am Kapitelende, freiwilliges Üben nach Unit, Wörter aus Buchstaben legen
- Jeder tippt beim Start auf seinen Namen. XP, Wörter und Spielstand gelten auf jedem Gerät
- Elternbereich mit PIN: Lernstand ansehen, Namen verwalten, zurücksetzen, Passwortschutz schalten
- Geometrie-Editor im Browser und ein Prüfer, der jedes Kapitel selbst durchspielt

Neue Kapitel brauchen keine Änderung am Programm, nur zwei Dateien und Bilder.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `content/chapters/<id>` | Ein Kapitel: Geschichte, Geometrie, Bilder, Drehbuch, Notizen |
| `content/characters/<id>` | Figuren, in allen Kapiteln nutzbar |
| `content/start.json` | Welche Kapitel zum Spiel gehören und in welcher Reihenfolge |
| `packages/schema` | Datenformat, einzige Quelle für Typen und Prüfung |
| `packages/adventure-core` | Spielregeln und Lösungssuche |
| `packages/vocab-core` | Fragen, Lernkasten, XP |
| `packages/geometry` | Laufwege und Antippen |
| `packages/web-client` | Oberfläche, Editor, Abgleich |
| `packages/backend` | Server mit Datenbank, Passwort und Elternbereich |
| `packages/check`, `tools` | Prüfer und Werkzeuge |
| `tests` | Tests, nur mit erfundenen Daten |

`packages`, `tools` und `tests` kennen kein bestimmtes Kapitel. Ein Test achtet darauf.

## Loslegen

Node 24. Oberfläche, Figuren, Schulwörter und einige Bilder liegen im privaten ersten Repo und kommen erst beim Bauen dazu.

```sh
npm ci
npm run ui:import -- /pfad/zum/ersten-repo
node content/import.mjs /pfad/zum/ersten-repo
npm run ui:dev
```

Ohne Zugriff auf das erste Repo legt `node tools/ersatzbilder.mjs` graue Flächen an. Für `ui:dev`, `check` und `tippen` reicht das. `server` braucht die echten Bilder.

| Befehl | Zweck |
|---|---|
| `npm run ui:dev` | Spiel ohne Server, Editor unter `/editor.html` |
| `npm run server` | Ganzes Spiel mit Datenbank auf dem eigenen Rechner |
| `npm run check` | Typen, Tests und alle Kapitel prüfen |
| `npm run tippen` | Alle Kapitel mit echten Tipps durchspielen, dazu zwei Geräte und Elternbereich |
| `npm run spielen -- start <kapitel>` | Von Hand spielen, Tipp für Tipp mit Bild |

## Ein neues Kapitel

1. Drehbuch schreiben und mit den vorhandenen Bildern vergleichen
2. Christoph gibt Drehbuch und Probebilder frei
3. Kapiteldateien nach [KAPITEL_FORMAT.md](docs/KAPITEL_FORMAT.md) anlegen, Positionen im [Editor](docs/EDITOR.md) setzen
4. `npm run check`, dann von Hand wie ein Kind spielen
5. Kapitel in `content/start.json` eintragen

Den genauen Ablauf beschreibt „Vom Drehbuch zum Bau“ in [REQUIREMENTS.md](REQUIREMENTS.md).

## Texte

| Datei | Wofür |
|---|---|
| [AGENTS.md](AGENTS.md) | Arbeitsregeln und Freigaben. Zuerst lesen |
| [REQUIREMENTS.md](REQUIREMENTS.md) | Wie sich Spiel, Üben und Kapitel verhalten müssen |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Wie es gebaut ist, lokal einrichten, online stellen |
| [PROJECT_PLAN.md](PROJECT_PLAN.md) | Was fertig ist und was kommt |
| [docs/KAPITEL_FORMAT.md](docs/KAPITEL_FORMAT.md) | Anleitung für Kapitelautoren |
| [docs/EDITOR.md](docs/EDITOR.md) | Bedienung des Editors |
| [docs/BILDER.md](docs/BILDER.md) | Bildregeln |
| [docs/archiv](docs/archiv) | Erledigte Pläne, gelten nicht mehr |
