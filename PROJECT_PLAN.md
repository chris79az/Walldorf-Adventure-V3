# Walldorf Adventure V3 – Projektplan

Ziel ist ein wiederverwendbares Browser-Adventure mit eigenständigem Lernbereich. ZAP-Koffer dient als Referenz. Codex entwickelt allein. Christoph beurteilt Bedienung und Spielgefühl und entscheidet über die Freigabe. Die [Arbeitsregeln](AGENTS.md), [Abnahmetests](REQUIREMENTS.md) und [Schnittstellen](ARCHITECTURE.md) ergänzen diesen Plan. Der aktuelle Stand und alle Belege gehören ausschließlich in [Issue #1](https://github.com/chris79az/Walldorf-Adventure-V3/issues/1).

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
TypeScript, Vite, Zod, Vitest und GitHub Actions einrichten. Modulgrenzen und Testdaten für SAP-Kantine und Ladeparkplatz anlegen. Aus dem Schema die öffentliche Kapitelbeschreibung mit Beispielen erzeugen. Prüfen auf unbekannte IDs, doppelte Ziele, fehlende Bilder, unzulässige Effekte, defekte Ausgänge und Koordinaten außerhalb des Bilds.

**Freigabe** — Typprüfung, gültige Testszene und gezielt fehlerhafte Testdaten liefern in CI die erwarteten Ergebnisse. Keine Implementierung der Spielregeln im Kapitel.

## 02 · Adventure-Kern und Solver
Zustand, neun Verben, Auswahl und Abbruch, Inventar, Kombinationen, Dialoge, Bedingungen, Effekte, Szenenwechsel, Ereignisse und Abschluss implementieren. Snapshot speichern und verlustfrei wiederherstellen. Headless-Solver verwendet die produktiven Befehle. Einen Lösungsweg zeigen und zusätzlich im endlichen Testmodell erreichbare Zustände auf Rückwege zum Ziel prüfen. Wiederholungen und alternative Reihenfolgen einschließen.

**Freigabe** — Zwei-Raum-Rätsel ohne Browser lösbar. Alle Verbpaare aus positivem und negativem Test bestanden. Absichtlich eingebaute Sackgasse erkannt. Suchgrenzen offen ausweisen. Ein abgebrochener Suchlauf ist kein Nachweis der Sackgassenfreiheit.

## 03 · Erste interne Spielversion
[Freigegebener Entwurf der SAP-Kantine](docs/design/SAP-Kantine-V3.png) als verbindliche Vorlage verwenden. Bestehenden V3-Kern mit neun internen Verben weiterverwenden.

1. Nur die SAP-Kantine überarbeiten. Vier Aktionen, kontextabhängiges Benutzen, Inventarkombinationen und goldene Fadenkreuze gemäß REQUIREMENTS.md. Figuren, Requisiten, Beleuchtung und Laufwege gemäß ARCHITECTURE.md. Den Abholzettel auf der Theke in die Rätselkette einpassen.
2. Echten Screenshot aus der programmierten Oberfläche mit dem Entwurf vergleichen und Christoph zur visuellen Abnahme vorlegen. Bis zur Freigabe keine Arbeit an weiteren Szenen.
3. Anschließend den Parkplatz nach derselben Methode abstimmen. Den bisherigen Automaten ersetzen. Zwei Räume mit Karte, Dialogen, vollständiger Bedienleiste und lokalem Polygonhelfer abnehmen. Codex prüft Änderungen gezielt, Claude übernimmt den vollständigen Durchlauf einschließlich WebKit bei 390 × 844, Inventar, Raumwechsel und Laptop mit Maus.

**Harter Stopp** — Privater Entwicklungsstand für Christophs fünfminütigen Safari-Test gemäß REQUIREMENTS.md. Kein offener Basisfehler bei Layout, Figuren, Verben, Hotspots oder Inventar. Erst bei positivem Urteil zum Spielgefühl mit 04 fortfahren. Keine öffentliche Demo.

## 04 · Lernen, Speicherung und Teamspiel
Zuerst Lernregeln und getrennte XP testen. Danach Namensauswahl, Profile, PIN-Zugang, serverseitige Aktionen, Durable Objects und D1 auf isolierten Testdaten integrieren. Datenabgleich nach ARCHITECTURE.md. Gleicher Online-Speicherpfad für Einzel- und Mehrspieler. Gleichzeitige Aufnahme, Doppeltipp, Netzverlust nach dem Speichern, Wiederverbindung und Profilverwechslung testen.

**Freigabe** — Zwei Browser sehen denselben Raum und dieselben Gegenstände. Pro Kind getrennte Ergebnisse. Pflichtrunde endet nach fünf Antworten, Fehler bringen keine Lernpunkte. Kein verlorener oder doppelt verbuchter Zug nach Reload.

## 05 · Vollständiges ZAP-Kapitel und Elternbereich
Kantine, EQB am Ladeparkplatz und ZAP mit vollständiger Koffergeschichte, Figuren, Hinweisen, Gegenständen, Karte, London-Finale und Lernanlässen integrieren. Bildrechte, Bildzustände, Freistellung und Texte prüfen. Elternansicht, Unit-Übung und kontrollierten Reset fertigstellen. Kompletten Weg automatisiert und praktisch durchlaufen, auch mit sechs absichtlich falschen Antworten.

**Freigabe** — Alle zwölf Referenzrätsel lösbar, Lernbestand abgeglichen, keine bekannten Funktions- oder Darstellungsfehler. Alle relevanten CI-Prüfungen grün.

## 06 · Unabhängiger Inhaltstest und Gesamtabnahme
Eine externe Person erstellt ausschließlich aus dokumentiertem Format und Medien ein eigenes Kapitel. Kein Engine-Einblick, keine Mitentwicklung. Nur Inhaltsdateien hinzufügen. Unklarheiten der Dokumentation und erforderliche Kernänderungen als Abnahmefehler erfassen. Nach Korrektur den unabhängigen Nachweis wiederholen.

Selbstreview des gesamten V3-Diffs gegen alle Anforderungen. Tests für Schema, Solver, Lernen, Speichern, Team und Browser vollständig ausführen. Echte Geräte erneut prüfen. Christoph spielt das Referenzkapitel und bewertet Verständlichkeit, Tempo, Humor und Rätsellogik.

**Freigabe** — Alle Kriterien in Issue #1 belegt, keine offenen Funktionsfehler. Vor öffentlicher Demo separate ausdrückliche Freigabe durch Christoph einholen.

## Späterer Umfang
Weitere Kapitel in Walldorf, St. Leon-Rot und Ecuador, zusätzliche Statistiken, erweiterte Autorenwerkzeuge, iOS-Verpackung über Capacitor und möglicher Offline-Modus sind eigene Folgeentscheidungen. Die erste Version bleibt online. Keine Termin- oder Kostenzusage ohne Daten zur tatsächlichen Umsetzung.
