# Walldorf Adventure V3 – Arbeitsregeln

## Auftrag und Grenzen
Codex entwickelt allein. Christoph entscheidet über Umfang, Spielgefühl und Veröffentlichung. Paket 00 endet mit der Vorlage der vier Dokumente und des Datenbankbefunds. Paket 01 benötigt seine ausdrückliche Freigabe. Keine Implementierung, CI-Einrichtung, Datenänderung oder Bereitstellung im Planungsauftrag.

Nur das erste Repository walldorf-adventure dient als schreibgeschützte Quelle. Walldorf-Adventure-V2 und vorhandene Demos bleiben unangetastet. Keine Tiefenanalyse oder Übernahme der alten Engine. Keine privaten Daten, Zugangsdaten, PINs, Datenbankexporte oder ungeklärten Assets im öffentlichen Repository.

## Arbeitsablauf
1. [Issue #1](https://github.com/chris79az/Walldorf-Adventure-V3/issues/1) prüfen, aktives Paket und Abnahmekriterien festhalten. Nur betroffene Quellen lesen.
2. Ab Paket 01 auf feature/* entwickeln. Kleine fachlich vollständige Schritte. Keine Platzhalter, kapitelabhängigen Ausnahmen oder abgeschwächten Tests. Bei Fehlern zuerst ein reproduzierbares Beispiel festhalten.
3. Pro Schritt gezielt prüfen, selbständig den Diff gegen die Anforderungen lesen, passende Dokumente mitändern, committen und pushen. In Issue #1 Commit, Test und Ergebnis, offene Punkte und nächsten Schritt sichern. Bei Unterbrechung klar zwischen gesicherten und lokalen Änderungen unterscheiden.
4. Integration über PR nach staging mit grüner CI und vollständigen Paketprüfungen. Kein bekanntes Problem des Pakets verschieben. Ein fehlender Gerätebeleg bleibt offen. Echter iPhone-Test in 03 und 06. Keine öffentliche Vorschau oder Übernahme nach main ohne Christophs Freigabe. Die initiale Dokumentation auf main ist keine Veröffentlichung des Spiels.
5. Selbstprüfung als solche kennzeichnen. Externer Autor in 06 erhält nur Schema, Inhaltsdokumentation und freigegebene Medien. Kein Zugriff auf Engine-Code für diese Aufgabe, keine Mitarbeit an der Implementierung. Eigener Ersatztest genügt nicht.

## Verbindliche Quellen
- [Anforderungen](REQUIREMENTS.md) für Verhalten, Referenzen, Fehlerbilder und Abnahme.
- [Architektur](ARCHITECTURE.md) für Datenbefund, Schnittstellen, Design und Kapitelformat.
- [Projektplan](PROJECT_PLAN.md) für Reihenfolge und Freigaben.
- Nur Issue #1 enthält laufenden Status und Nachweise. Keine parallelen Fortschrittsdateien.

## Verbindliche Arbeitsweise für die Oberfläche
[Freigegebener Entwurf der SAP-Kantine](docs/design/SAP-Kantine-V3.png) vor jeder Änderung öffnen. Codex entwickelt allein und prüft gezielt die geänderten Stellen. Claude übernimmt die vollständigen Tests und meldet Befunde. Keine doppelten Volltests. Technische Details eigenständig entscheiden. Nur bei echter Entscheidungsnotwendigkeit eine einzelne Frage pro Nachricht stellen.

Zuerst ausschließlich die SAP-Kantine in Paket 03. Keine neue Engine, keine separate Demo, keine eigenmächtigen Designänderungen. Die Freigabe des Entwurfs ersetzt keine Abnahme der Umsetzung. Christoph erhält einen echten Screenshot aus dem laufenden Spiel. Erst nach seiner visuellen Freigabe weitere Szenen bearbeiten. Für jede Szene zuerst die vollständige Bildkomposition mit Objekten freigeben lassen. Keine Platzhalter oder ungeprüften Positionen. Die freigegebene PNG ist ausschließlich Designreferenz.

## Safari-Kompatibilität
An append, prepend, replaceChildren, before und after nur DOM-Knoten übergeben. Für Text textContent oder document.createTextNode verwenden. Vor jeder Fertigmeldung den betroffenen Stand in Safari auf einem echten iPhone prüfen und das Ergebnis in Issue #1 dokumentieren. Browser-Simulationen ersetzen diesen Nachweis nicht. Fehlt er, bleibt die Abnahme offen.
