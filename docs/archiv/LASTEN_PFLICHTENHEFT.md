> **Archiv.** Vertrag für die Pakete 03A bis 03C vom 21.12.2026. Erledigt, gilt nicht mehr. Heute gelten [ARCHITECTURE.md](../../ARCHITECTURE.md) und [KAPITEL_FORMAT.md](../KAPITEL_FORMAT.md).

# Lasten- und Pflichtenheft · V3-Entwicklungsumgebung

**Projekt:** Walldorf Adventure V3 · Pakete 03A, 03B, 03C und Testszene
**Stand:** 21.12.2026 · Entwurf 2 · LOS für 03A durch Christoph am 21.12.2026, 03A, 03B und 03C gebaut, Nachweis im zweiten Anlauf am 22.12.2026 bestanden, Christophs Abnahme auf dem iPhone offen
**Grundlage:** Branch `feature/03-originaloberflaeche`, Commit `b362bdf`

**Lastenheft (Teil A):** Was soll die Umgebung können? Das legt Christoph fest.
**Pflichtenheft (Teil B):** Wie wird es gebaut und woran erkennt man, dass es fertig ist?

Nach der Freigabe gehört diese Datei ins V3-Repo. Für Spielregeln, Lernen und Speicherung gilt weiter `REQUIREMENTS.md`. Der laufende Stand steht nur in Issue #1.

---

# Teil A · Lastenheft

## A1 Ziel

Neue Point-and-Click-Kapitel entstehen nur aus Inhalten und Bildern. Am Engine-Code wird dafür **keine einzige Zeile** geändert.

## A2 Ausgangslage

| Vorhanden und brauchbar | Problem |
|---|---|
| Engine-Kern, Datenprüfung und Solver, 83 Tests bestanden | Die Oberfläche ist fest auf zwei Räume programmiert |
| Freigegebene Optik für zwei Räume | Logik und Positionen stehen gemischt in einer Datei |
| Einfacher Hotspot-Helfer | Gegenstände werden im Code aus großen Bildern ausgeschnitten |
| Speichern im Browser | Ein Kapitel mit Sackgasse wird von der automatischen Prüfung nicht bemerkt |
| | In quadratischen Szenen ist die untere Leiste bei 390 × 844 abgeschnitten |
| | Safari auf dem echten iPhone zeigte eine leere Seite, die Korrektur ist dort noch nicht bestätigt |

## A3 Anforderungen

**Muss**

| Nr. | Anforderung |
|---|---|
| L1 | Ein neues Kapitel läuft ohne Änderung am Engine-Code. |
| L2 | Geschichte und Geometrie liegen in getrennten Dateien. Eine Textänderung verändert nie eine Position. |
| L3 | Es gibt nur eine Definition des Datenformats. Alle anderen Beschreibungen entstehen automatisch daraus. |
| L4 | Die Engine übernimmt Darstellung, Perspektive, Laufwege, Hotspots, Inventar, Dialoge, Zustände und Speichern für alle Kapitel gleich. |
| L5 | Die Spielfigur läuft nur auf begehbaren Flächen und um Hindernisse herum. |
| L6 | Jeder Gegenstand liegt auf einer erlaubten Fläche und hat eine zur Szene passende Größe. |
| L7 | Aktive Ziele zeigen dauerhaft das kleine goldene Fadenkreuz. |
| L8 | Jede Aktion bekommt eine verständliche Antwort, auch eine falsche. Welche Texte Pflicht sind und wann eine Standardantwort genügt, regelt B5. |
| L9 | Kein Kapitel mit Fehlern oder Sackgassen kann freigegeben werden. |
| L10 | Ein einfaches Werkzeug setzt Flächen, Punkte und Größen im Browser. |
| L11 | Die freigegebene Optik der vorhandenen Räume bleibt erhalten. |
| L12 | Das Spiel läuft auf Christophs iPhone in Safari und am Laptop mit Maus. |
| L13 | Eine unabhängig erstellte Testszene beweist L1. |
| L14 | Das Kapitelformat ist so beschrieben, dass jemand ohne Kenntnis des Codes ein Kapitel bauen kann. |

**Spielmechaniken (feste Liste)**

Ansehen, Nehmen, Reden, Benutzen, Kombinieren, Geben, Öffnen, Schließen, Drücken, Raumwechsel, Zustandswechsel und der Auslöser für „Kurz üben“.

## A4 Nicht enthalten

- Editor für Geschichte, Dialoge oder Rätsel
- Automatischer Vergleich von Stil oder Beleuchtung
- Zahlenschlösser und Minispiele
- Tragehaltungen oder zusätzliche Posen, es bleibt bei der vorhandenen Laufbewegung
- Profile, Datenbank und Elternbereich (Paket 04 Teil 2 und 05). Der Vokabeltrainer gehört zu Paket 04 Teil 1.
- Weitere Räume des ersten Kapitels (Paket 05)
- Multiplayer (nach dem ersten Release)
- Ein eigenes Repo für die Umgebung (frühestens nach der Abnahme)

## A5 Rahmenbedingungen

- Claude arbeitet auf `claude/03a-engine`. `main`, `staging` und Codex' Branch bleiben unberührt.
- Solange 03A läuft, ändert nur Claude den Code in V3. Codex kann Bilder, Texte und Geschichten vorbereiten.
- Das V3-Repo ist **öffentlich**. Die GUI-Grafiken aus dem ersten Repo werden dort nicht eingecheckt, sondern nur beim Bauen übernommen. Für alle anderen Bilder gilt die Bildprüfung in B2.
- Claude zeichnet keine Bilder. Vorhandene werden verwendet und höchstens freigestellt, fehlende kommen von Christoph oder Codex.
- Jeder fertige Teilschritt wird sofort gesichert. Dokumente und Issue #1 werden im selben Schritt aktualisiert.
- In den gemeinsamen Stand kommt nur, was Christoph freigegeben hat.

---

# Teil B · Pflichtenheft

## B1 Aufbau

| Ordner | Inhalt | Darf ein bestimmtes Kapitel kennen? |
|---|---|---|
| `packages/schema` | Datenformat und Prüfung | Nein |
| `packages/adventure-core` | Spielregeln, Solver | Nein |
| `packages/web-client` | Darstellung und Bedienung | Nein |
| `tools` | Prüfung, Geometrie-Editor | Nein |
| `tests` | Tests der Engine mit erfundenen Testdaten | Nein |
| `content/characters/<id>` | Figuren, die in mehreren Kapiteln vorkommen | Nein |
| `content/chapters/<id>` | Ein Kapitel mit seinen Bildern und eigenen Tests | Ja |

**ID-Prüfung** *(L1)*

- Eine automatische Prüfung liest alle Kapitel-, Szenen-, Objekt-, Figuren-, Dialog- und Zustands-IDs aus `content` und sucht sie als feste Texte in `packages`, `tools` und `tests`. Ein Treffer ist ein Fehler.
- Tests der Engine nutzen nur erfundene Daten in `tests/fixtures`. Deren IDs beginnen immer mit `test-`, zum Beispiel `test-raum-a`. Echte Kapitel dürfen `test-` nicht verwenden. So blockiert die Prüfung nie an den eigenen Tests.
- Tests für ein echtes Kapitel, zum Beispiel ein vollständiger Durchlauf, liegen beim Kapitel in `content/chapters/<id>/tests`.
- Wörter, die die Engine selbst braucht, etwa `inventory`, sind reserviert. Verwendet ein Kapitel eines davon als ID, meldet die Prüfung das als Fehler **im Kapitel**. Die Liste steht in der Schnittstellen-Doku.
- Die heutigen Tests mit dem Kapitel `zap-test` werden auf erfundene Daten umgestellt.

## B2 Datenformat (Schema 2) *(L2, L3)*

Zod in `packages/schema` ist die einzige gepflegte Definition. Daraus entstehen die Typen für den Code und `chapter.schema.json` für Autoren.

| Datei | Enthält |
|---|---|
| `chapter_logic.json` | Titel, Szenen und Ausgänge, Objekte mit Name und Typ, Zustände, Regeln, Dialoge mit Sprecher, Antworten, Hinweise, Fortschritt, Karte, Wortliste, Abschluss |
| `scene_geometry.json` | Hintergrund, begehbare Flächen, Hindernisse, Ablageflächen, Perspektive, Vordergrund, Position, Größe, Standpunkt, Hotspot, Fadenkreuz und Bild je Zustand |
| `assets/` | Hintergründe, freigestellte Gegenstände, Zustandsbilder, Inventar-Icons und Kartenbilder |

Regeln:

- Jede Eigenschaft steht in genau einer der beiden Dateien.
- Beide Dateien sind über feste IDs verbunden. Beim Laden werden sie einzeln geprüft und dann zusammengesetzt.
- Fehlende, doppelte oder übrige IDs werden mit Datei, Szene und ID gemeldet.

Beispiel für einen Gegenstand (vereinfacht):

```json
// chapter_logic.json
{ "id": "schluessel", "name": "Schlüssel", "type": "item", "start": "werkstatt", "icon": "assets/schluessel.webp",
  "answers": { "ansehen": "Der passt bestimmt irgendwo rein." } }
```

```json
// scene_geometry.json
{ "object": "schluessel", "image": "assets/schluessel.webp", "at": [208, 746], "widthCm": 8, "surface": "boden",
  "hotspot": [[143, 690], [269, 690], [269, 756], [143, 756]], "marker": [203, 663], "stand": [330, 800] }
```

**Grafiken ohne feste Szene**

Grundsatz: Was nur an einem Platz in einer Szene gilt, steht in `scene_geometry.json`. Alles andere steht beim Objekt oder im Kapitelkopf in `chapter_logic.json`. Figuren haben eine eigene Datei, weil sie in mehreren Kapiteln vorkommen.

| Grafik | Definiert in | Regel |
|---|---|---|
| Inventar-Icon | `chapter_logic.json`, Feld `icon` am Objekt | Pflicht für jedes Objekt, das ins Inventar gelangen kann. Darf vom Bild in der Szene abweichen. |
| Gegenstand im Start-Inventar | `chapter_logic.json`, `start: "inventory"` und `icon` | Braucht keinen Eintrag in der Geometrie, solange er nie in einer Szene liegt. |
| Durch Kombinieren entstehender Gegenstand | `chapter_logic.json`, `start: "none"` und `icon` | Existiert anfangs nicht. Eine Regel verbraucht die Ausgangsteile und legt den neuen Gegenstand ins Inventar. |
| Gegenstand in einer Szene | `scene_geometry.json`, Bild je Zustand | Pflicht, sobald das Objekt in einer Szene liegen kann. |
| Figur mit Laufbild, Porträt, Körpergröße und Fußpunkt | `content/characters/<id>/character.json` | Einmal definiert, in allen Kapiteln nutzbar. Das Kapitel nennt nur die Figuren-ID. |
| Platz und Blickrichtung einer Figur | `scene_geometry.json` | Je Szene. |
| Karte mit Ortsbildern, Namen, Freischaltung und Sperrgrund | `chapter_logic.json`, Bereich `map` | Ein Ort ohne Szene ist immer gesperrt. Der Prüfer weist darauf hin. |

`character.json` gehört zum selben Zod-Schema und wird genauso geprüft. Der Startwert `none` ist neu und gilt für alle Kapitel.

**Bildprüfung vor dem Einchecken**

Bevor ein Bild ins öffentliche V3-Repo kommt, wird geprüft und in den Notizen des Kapitels festgehalten:

- Woher stammt es und wer hat es erstellt?
- Zeigt es echte Personen, private Daten, fremde Logos oder Marken?
- Ist ungeklärt, ob es öffentlich sein darf? Dann wird es nicht eingecheckt, und Christoph entscheidet.

Nicht eingecheckte Bilder werden wie die GUI-Grafiken nur beim Bauen übernommen. Die öffentliche Prüfung meldet sie als „beim Bauen zu prüfen“. Fehlt eines beim Bauen, ist das Rot.

Die Bilder, die schon im Repo liegen, werden in 03A einmal nachgeprüft.

## B3 Paket 03A · Engine

| Nr. | Leistung | Erfüllt |
|---|---|---|
| P1 | Die zwei vorhandenen Räume werden auf die zwei neuen Dateien umgestellt. | L2, L11 |
| P2 | Ein gemeinsamer Renderer zeichnet jede Szene nur aus den Daten. Der alte Code für einzelne Räume entfällt. | L1, L4 |
| P3 | Kapitel werden automatisch in `content/chapters` gefunden. Kein Eintrag im Code nötig. | L1 |
| P4 | Größe und Reihenfolge von Figuren und Gegenständen ergeben sich aus der Fußposition und der Perspektive der Szene. | L4, L6 |
| P5 | Wegsuche über begehbare Flächen und um Hindernisse herum. Ein neues Ziel während des Laufens ändert den Weg. | L5 |
| P6 | Freies Laufen ist reine Darstellung. Regeln und Spielstand kennen nur die festen Standpunkte, damit der Solver weiter alles prüfen kann. Nach dem Neuladen steht die Spielfigur am letzten Standpunkt. | L5, L9 |
| P7 | Bild, Hotspot und Fadenkreuz wechseln immer gemeinsam mit dem Zustand. Aufgenommene Gegenstände verschwinden samt Schatten. | L4, L7 |
| P8 | Hinweise, Fortschritt, Karte, Sprecher und Wortliste kommen aus der Kapiteldatei. | L1, L4 |
| P9 | Die Gegenstände werden aus vorhandenen Bildern freigestellt. | L4 |
| P10 | „Kurz üben“ wird ausgelöst und angezeigt. Wörter und Auswertung kamen am 22.12.2026 mit Paket 04 Teil 1 dazu. | L4 |
| P11 | Vorhandene Browser-Spielstände werden übernommen. Ist das nicht möglich, bleibt das Original erhalten. | L4 |
| P12 | Bekannte Sackgassen des vorhandenen Kapitels werden in der Kapiteldatei behoben. | L9 |
| P13 | Die untere Leiste ist an jedem Ort vollständig erreichbar. | L12 |
| P14 | Die automatische Prüfung untersucht jedes Kapitel auf Sackgassen, nicht mehr nur das Testkapitel. | L9 |
| P25 | ID-Prüfung nach B1, Tests der Engine nur mit erfundenen Daten. | L1 |
| P26 | Grafiken ohne feste Szene nach B2, einschließlich Start-Inventar und neu entstehender Gegenstände. | L1, L4 |
| P27 | Bildprüfung nach B2, Ergebnis in den Notizen des Kapitels. | A5 |
| P28 | Erste Fassung der Schnittstellen-Doku nach B7. | L14 |

**Ablauf in 03A**

1. **Minimalgerüst:** eine Szene aus den neuen Dateien, die Spielfigur läuft, ein Ziel antwortet, die Bedienleiste ist sichtbar.
2. **Früher Safari-Test:** Das Gerüst geht sofort auf `walldorf-claude-03a`. Christoph öffnet es auf dem echten iPhone: Erscheint die Seite, reagieren die Knöpfe, läuft die Spielfigur? Erst danach geht es weiter, damit nichts auf einem kaputten Fundament entsteht.
3. **Ausbau:** beide Räume vollständig mit allen Leistungen P1 bis P14 und P25 bis P28.
4. **Abnahme** nach B8.

## B4 Einzelheiten des Kapitels

Rätselregeln, Texte und Bilder des ersten Kapitels stehen nicht hier, sondern in `content/chapters/zap-koffer/NOTIZEN.md`. Für jedes Kapitel gilt: Rätsel sind reine Daten in der Kapiteldatei. Engine und Solver bekommen dafür keinen eigenen Code.

## B5 Paket 03B · Prüfung und Testspieler *(L6, L8, L9)*

| Stufe | Bedeutung | Beispiele |
|---|---|---|
| 🔴 Rot | Freigabe gesperrt | Bild oder ID fehlt, Sackgasse, Gegenstand außerhalb seiner Ablagefläche, Standpunkt nicht erreichbar, Pflichttext fehlt, Spielstand nicht wiederherstellbar |
| 🟡 Gelb | Mensch muss hinsehen | Hotspots überlappen, Gegenstand wird verdeckt, Größe auffällig |
| 🟢 Grün | Technisch bestanden | Alle Prüfungen vollständig und ohne Fehler |

**Welche Antwort erscheint?** Die Engine nimmt die erste, die es gibt:

1. Text der passenden Regel
2. Sperrgrund, wenn eine Regel gerade noch nicht erfüllt ist
3. Eigene Antwort des Objekts für diese Aktion
4. **Standardantwort der Engine** für diese Aktion

Für jede der neun Aktionen gibt es mindestens zwei Standardantworten, die sich abwechseln. Sie passen zu jedem Kapitel, zum Beispiel „Das passt so nicht zusammen.“

| Fall | Bewertung |
|---|---|
| Unsinnige Aktion oder Kombination, Standardantwort erscheint | In Ordnung, **kein Fehler** |
| `ansehen` fehlt bei einem sichtbaren Objekt oder einem Gegenstand im Inventar | 🔴 Rot |
| `reden` fehlt bei einer Figur | 🔴 Rot |
| Eine Regel kann zu früh versucht werden und nennt keinen Sperrgrund | 🔴 Rot |
| Weder eigene noch Standardantwort vorhanden | 🔴 Rot, wäre ein Fehler der Engine |

Reine Ausgänge brauchen keinen Text für `ansehen`. Der Bericht listet auf, wo Standardantworten erscheinen. So sieht der Autor, wo sich ein eigener Text lohnt.

- P15 · Der Testspieler nutzt dieselben Regeln wie das Spiel und zeigt zu jedem Fehler die Schritte dorthin.
- P16 · Verlangt ein Kapitel mehrere Lösungswege, wird jeder einzeln nachgewiesen.
- P17 · Erreicht die Suche ihr Limit, gilt das nicht als bestanden.
- P18 · Speichern und Laden wird in jedem erreichbaren Zustand geprüft.

**Grenzwerte**, festgelegt in 03B an den zwei fertigen Räumen: Gegenstände 3 bis 80 cm, Figuren 80 bis 210 cm, derselbe Gegenstand in zwei Szenen höchstens ein Viertel verschieden, höchstens 40 % der Tipps auf ein Ziel treffen auf dem kleinsten Handy ein anderes, ein Zustandsbild reagiert auf mindestens 60 % seiner Fläche, Gegenstände sind höchstens zu 30 % verdeckt.

Ein Hintergrund mit falschem Seitenverhältnis ist nach REQUIREMENTS.md Rot, ein Zustandsbild Gelb. Alle Einzelheiten für Autoren stehen in [KAPITEL_FORMAT.md](../KAPITEL_FORMAT.md).

Grün heißt nur technisch in Ordnung. Ob ein Rätsel verständlich ist und Spaß macht, entscheidet ein Mensch.

## B6 Paket 03C · Geometrie-Editor *(L2, L6, L10)*

- P19 · Eine lokale Seite im Browser, die den vorhandenen Hotspot-Helfer erweitert.
- P20 · Lädt Hintergrund und vorhandene `scene_geometry.json`, exportiert genau diese Datei wieder.
- P21 · Zeichnet begehbare Flächen, Hindernisse, Ablageflächen und Hotspots.
- P22 · Setzt Perspektive, Positionen, Größen, Standpunkte und Fadenkreuze.
- P23 · Die Vorschau in iPhone-Größe nutzt denselben Renderer wie das Spiel.
- P24 · Verändert nie `chapter_logic.json`.

Der Editor liegt zusätzlich auf der geschützten Testadresse unter `/editor`, damit er ohne Einrichtung auch auf dem iPhone läuft.

## B7 Testszene *(L1, L13)*

Ein **eigenes Kapitel mit zwei kleinen Räumen**. Claude und Codex kennen den Code und scheiden als Autoren aus. Möglich ist eine frische KI-Sitzung ohne Zugriff auf den Code.

**Der Autor bekommt nur:**

- ein freigegebenes Drehbuch, siehe „Vom Drehbuch zum Bau“ in [REQUIREMENTS.md](../../REQUIREMENTS.md)
- `chapter.schema.json`, automatisch erzeugt
- `docs/KAPITEL_FORMAT.md`, die Schnittstellen-Doku
- freigegebene Bilder und Figuren
- den Prüfbericht zu seinen Dateien. Die Prüfung startet Claude, der Autor sieht nur das Ergebnis.

**Liefergegenstand `docs/KAPITEL_FORMAT.md`** *(L14)*

Das Schema zeigt nur, welche Felder es gibt. Die Doku erklärt kurz und verbindlich, **was sie bewirken**:

| Thema | Inhalt |
|---|---|
| Regeln | Erste passende Regel gewinnt, Reihenfolge der Antworten nach B5 |
| Bedingungen | Zustand gesetzt, Zustand nicht gesetzt, Gegenstand im Inventar und wie sie zusammenwirken |
| Effekte | Alle erlaubten Effekte, ihre Reihenfolge und Grenzen pro Schritt |
| Gegenstände | Start, Aufnehmen, Kombinieren, Geben, Verbrauchen, neu entstehen |
| Dialoge | Sprecher, Auswahlantworten, Verzweigung, Abbrechen und erneut ansprechen |
| „Kurz üben“ | Wie eine Regel es auslöst und wann es danach weitergeht |
| Raumwechsel und Abschluss | Ausgänge, Ankunftspunkt, Karte, Ende des Kapitels |
| Reservierte Wörter | Liste nach B1 |
| Beispiel | Ein kleines vollständiges Kapitel mit erfundenen Daten |

Das Beispiel wird bei jeder Prüfung mitgetestet, damit es nicht veraltet. Die Prüfung meldet auch jede Bedingung und jeden Effekt, die in der Doku fehlen. Die erste Fassung entsteht in 03A, verbindlich ist sie nach 03C.

Nachzuweisen sind:

- [x] Raumwechsel hin und zurück über die Karte
- [x] Zwei verschiedene Lösungswege
- [x] Gegenstand aufnehmen und kombinieren
- [x] Sichtbarer Zustandswechsel
- [x] Verzweigter Dialog
- [x] Auslöser für „Kurz üben“
- [x] Speichern und Fortsetzen
- [x] Sinnvolle Antworten auf falsche Aktionen
- [x] **Keine Änderung in `packages` oder `tools`**

**Ergebnis der ersten Testszene:** nicht bestanden. Ausgänge ließen sich antippen, der Raum wechselte aber nur über die Karte. Das ist ein Fehler der Engine und verlangt eine Code-Änderung. Die eigenen Durchläufe hatten nur die Karte benutzt. Wiederholt wird der Nachweis mit dem nächsten echten Kapitel und einem freigegebenen Drehbuch.

**Ergebnis des zweiten Anlaufs, 22.12.2026:** bestanden. Ein KI-Helfer ohne Einblick in den Code baute aus einem freigegebenen Drehbuch ein vollständiges Kapitel. Zwischen dem eingefrorenen Stand `ead6e54` und dem fertigen Kapitel `7118cac` gibt es keine Änderung in `packages`, `tools` und `tests`, alle Lösungswege liefen mit echten Tipps durch.

- Rückfragen hatte der Helfer keine. Er meldete zehn unklare Stellen in der Anleitung, sie sind ergänzt. Eine Auswahl nach dem Abschluss fiel dem Prüfer nicht auf, das meldet er jetzt.
- Danach fanden zwei Tester allgemeine Fehler der Oberfläche, die schon vorher da waren. Sie sind behoben und hatten mit dem Bau des Kapitels nichts zu tun.
- Derselbe Entwickler hat Helfer und Prüfung beauftragt. Der Test mit einer fremden Person in Paket 06 bleibt nötig.

**Bewertung**

- Der Autor korrigiert eigene Fehler anhand des Prüfberichts: erlaubt.
- Der Autor muss nachfragen, weil die Doku etwas nicht erklärt: Doku ergänzen und mit einem neuen Autor wiederholen.
- Eine Code-Änderung ist nötig: Nachweis gescheitert. Engine verbessern und wiederholen.

## B8 Abnahme

| Paket | Technisch fertig, wenn | Christoph prüft |
|---|---|---|
| 03A | Alle Tests grün, keine Sackgasse, ID-Prüfung bestanden, naheliegende Reihenfolgen des Kapitels geprüft, Bilder nachgeprüft, beide Räume durchgespielt | Früh: Minimalgerüst auf dem iPhone. Am Ende: beide Räume in Safari, Optik unverändert |
| 03B | Absichtlich eingebaute Fehler werden alle gefunden, beide Räume ohne Rot | Bericht verständlich? |
| 03C | Laden und Speichern ohne Änderung ergibt dieselbe Datei | Einen Gegenstand selbst verschieben |
| Testszene | Alle Punkte aus B7 belegt | Testszene auf dem iPhone spielen |

Nach jedem Paket wird angehalten. Ohne Christophs Freigabe beginnt das nächste nicht. Paket 04 startet erst nach der Testszene.

**Safari:** Eine Browser-Simulation ersetzt das echte iPhone nicht. An `append`, `prepend`, `replaceChildren`, `before` und `after` werden nur DOM-Knoten übergeben.

## B9 Testadresse

- Cloudflare-Worker `walldorf-abenteuer` seit dem 22.12.2026. `walldorf-claude-03a` bleibt als vorheriger Stand unverändert stehen, ebenso alle übrigen Worker.
- Passwort seit dem 23.12.2026 vorhanden, auf Christophs Anweisung vom 24.12.2026 bis zum ersten Release abgeschaltet. Bis dahin sieht jeder mit dem Link die Namen und kann Stände ändern. Einschalten im Elternbereich. Suchmaschinen sollen die Seite nicht aufnehmen.
- Enthält das Spiel und die Datenbank `walldorf-abenteuer` (Cloudflare D1, Speicherort EU). Namen und Lernstände stehen nur dort, nie im Repo
- Wird schon für den frühen Safari-Test genutzt, nicht erst zur Abnahme

## B10 Reihenfolge und Aufwand

| Schritt | Aufwand |
|---|---|
| 1. Paket 03A | groß |
| 2. Paket 03B | mittel |
| 3. Paket 03C | klein bis mittel |
| 4. Testszene | mittel |

## B11 Risiken

| Risiko | Umgang |
|---|---|
| Der Umbau verändert die Optik | Vorher-Nachher-Bilder beider Räume vergleichen |
| Ein Bild fehlt oder ist unbrauchbar | Melden. Neue Bilder kommen von Christoph oder Codex |
| Safari auf dem iPhone bleibt leer | Test mit dem Minimalgerüst, bevor weitergebaut wird |
| Claude und Codex ändern dieselben Dateien | Aufteilung nach A5 |
| Technik ist grün, aber das Spiel macht keinen Spaß | iPhone-Test nach jedem Paket |
| Technik ist grün, aber Geschichte oder Bild widersprechen sich | Drehbuch und Probebilder vor dem Bau freigeben |

---

# Freigabe

- [ ] Lastenheft (Teil A) passt
- [ ] Pflichtenheft (Teil B) passt
- [x] LOS für Paket 03A, Schritt 1 und 2 (Minimalgerüst und früher Safari-Test)
- [x] Weiterbau, LOS vom 21.12.2026
- [x] 03A lädt in Safari auf dem echten iPhone, Rückmeldung „Geht“ am 21.12.2026
- [x] LOS für Paket 03B am 21.12.2026
- [ ] Christoph hat den Prüfbericht angesehen
- [x] LOS für Paket 03C am 21.12.2026
- [x] Christoph hat im Editor auf dem iPhone in Safari einen Gegenstand verschoben
- [x] LOS für die Testszene am 21.12.2026
- [ ] Christoph hat die Testszene gespielt und gibt die Umgebung frei

---

# Änderungen

**22.12.2026, Christoph:** Orte wechselt man nur noch über die Karte. Ausgänge im Bild sind abgeschafft und werden vom Schema abgelehnt.

**22.12.2026:** Nachweis B7 zurückgenommen. Reihenfolge geändert mit Christophs LOS: Reparatur, dann Vokabeln (Paket 04, Teil 1), danach der neue Nachweis.

**Nach der Testszene:** Drehbuch und Probebilder sind Pflicht vor jedem Bau, auch bei Testkapiteln.

**Nach 03A:** Einzelheiten des ersten Kapitels in dessen Notizen verschoben, Beispiele allgemein gefasst.

**Entwurf 2:** Grafiken ohne feste Szene und Bildprüfung in B2, Abgrenzung der Standardantworten in B5, ID-Prüfung mit erfundenen Testdaten in B1, Schnittstellen-Doku und Bewertung in B7, früher Safari-Test in B3.
