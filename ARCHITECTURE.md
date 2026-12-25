# Architektur

Beschreibt, wie das Spiel heute gebaut ist. Verhalten und Regeln stehen in [REQUIREMENTS.md](REQUIREMENTS.md), das Format für Autoren in [KAPITEL_FORMAT.md](docs/KAPITEL_FORMAT.md).

## Module

| Bereich | Aufgabe |
|---|---|
| `packages/schema` | Zod-Definition der Kapiteldateien, einzige gepflegte Quelle. Daraus entstehen Typen und `chapter.schema.json`. `v2.ts` ist das Format der Autoren, `assemble` prüft beide Dateien gemeinsam und erzeugt daraus das Laufzeitmodell in `index.ts`. |
| `packages/adventure-core` | Spielregeln in reinem TypeScript. Kein DOM, kein Netz, kein Zufall, keine Uhr. Gleiche Eingabe, gleiches Ergebnis. `input.ts` übersetzt „Benutzen“ in den gemeinten Befehl, `solver.ts` sucht Lösungen und Sackgassen. |
| `packages/vocab-core` | Wählt Wörter, stellt Fragen, bewertet, führt Lernkasten und XP. Uhr und Zufall kommen von außen. Verändert nie den Abenteuerstand. |
| `packages/geometry` | `path.ts` sucht Laufwege um Hindernisse, `tap.ts` entscheidet, welches Ziel ein Finger meint. Spiel und Prüfer nutzen dieselben Funktionen. |
| `packages/web-client` | Vite, HTML, CSS, SVG. `start.ts` Name und neuester Stand, `app.ts` Bedienung, `scene.ts` Zeichnung, `load.ts` Kapitel finden, `store.ts` Speichern auf dem Gerät, `sync.ts` Abgleich, `editor.ts` Geometrie-Editor. |
| `packages/backend` | Cloudflare Worker mit D1. `gate.ts` Zugang, `api.ts` Abgleich, `parents.ts` Elternbereich, `html.ts` Seiten und Prüfwerte, `db.ts` Tabellen. `index.ts` exportiert nur den Server, mehr erlaubt Cloudflare dort nicht. |
| `packages/check` | Prüfer: Aufbau, Bilder, Testspieler, Pflichttexte, Speichern, Lösungswege, Hinweise. Daten hinein, Bericht heraus. |
| `packages/editor` | Rechenteil des Editors. Schreibt nur `scene_geometry.json`. |
| `tools` | Befehle für Prüfung, Durchgang als Kind, lokalen Server und Testläufe |

Kein Modul kennt ein bestimmtes Kapitel. Ein Test sucht alle Kapitel-IDs in `packages`, `tools` und `tests`. Engine-Tests nutzen nur erfundene Daten in `tests/fixtures`, Tests eines Kapitels liegen in `content/chapters/<id>/tests`.

## Kapiteldateien

| Datei | Verantwortung |
|---|---|
| `chapter_logic.json` | Szenen, Objekte, Regeln, Dialoge, Hinweise, Zustände, Karte, Wörter, Abschluss |
| `scene_geometry.json` | Laufflächen, Hindernisse, Perspektive, Verdeckung, Positionen, Größen, Trefferflächen, Standpunkte je Zustand |
| `bilder.json` | Welche Bilder beim Bauen aus dem ersten Repo kommen |

Jede Eigenschaft steht in genau einer Datei, feste IDs verbinden sie. Eine Textänderung verändert nie eine Position. `content/start.json` nennt die Kapitel des Spiels in ihrer Reihenfolge. Kapitel außerhalb der Liste öffnet nur `?kapitel=<id>`.

## Spielregeln

- **Regeln.** Alles in `requires` muss gesetzt sein, alles in `unless` fehlen, alles in `inInventory` im Inventar liegen. Die erste vollständig passende Regel gewinnt, spezielle Fälle stehen vor allgemeinen.
- **Benutzen** gilt in beiden Reihenfolgen, **Geben** ist gerichtet.
- **Gegenstände** haben genau einen Ort: Szene, Inventar, Figur oder verbraucht. Darstellung und aktive Ziele leiten sich daraus ab.
- **Befehl.** `resolveCommand(state, chapter, command)` liefert Folgezustand und Ereignisse. Eine Ablehnung ändert nichts und nennt einen Grund. Ein offener Dialog nimmt nur Antwort oder Abbruch an.
- **Laufen** ist reine Darstellung. Regeln und Spielstand kennen nur die festen Standpunkte.
- **Spielstand.** `save` und `restore` prüfen Fassung, Kapitel, Raum, Objektorte, Zustände, Dialog und Zugnummer. Unbekannte Fassungen werden abgelehnt, nie still zurückgesetzt.

**Lösungssuche.** Der Solver führt mit denselben Regeln alle Aktionen aus und fasst gleiche Zustände zusammen. Vom Abschluss rückwärts findet er jeden Zustand ohne Weg zum Ziel. Erreicht die Suche ihr Limit, gilt das Kapitel als nicht geprüft. Der Suchschlüssel lässt nur die Zugnummer weg. Eine Regel, die von Zeit oder Zügen abhängt, müsste ihn erweitern.

## Oberfläche

- **Geometrie.** Koordinaten sind Bildpunkte des Hintergrunds. `perspective` nennt für zwei Höhen die Bildpunkte je Zentimeter. Hinter Teilen aus `foreground` verschwindet eine Figur, sobald ihr Fußpunkt über `base` liegt.
- **Zustände.** Die Logik legt mit `when` fest, wann ein Zustand gilt. Bild, Trefferfläche und Zeichen wechseln gemeinsam.
- **Laden.** Eine Szene erscheint erst, wenn ihre Bilder da sind, höchstens nach 30 Sekunden, mit drei Versuchen je Bild. Die übrigen Räume laden im Hintergrund.
- **Kurze Sperren** (`hush`) verhindern, dass ein Doppeltipp eine neue Frage beantwortet.
- **Safari.** An `append`, `prepend`, `replaceChildren`, `before` und `after` nur DOM-Knoten übergeben.

## Speichern auf dem Gerät

Gespielt wird immer mit dem Stand im Browser. Mit Namen endet jeder Schlüssel auf `@<Kennung>`.

| Schlüssel | Inhalt |
|---|---|
| `walldorf.v3.<kapitel>` | Abenteuerstand, nach jedem gültigen Zug |
| `walldorf.v3-lernen` | XP, Lernkasten, gewählte Unit, offene Fragen |
| `walldorf.v3-zuletzt` | Zuletzt gespieltes Kapitel |
| `walldorf.v3-abgleich` | Was der Server noch nicht hat |
| `walldorf.v3-woerter`, `-wer`, `-geraet` | Schulwörter, gewählter Name, Kennung des Geräts |

- Ändert sich ein Kapitel, übernimmt `store.ts` ältere Stände nach den Angaben in `previous`. Passt ein Stand zu keiner bekannten Fassung, bleibt er liegen, und das neue Spiel wird nicht gespeichert.
- **Wort legen:** Eine Frage trägt das freiwillige Feld `letters` mit den gemischten Buchstaben. Fehlt es, stehen drei Antworten da.

## Server

### Abgleich
`sync.ts` spricht nur mit `POST /api/stand`: nach jeder Änderung, beim Weglegen, beim Zurückkommen und sobald wieder Netz da ist. Fällt das Netz aus, läuft das Spiel weiter. Zum Starten braucht es Internet.

| Tabelle | Inhalt |
|---|---|
| `players` | Kennung, Name, gewählte Unit |
| `words` | Schulwörter, für alle gleich |
| `answers` | Jede Antwort mit eindeutiger Nummer vom Gerät |
| `saves` | Je Kind und Kapitel Abenteuerstand und Fassung |
| `resets` | Wie oft Eltern zurückgesetzt haben |
| `meta` | Prüfwerte von Passwort und PIN, Schalter, Fassungen |

- **Antworten** nimmt der Server je Nummer nur einmal an. `replay` rechnet XP und Lernkasten immer aus allen Antworten. Sie stehen nirgends extra und können nicht auseinanderlaufen.
- **Spielstände** nimmt er nur an, wenn sie auf der letzten Fassung aufbauen oder diese vom selben Gerät kam. Sonst fragt das Spiel, welcher Stand gelten soll.
- **Zurücksetzen** zählt in `resets` hoch. Ein Gerät mit älterer Zahl verwirft seinen Rest, statt ihn wieder hochzuladen.
- **Schulwörter** gehen beim Bauen als `schulwoerter.json` mit, der Server gleicht `words` damit ab. Wörter aus anderer Quelle (`source`) bleiben unberührt.
- **Tabellen** legt der Server beim ersten Aufruf selbst an. Neue Fassungen kommen in `db.ts` unten dazu.

### Zugang
- Ein gemeinsames Passwort je Gerät, gespeichert nur als gesalzener Prüfwert. Ein neues Passwort meldet alle Geräte ab. Nach 20 falschen Versuchen zehn Minuten Pause.
- **Schalter:** Steht `ohne-passwort` = `ja` in `meta`, ist das Spiel für alle mit dem Link offen. Umgeschaltet wird im Elternbereich.
- **Neues Passwort ohne Elternbereich:** einen zufälligen Code in `meta` unter `einrichten` ablegen und `/einrichten?code=…` öffnen. Der Code gilt einmal.

### Elternbereich
`/eltern`, im Spiel unter Einstellungen → „Für Eltern“. Reine Formulare ohne Skripte.
- Die PIN hat sechs Ziffern. Festlegen kann sie nur, wer das Passwort des Spiels kennt. Fünf falsche Versuche: zehn Minuten Pause. Nach 15 Minuten ohne Eingabe ist wieder zu.
- **PIN vergessen:** Eintrag `pin` in `meta` löschen.

## Lokal einrichten

Befehle stehen in der [README](README.md). Gebraucht wird ein Checkout des privaten Repos `chris79az/walldorf-adventure` am Stand `b684803ff83108ba20eab53f53dc22f587377bac`, nur lesend. Daraus kommen Oberfläche, Schrift, Figuren, Schulwörter und die Bilder aus `bilder.json`. Nichts davon wird eingecheckt, `.gitignore` achtet darauf.

`content/schulwoerter-korrektur.json` macht mehrdeutige Einträge eindeutig und lässt Wörter weg, die auf Deutsch fast gleich sind. Von 445 Wörtern der Liste sind 410 im Spiel.

## Prüfen

- `npm run check` prüft Typen, Tests und alle Kapitel. Berichte liegen in `dist/pruefbericht`.
- `npm run tippen` spielt mit echten Tipps: `tippen.spec.ts` jedes Kapitel, `geraete.spec.ts` das ganze Spiel mit Server auf zwei Geräten, ohne Netz und im Elternbereich.
- GitHub führt beides bei jedem Push auf `claude/**` und bei jedem PR nach `main` aus. Private Bilder ersetzt dort `tools/ersatzbilder.mjs`.

## Online stellen

- Cloudflare-Worker `walldorf-abenteuer` mit gleichnamiger D1-Datenbank, Speicherort EU. Namen und Lernstände stehen nur dort.
- Gebaut wird bei Cloudflare (Workers Builds) mit einem Auslöser von Hand. Er wird mit einem festen Commit des ersten Repos gestartet (der Zweigname `deploy/abenteuer-manuell` existiert dort nicht), klont `claude/03a-engine` dazu, importiert die Bilder, führt `npm run check` aus und stellt nur bei Erfolg online.
- Der Bau erreicht nur dieses Repo und das erste. Bilder aus dem Material-Repo müssen deshalb hier liegen, siehe [BILDER.md](docs/BILDER.md).
- Konfiguration in `tools/preview/wrangler.jsonc`. Die Links aller früheren Walldorf-Worker (auch `walldorf-claude-03a`) sind seit dem 25.12.2026 abgeschaltet. Die Worker selbst sind nicht gelöscht. Wieder einschalten: Worker, Einstellungen, `workers.dev`. Ein neuer Bau eines alten Workers kann seinen Link wieder einschalten.
- Testkopie für weitere Tester: Worker `walldorf-abenteuer-tester` mit eigener, getrennter D1-Datenbank. Eigener Auslöser von Hand, Konfiguration `tools/preview/wrangler.tester.jsonc`. Der Auslöser prüft einen festen Commit, der vor jedem Bau neu eingetragen wird. Die Kopien `walldorf-abenteuer-tester2` und `walldorf-abenteuer-tester3` laufen genauso, Konfiguration `tools/preview/wrangler.tester2.jsonc` und `tools/preview/wrangler.tester3.jsonc`.

## Für später: Multiplayer

Erst nach dem ersten Release. Vorgemerkt: gemeinsamer Raum und gemeinsames Inventar, jeder Zug mit eigener Nummer und erwarteter Fassung, der Server verwirft veraltete Züge und verteilt erst nach dem Speichern. Wortfragen, XP und Statistik bleiben je Kind getrennt. Offen ist, was bei „Kurz üben“ geschieht, wenn jemand die Verbindung verliert.
