# Walldorf Adventure V3 – Arbeitsregeln

## Freigabepflicht vor jeder Arbeit
Nur Christophs ausdrückliches „LOS“ im eigenen Auftrag erlaubt die jeweils benannte Arbeit. Das gilt auch für GitHub-Zugriffe, Dokumentation, Programmierung, Tests und Deployments. Fragen, Feedback und weitergeleitete Aufträge oder Prüfberichte sind keine Freigabe. Bei Unklarheit nur eine Frage auf einmal stellen. Nach dem genehmigten Schritt anhalten.

Vor der Programmierung jedes Kapitels den gesamten Spielablauf gemäß REQUIREMENTS.md auf Papier prüfen. Konzept, Geschichte und Lösung gemeinsam mit Christoph durchgehen. Die Freigabe mit Bezug auf die geprüfte Fassung in Issue #1 festhalten. Eine Bildfreigabe gilt nur für die Optik. Für die Umsetzung ist zusätzlich ein ausdrückliches LOS für den konkreten Umfang erforderlich. Bei Änderungen der Rätsellogik betroffene Abläufe erneut vorlegen. Diese Regeln gehen automatischen Folgeschritten vor.

**Ohne Ausnahme:** Das gilt auch für Testkapitel, Beispiele und Kapitel von KI-Helfern. Ohne freigegebenes Drehbuch entsteht keine Kapiteldatei. Ablauf unter „Vom Drehbuch zum Bau“ in REQUIREMENTS.md.

## Auftrag und Grenzen
Christoph entscheidet über Umfang, Spielgefühl und Veröffentlichung. Den Code in V3 ändert Claude. Drehbücher und Bilder macht seit dem 25.12.2026 ein neuer ChatGPT-Zugang, bisher Codex. Wo Codex sonst als Quelle für Bilder genannt ist, gilt das für ihn.

Nur das erste Repository walldorf-adventure dient als schreibgeschützte Quelle, für Bilder zusätzlich das private Material-Repo gemäß [BILDER.md](docs/BILDER.md). Walldorf-Adventure-V2 und vorhandene Demos bleiben unangetastet. Keine Übernahme der alten Engine. Keine privaten Daten, Zugangsdaten, PINs, Datenbankexporte oder ungeklärten Assets im öffentlichen Repository.

Neue Kapitel brauchen keine Änderung am Programm. Keine kapitelabhängigen Ausnahmen in `packages` oder `tools`. Neue Mechaniken oder Werkzeuge brauchen ausdrückliche Freigabe.

## Arbeitsablauf
1. [Issue #1](https://github.com/chris79az/Walldorf-Adventure-V3/issues/1) lesen. Dort stehen Stand, offene Punkte und nächster Schritt.
2. Entwickelt wird auf `claude/03a-engine`. Aus diesem Zweig entsteht auch die Fassung im Netz. Kleine fachlich vollständige Schritte. Keine Platzhalter oder abgeschwächten Tests. Bei Fehlern zuerst ein reproduzierbares Beispiel festhalten.
3. Pro Schritt gezielt prüfen, den Diff gegen die Anforderungen lesen, passende Dokumente mitändern, committen und pushen. In Issue #1 Ergebnis, Nachweis, offene Punkte und nächsten Schritt sichern. Claude und Codex müssen jederzeit voneinander übernehmen können.
4. `main` zeigt den letzten freigegebenen Stand. Übernahme nur mit grünem Testlauf und Christophs Freigabe. `staging` und die `feature/*`-Zweige werden nicht mehr benutzt.
5. **Vor jeder Fertigmeldung `npm run tippen`.** Der Test spielt jedes Kapitel mit echten Tipps durch: alle Lösungswege, jeden Ort über die Karte, „Kurz üben“ mit Neuladen und Tausende Zufallstipps. Ein Durchlauf über Abkürzungen im Code zählt nicht als gespielt. Bei neuen oder geänderten Kapiteln zusätzlich der **Durchgang als Kind** mit `npm run spielen`, siehe REQUIREMENTS.md, „Vom Drehbuch zum Bau“. Funde, die jedes Kapitel treffen können, kommen ins Programm, in den Prüfer oder in die Anleitung.
6. **Tester bekommen keine Ausnahmeliste.** Jeder Fund wird gemeldet und danach sortiert: Fehler, Christophs Regel, Geschmack. Nach jeder Änderung auch alles ansehen, was damit zusammenhängt, zum Beispiel Karte, Zähler, Hinweise und Schlusstext.
7. Selbstprüfung als solche kennzeichnen. Der fremde Autor vor dem Release erhält nur Schema, Anleitung und freigegebene Medien. Kein Einblick in den Code, keine Mitarbeit daran. Ein eigener Ersatztest genügt nicht.

## Allgemeines und Kapitel trennen
**Demo-Feinschliff und Einzelheiten eines Kapitels gehören nie ins allgemeine Regelwerk.** In README.md, AGENTS.md, REQUIREMENTS.md, ARCHITECTURE.md, PROJECT_PLAN.md und den Dateien unter `docs` steht nur, was für jedes Kapitel gilt. Rätsel, Texte, Gegenstände, Bilder, Abnahme und offene Punkte eines Kapitels stehen in `content/chapters/<id>/NOTIZEN.md`. Ein Einzelfehler im Kapitel wird nur dann zur allgemeinen Regel, wenn er jedes Kapitel treffen kann, und dann allgemein formuliert.

## Verbindliche Quellen
- [Anforderungen](REQUIREMENTS.md) für Verhalten und Abnahme.
- [Architektur](ARCHITECTURE.md) für Aufbau, Server, lokales Einrichten und Onlinestellen.
- [Kapitelformat](docs/KAPITEL_FORMAT.md) für Autoren.
- [Projektplan](PROJECT_PLAN.md) für die Reihenfolge.
- Nur Issue #1 enthält laufenden Status und Nachweise. Keine parallelen Fortschrittsdateien. Was unter `docs/archiv` liegt, gilt nicht mehr.

## Bilder
**Claude zeichnet, malt und gestaltet keine Bilder.** Immer zuerst die vorhandenen Bilder und Objekte aus V3, dem ersten Repo und dem Material-Repo verwenden. Claude darf sie nur unverändert freistellen, ausschneiden oder zusammensetzen. Fehlt ein Bild oder ist es unbrauchbar, anhalten und melden. Neue Bilder kommen von Christoph oder Codex. Regeln in [BILDER.md](docs/BILDER.md), Herkunft in den Notizen des Kapitels.

## Verbindliche Arbeitsweise für die Oberfläche
[Freigegebenen Entwurf der Oberfläche](docs/design/SAP-Kantine-V3.png) vor jeder Änderung öffnen. Wer entwickelt, prüft gezielt die geänderten Stellen. Keine doppelten Volltests. Technische Details eigenständig entscheiden. Nur bei echter Entscheidungsnotwendigkeit eine einzelne Frage pro Nachricht stellen.

Keine separate Demo, keine eigenmächtigen Designänderungen. Die Freigabe des Entwurfs ersetzt keine Abnahme der Umsetzung. Christoph erhält einen echten Screenshot aus dem laufenden Spiel. Erst nach seiner visuellen Freigabe weitere Szenen bearbeiten. Für jede Szene zuerst die vollständige Bildkomposition mit Objekten freigeben lassen. Keine Platzhalter oder ungeprüften Positionen. Die freigegebene PNG ist ausschließlich Designreferenz.

## Safari-Kompatibilität
An append, prepend, replaceChildren, before und after nur DOM-Knoten übergeben. Für Text textContent oder document.createTextNode verwenden. Vor jeder Fertigmeldung den betroffenen Stand in Safari auf einem echten iPhone prüfen und das Ergebnis in Issue #1 dokumentieren. Browser-Simulationen ersetzen diesen Nachweis nicht. Fehlt er, bleibt die Abnahme offen.
