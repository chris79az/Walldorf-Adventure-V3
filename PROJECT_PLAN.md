# Walldorf Adventure V3 – Projektplan

Ziel ist ein wiederverwendbares Browser-Adventure mit eigenständigem Lernbereich. ZAP-Koffer dient als Referenz. Zuständigkeiten stehen in den Arbeitsregeln. Christoph beurteilt Bedienung und Spielgefühl und entscheidet über die Freigabe. Die [Arbeitsregeln](AGENTS.md), [Abnahmetests](REQUIREMENTS.md) und [Schnittstellen](ARCHITECTURE.md) ergänzen diesen Plan. Der aktuelle Stand und alle Belege gehören ausschließlich in [Issue #1](https://github.com/chris79az/Walldorf-Adventure-V3/issues/1).

## Pflicht vor weiterer Programmierung · Konzept und Lösung
Gilt ab sofort für das laufende Paket 03 und jedes weitere Kapitel. Die bisherige Reihenfolge der Pakete bleibt bestehen.

1. Geschichte vom Einstieg bis zur Auflösung mit Motivation, Lernmomenten und Übergängen vollständig beschreiben.
2. Für jede Szene die Rätselschritte gemäß REQUIREMENTS.md aufschreiben. Alle Abhängigkeiten über Raumgrenzen hinweg prüfen.
3. Den Ablauf mit Christoph aus Sicht eines elfjährigen Erstspielers durchgehen. Zunächst ohne Hilfemenü oder Lösungswissen, dann mit anderen plausiblen Reihenfolgen und Fehlversuchen. Unklare Stellen auf dem Papier korrigieren.
4. Die konkrete Fassung und Christophs Entscheidung in Issue #1 festhalten. Bis zur Freigabe und zum ausdrücklichen LOS für die Umsetzung bleibt die Programmierung gesperrt. Die spätere Geräte- und Spielabnahme bleibt erforderlich.

## 00 · Bestandsprüfung und Referenzanalyse
Nur das erste Repository lesen. Alte Fehler nach beobachteter Wirkung gruppieren, Gegenproben definieren und Handbücher klassischer Adventures sowie Touch-Bedienung auswerten. Medien, Geschichten, Wortbestand, GUI-Vorlage und SQL-Struktur erfassen. Modulverträge, Namensauswahl und Online-Pflicht festlegen. Kein Altcode-Audit, keine Datenmigration.

**Freigabe** — Christoph prüft alle vier Dokumente einschließlich Datenbankbefund und Migrationsvorschlag. Erst ausdrückliche Zustimmung erlaubt Paket 01.

## 01 · Fundament und Inhaltsprüfung
TypeScript, Vite, Zod, Vitest und GitHub Actions einrichten. Modulgrenzen und Testdaten für zwei Räume anlegen. Aus dem Schema die öffentliche Kapitelbeschreibung mit Beispielen erzeugen. Prüfen auf unbekannte IDs, doppelte Ziele, fehlende Bilder, unzulässige Effekte, defekte Ausgänge und Koordinaten außerhalb des Bilds.

**Freigabe** — Typprüfung, gültige Testszene und gezielt fehlerhafte Testdaten liefern in CI die erwarteten Ergebnisse. Keine Implementierung der Spielregeln im Kapitel.

## 02 · Adventure-Kern und Solver
Zustand, neun Verben, Auswahl und Abbruch, Inventar, Kombinationen, Dialoge, Bedingungen, Effekte, Szenenwechsel, Ereignisse und Abschluss implementieren. Snapshot speichern und verlustfrei wiederherstellen. Headless-Solver verwendet die produktiven Befehle. Einen Lösungsweg zeigen und zusätzlich im endlichen Testmodell erreichbare Zustände auf Rückwege zum Ziel prüfen. Wiederholungen und alternative Reihenfolgen einschließen.

**Freigabe** — Zwei-Raum-Rätsel ohne Browser lösbar. Alle Verbpaare aus positivem und negativem Test bestanden. Absichtlich eingebaute Sackgasse erkannt. Suchgrenzen offen ausweisen. Ein abgebrochener Suchlauf ist kein Nachweis der Sackgassenfreiheit.

## 03 · Erste interne Spielversion
[Freigegebenen Entwurf der Oberfläche](docs/design/SAP-Kantine-V3.png) als verbindliche Vorlage verwenden. Bestehenden V3-Kern mit neun internen Verben weiterverwenden.

Beide vorhandenen Szenen einzeln umsetzen und einzeln visuell abnehmen lassen. Erst danach weitere Szenen. Einzelheiten stehen in den Notizen des Kapitels.

**Harter Stopp** — Privater Entwicklungsstand für Christophs fünfminütigen Safari-Test gemäß REQUIREMENTS.md. Kein offener Basisfehler bei Layout, Figuren, Verben, Hotspots oder Inventar. Zusätzlich ist die Abnahme von 03A–03C vor 04 verpflichtend. Keine öffentliche Demo.

## 03A · Gemeinsamer Renderer und Objektbibliothek
Verbindliche Einzelheiten, Ablauf und Abnahme für 03A bis 03C im [Lasten- und Pflichtenheft](docs/LASTEN_PFLICHTENHEFT.md).

Bestehende V3-Basis weiterverwenden. Datenvertrag aus ARCHITECTURE.md umsetzen. Beide vorhandenen Szenen aus getrennten Logik- und Geometriedateien mit demselben Renderer laden. Szenenspezifische Regeln und Darstellung aus dem Programmcode in Inhalte überführen.

## 03B · Validator und Testspieler
Vorhandenen Validator und Solver nach REQUIREMENTS.md erweitern. Fehler und Warnungen getrennt ausgeben. Lösungswege, Sackgassen, Zustandswechsel und Speicherstände nachvollziehbar belegen.

## 03C · Geometrie-Editor
Vorhandenen Helfer auf Geometrie beschränken. Import, Platzierung und Export ohne Änderungen an der Logik nachweisen. Keine weiteren Autorenwerkzeuge.

**Abnahme vor 04.** Unabhängige dritte Szene nach REQUIREMENTS.md nur aus Dokumentation, Schema und freigegebenen Medien erstellen lassen. Alle drei Szenen in der gemeinsamen Vorschau prüfen. Erfordert die dritte Szene Programmänderungen, ist der Nachweis gescheitert. Erst nach dokumentierter Abnahme einschließlich echtem iPhone und Christophs Freigabe darf 04 starten. Das vollständige unabhängige Kapitel in 06 bleibt eigener Nachweis.

## 04 · Vokabeltrainer und dauerhafte Speicherung
**Geteilt, LOS für Teil 1 am 22.12.2026.** Jeder Teil braucht ein eigenes LOS.

- **Teil 1 · Vokabeln:** „Kurz üben“ mit fünf Wörtern, Wortfragen im Spielfluss und XP. Lernstand vorerst nur im Browser. Kommt mit Christophs Zustimmung vor dem wiederholten Nachweis aus 03. Gebaut am 22.12.2026, Abnahme auf dem iPhone offen. Dazu Unit-Auswahl und Stand je Wort, LOS am 22.12.2026, 16:16 Uhr.
- **Teil 2 · Profile und Datenbank:** Namensauswahl, Lernstand je Kind auf dem Server. Keine Übernahme alter Daten. Die drei offenen Fragen sind seit dem 23.12.2026 beantwortet, der Bau wartet auf das LOS. Erst Testdaten, für echte Daten ein eigenes LOS. Entwurf: [PLAN_PROFILE_DATENBANK.md](docs/PLAN_PROFILE_DATENBANK.md).
- **Teil 3 · Wörter selbst legen, fertig:** Neue Wörter weiter mit drei Antworten. Beim Wiederholen legt der Spieler das Wort aus Buchstaben. LOS und Umsetzung am 23.12.2026.
- **Teil 4 · Aussprache:** Jedes englische Wort lässt sich anhören. Christoph hat am 23.12.2026 entschieden: erst in der nächsten Version, nicht zusammen mit dem nächsten Kapitel.

Die Aussprache kommt zum Schluss, so entschieden am 23.12.2026.

Zuerst Lernregeln und getrennte XP testen. Danach Namensauswahl, Profile, PIN-Zugang, serverseitige Aktionen, Durable Objects und D1 auf isolierten Testdaten integrieren. Datenabgleich nach ARCHITECTURE.md. Profilauswahl, Doppeltipp, Netzverlust und Fortsetzung im Einzelspielerbetrieb prüfen.

**Freigabe** — Pro Kind getrennte Ergebnisse. Pflichtrunde endet nach fünf Antworten, Fehler bringen keine Lernpunkte. Kein verlorener oder doppelt verbuchter Zug nach Reload.

## 05 · Vollständiges ZAP-Kapitel und Elternbereich
Alle Szenen, Figuren, Hinweise, Gegenstände, Karte, Finale und Lernanlässe des Kapitels integrieren. Umfang in den Notizen des Kapitels. Bildrechte, Bildzustände, Freistellung und Texte prüfen. Elternansicht, Unit-Übung und kontrollierten Reset fertigstellen. Kompletten Weg automatisiert und praktisch durchlaufen, auch mit sechs absichtlich falschen Antworten.

**Freigabe** — Alle zwölf Referenzrätsel lösbar, Lernbestand abgeglichen, keine bekannten Funktions- oder Darstellungsfehler. Alle relevanten CI-Prüfungen grün.

## 06 · Unabhängiger Inhaltstest und Gesamtabnahme
Eine externe Person erstellt ausschließlich aus dokumentiertem Format und Medien ein eigenes Kapitel. Kein Engine-Einblick, keine Mitentwicklung. Nur Inhaltsdateien hinzufügen. Unklarheiten der Dokumentation und erforderliche Kernänderungen als Abnahmefehler erfassen. Nach Korrektur den unabhängigen Nachweis wiederholen.

Selbstreview des gesamten V3-Diffs gegen alle Anforderungen. Tests für Schema, Solver, Lernen, Speichern und Browser vollständig ausführen. Echte Geräte erneut prüfen. Christoph spielt das Referenzkapitel und bewertet Verständlichkeit, Tempo, Humor und Rätsellogik.

**Freigabe** — Alle Kriterien in Issue #1 belegt, keine offenen Funktionsfehler. Vor öffentlicher Demo separate ausdrückliche Freigabe durch Christoph einholen.

## Späterer Umfang
Multiplayer ist auf die Zeit nach dem ersten Release verschoben. Weitere Kapitel in Walldorf, St. Leon-Rot und Ecuador, zusätzliche Statistiken, erweiterte Autorenwerkzeuge, iOS-Verpackung über Capacitor und möglicher Offline-Modus sind eigene Folgeentscheidungen. Die erste Version bleibt online. Keine Termin- oder Kostenzusage ohne Daten zur tatsächlichen Umsetzung.
