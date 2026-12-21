# Architektur und Bestandsprüfung

## Befund aus dem ersten Repository
Stichtag 21.12.2026. Nur chris79az/walldorf-adventure. [main](https://github.com/chris79az/walldorf-adventure/blob/main/wrangler.jsonc) enthält keine D1-Bindung. Für ZAP ist der Inhalt aus [PR 81](https://github.com/chris79az/walldorf-adventure/pull/81) am Commit b684803ff83108ba20eab53f53dc22f587377bac maßgeblich für diese Inventur, kein freigegebener Produktivstand.

[ZAP-Konfiguration](https://github.com/chris79az/walldorf-adventure/blob/b684803ff83108ba20eab53f53dc22f587377bac/wrangler.zap-koffer.jsonc) und [Testkonfiguration](https://github.com/chris79az/walldorf-adventure/blob/b684803ff83108ba20eab53f53dc22f587377bac/wrangler.jsonc) binden ROOMS an die SQLite-Klasse AdventureRoom. Der [Worker](https://github.com/chris79az/walldorf-adventure/blob/b684803ff83108ba20eab53f53dc22f587377bac/worker.mjs) definiert die Tabellen über this.ctx.storage.sql. **Kein direkt übernehmbares D1-Schema in diesen Quellen.** Geprüft wurden Konfiguration und Tabellendefinitionen. Live-Daten, Cloudflare-Konto und Exportfähigkeit wurden nicht geprüft. Keine Daten verändert.

| Altbestand / Schlüssel | Übernahmeentscheidung für V3 |
|---|---|
| players / code | Namen als Anzeige. Alte Kennung über geprüfte Zuordnung auf family_id und player_id abbilden. Unklare Profile zur manuellen Klärung zurückstellen. |
| school / player + word | en, de, book, unit, source, added und removed erhalten. Buch und Unit sind Spalten. Eigene IDs für Wörter und Unit-Zuordnungen einführen. Gelöschte Wörter nicht reaktivieren. |
| school_files / player | Hash und Zeitpunkt als Importnachweis behandeln. Kein Lernfortschritt. |
| answers / id | Spieler, Wort, Ergebnis, Eingabe, Level und Zeit nur nach geprüfter Zuordnung importieren. Eindeutiger Herkunftsschlüssel je Quelle und Datensatz. |
| progress / player + word | seen, ok, bad, box, last, due erhalten. Nicht zusätzlich aus bereits verbuchten Antworten aufaddieren. |
| saves / player + episode | Alte Spielstände übernehmen. Versionierten Konverter für Profil, Kapitel, Raum, Gegenstände und Fortschritt vorsehen. Konvertierten Snapshot validieren und probeweise laden. Bei Mehrdeutigkeit anhalten und Christoph fragen. Niemals das Original löschen oder überschreiben. |
| Elternzugang | Im Worker als Secret PARENT_PIN_HASH referenziert. Keine PIN-Tabelle übernehmen. V3 erhält getrennte Einrichtung je Familie. |

### Migrationsprüfung in 04
Zuerst isolierter Test mit synthetischen Profilen. Vor Echtdatenübernahme autorisierten Export und Sicherung prüfen. Kein Schreibzugriff auf die Quelle. Profilzuordnung, verwaiste Schlüssel, Löschmarkierungen, Unit-Summen, Antworten und Lernzähler je Profil vergleichen. Zweiter Import muss ohne Duplikate bleiben. Bei Abweichung abbrechen, Testziel verwerfen und Ursache klären. Keine automatische Übernahme persönlicher Daten.

## Inhalte und Design
- [Manifest](https://github.com/chris79az/walldorf-adventure/blob/b684803ff83108ba20eab53f53dc22f587377bac/environments.json) führt signal, ecuador, doener, pause, demo-fundbuero, demo-sap-zap, pruef-koffer, pruef-kiste und zap-koffer. Signal und Ecuador bleiben spätere Geschichten. Nur ZAP ist Referenzkapitel. Andere Inhalte bleiben erhalten.
- [ZAP-Koffer](https://github.com/chris79az/walldorf-adventure/blob/b684803ff83108ba20eab53f53dc22f587377bac/public/levels/zap-koffer/level.mjs) führt von der SAP-Kantine über den Ladeparkplatz zum ZAP. Vertauschte Koffer, Adapter, Heckklappe und London-Anruf bilden die Handlung. Carlos, Mama Alex und Schwester Chani sind die zentralen Figuren. Opa gehört zum weiteren Figurenbestand. Texte und Hinweise vor Übernahme mit den Bildern abgleichen.
- 18 referenzierte WebP-Dateien unter public/levels/zap-koffer/ am Prüfstand als Binärdateien abgerufen. Räume kantine, parkplatz, zap. Finale abschluss. Weitere Bilder training, demo, zettel, lampe, adapter, tuete, frei, heck, fund, details, anruf, dunkel, hell, glocke. Dateinachweis ersetzt keine Freistellungs-, Rechte- oder Sichtprüfung. Familienfiguren nur in freigegebenen Ansichten übernehmen.
- [Schulwortdatei](https://github.com/chris79az/walldorf-adventure/blob/b684803ff83108ba20eab53f53dc22f587377bac/public/schulwoerter/carlos.txt) enthält 445 nicht auskommentierte Paare mit 445 verschiedenen englischen Schlüsseln nach Trimmen und Kleinschreibung. Units 1–8 jeweils 58, 57, 59, 55, 61, 53, 73, 26 plus 3 unregelmäßige Verben. Dies ist der Dateibestand, keine Live-Zählung. Zulässige Mehrwortformen vor der Auswahl für Einzelwortübungen getrennt prüfen. Alte Satzaufgaben ausschließen.
- [Freigegebener Entwurf der SAP-Kantine](docs/design/SAP-Kantine-V3.png) ist maßgeblich für V3. Für die Laptop-Aufteilung bleibt die frühere Vorlage ergänzend erhalten.
- [Frühere GUI-Vorlage](https://github.com/chris79az/walldorf-adventure/blob/b684803ff83108ba20eab53f53dc22f587377bac/docs/design/Walldorf-Adventure-freigegebener-Originalentwurf.webp), Blob c242a5d1003c5a7097fe96744a0bd878d322ce37.

## Modulverträge
| Bereich | Vertrag |
|---|---|
| packages/schema | Zod ist die Quelle für Typen und exportiertes JSON-Schema. Struktur, IDs, Referenzen, Medien, Koordinaten und Übergänge prüfen. |
| packages/adventure-core | Reines TypeScript. resolveCommand(state, chapter, command) liefert Folgezustand und Ereignisse. Gleiche Eingabe ergibt gleiches Ergebnis. Kein DOM, Netz, Zufall oder Zugriff auf die Uhr. Solver verwendet dieselben Regeln. |
| packages/web-client | Vite, HTML/CSS, SVG. Übersetzt Touch und Maus in Befehle und zeichnet Zustand und Ereignisse. Kein eigener Rätselstand. |
| packages/vocab-core | Bewertet zugelassene Varianten, erzeugt eindeutige Optionen und Lernresultate. Keine Schreibrechte am Abenteuerstand. |
| packages/backend | Cloudflare Worker authentifiziert und prüft Mitgliedschaft. Ein Durable Object je Sitzung serialisiert Spielzüge und speichert den gültigen Snapshot dauerhaft. D1 ist das geplante Ziel für Familien, Profile, Wörter, Units, Versuche und Lernstatistik. |

### Inhaltsschnittstelle
### Entwicklungsumgebung 03A–03C · Zielarchitektur
Die bisherigen Kapiteldateien und der spezialisierte Webclient sind Ausgangsstand. Folgende Trennung ist vor Paket 04 umzusetzen und nachzuweisen.

| Inhalt unter `content/chapters/<id>/` | Verantwortung |
|---|---|
| `chapter_logic.json` | Autor oder KI pflegt Szenen, Objekte, Regeln, Dialoge, Hinweise, Zustände, Alternativen, Abschluss und Vokabel-Auslöser. |
| `scene_geometry.json` | Der Geometrie-Editor pflegt Flächen, Hindernisse, Perspektivskala, Tiefenstaffelung, Positionen, Größen, Anker, Zielpolygone und Standpunkte je Zustand. |
| `assets/` | Hintergründe, freigestellte Figuren, Gegenstände, Nahaufnahmen und deckungsgleiche Zustandsbilder. |

**Datenvertrag.** Zod in `packages/schema` ist die einzige gepflegte Definition. Daraus TypeScript-Typen und `chapter.schema.json` mit Teildefinitionen für beide Eingabedateien erzeugen. Engine, Editor, Validator und KI-Anleitung verwenden dieselbe Version. Keine manuelle Schemakopie. Die automatische Prüfung kontrolliert zusätzlich dateiübergreifende Regeln, die das exportierte Schema allein nicht ausdrückt.

**Zuordnung.** Stabile `sceneId`, `objectId` und `hotspotId` verbinden die Dateien unabhängig von Namen und Reihenfolge. Beim Laden beide Dateien einzeln prüfen, dann Referenzen auflösen und ein gemeinsames Laufzeitmodell erzeugen. Fehlende, mehrdeutige oder verwaiste Zuordnungen mit Szene, ID und Feld melden. Änderungen an Dialogen schreiben keine Geometrie. Der Editor exportiert nur Geometrie und erhält unberührte Szenen.

**03A · Renderer und Objektbibliothek.** Wiederverwendbare Objekttypen liefern Standardverhalten und Antworten. Instanzen beschreiben ID, Typ, Bilder, erlaubte Aktionen, Kombinationen, Voraussetzungen und Folgen. Die Geometrie ergänzt Fußpunkt, Größe, Auflagefläche und erreichbaren Interaktionspunkt. Aus demselben Spielzustand entstehen Sichtbarkeit, Bildvariante, Inventar, Karte, Fortschritt und aktive Trefferflächen. Der Renderer übernimmt Laufwege, Animation, Skalierung und Verdeckung. Keine Szenen-IDs, Dialogtexte oder Sonderfälle im allgemeinen Client oder Kern.

**03B · Prüfung.** Validator und vorhandener Solver nutzen die gleichen Regeln wie das Spiel. Vom Start erreichbare Zustände und Rückwege zum Ziel auswerten. Fehler mit reproduzierbarer Aktionsfolge ausgeben. Suchlimit oder unvollständige Prüfung erlauben keine grüne Freigabe. Prüfmaßstab siehe REQUIREMENTS.md.

**03C · Geometrie.** Den lokalen Hotspot-Helfer zum Laden, Bearbeiten und erneuten Exportieren der Geometrie erweitern. Hintergrund, begehbare Flächen, Hindernisse, Ablageflächen, Perspektive, Objektgrößen, Standpunkte und Trefferflächen gemeinsam anzeigen. Keine Dialog- oder Rätselbearbeitung. Die spielbare Vorschau verwendet denselben Renderer wie das Spiel.

- Kopf mit schemaVersion, id, revision, title, startScene und Abschlussbedingung. Szenen definieren Bild, Ausgänge, Kartenziele, Wege, Fußpunkte, Figuren, Ziele und Sichtbedingungen.
- Ein Ziel enthält ID, Namen, Polygon und Anker für das goldene, schwarz umrandete Fadenkreuz. Beide folgen der Transformation bewegter Figuren. SVG viewBox 0 0 1000 1000. Pointer über die inverse Bildschirmtransformation umrechnen. Sortierung nach Fußlinie mit stabiler ID bei Gleichstand.
- Jeder Gegenstand hat genau einen Ort, etwa Szene, Inventar, Figur oder verbraucht. Darstellung und aktive Ziele leiten sich daraus ab. Regeln verbinden Verb, erstes und optional zweites Ziel mit Bedingungen und Effekten. Erlaubt sind Datenoperationen wie Ort wechseln, Flag setzen, Dialog auslösen und Lernanlass melden. Keine eingebetteten Skripte. Fehlende Ziele und identische Befehlsbedingungen ablehnen.
- Beispielszenario für den Testentwurf: Nehmen des Zettels in der Kantine verschiebt ihn ins Inventar. Ansehen liefert einen Hinweis. Benutzen mit einem passenden Ziel am Parkplatz setzt genau ein Flag. Wiederholen darf keinen zweiten Gegenstand erzeugen. Das ist eine Testvariante, keine Änderung der vollständigen Geschichte.
- Snapshot enthält Formatversion, Kapitel-ID und Revision, Raum, Objektorte, Flags, Dialogstand, Abschluss und fortlaufende Zugnummer. Unbekannte Versionen kontrolliert ablehnen, niemals still zurücksetzen.

## Familiengeräte und Sitzungen
Kinder wählen nur ihren Spielernamen, ohne Code, Link oder Freischaltung durch Eltern. Server ordnet den ausgewählten Eintrag einer stabilen Profil-ID zu und erstellt eine Sitzung. Keine dauerhafte Gerätebindung. Bei Namensgleichheit unterscheidbare Anzeigenamen verwenden. Namenswahl ist kein Identitätsnachweis. Auswahl auf den Spielkontext beschränken, keine globale Profil- oder Statistikliste. Elternfunktionen separat per PIN mit Versuchslimit schützen.

Erstes Release nur Einzelspieler. Folgendes Sitzungsmodell gilt erst für die spätere Multiplayer-Erweiterung. Solo und Team laufen online über denselben Speicherpfad. Alle im selben Raum, Inventar gemeinsam. Der Client sendet Aktions-ID, erwartete Revision, Verb und Ziele. Server prüft Profil und Sitzung, verwirft veraltete Züge mit aktuellem Stand und beantwortet Wiederholungen ohne erneute Wirkung. Erst speichern, dann an alle verteilen. Nach Verbindungsabbruch Snapshot neu beziehen. Keine zweite maßgebliche Kopie in D1.

Ein Lernanlass wird mit dem Spielzug gesichert und je berechtigtem Profil separat zugestellt. Versuch und XP je Sitzung, Anlass und Profil einmalig verbuchen. Bei Übertragungsfehler erneut zustellen, bereits gewertete Antworten nicht erneut zählen. Kein Zurückrollen des Spielzugs bei Lernfehlern. Elternstatistiken bleiben profilgebunden.

### Lernpflicht und Umfang
„Kurz üben“ erzeugt pro teilnehmendem Profil fünf feste Wort-IDs und einen gespeicherten Antwortstand. Je Position genau ein Versuch. Keine leeren Antworten oder Überspringen. Bei Fehler 0 XP und richtige Lösung anzeigen. Der auslösende Zug bleibt gespeichert. Fortsetzung nach fünf Antworten unabhängig vom Ergebnis. Teamregel bei Verbindungsabbruch vor der späteren Multiplayer-Erweiterung klären. Fotoimport für Schulwörter liegt außerhalb von V3.

## Laufzeitmodell des Kerns (Schema 1)

Autoren verwenden Schema 2 nach [KAPITEL_FORMAT.md](docs/KAPITEL_FORMAT.md). Dieses Modell entsteht beim Laden automatisch. Das frühere Kapitel `zap-test` liegt jetzt mit erfundenen IDs in `tests/fixtures/test-kern`, Pfade und Befehle in diesem Abschnitt beschreiben den Stand vor 03A.
Node 24 verwenden. Mit `npm ci` installieren. `npm run check` prüft Typen, Tests und alle Kapitel und schreibt das öffentliche Schema nach `dist/chapter.schema.json`. GitHub Actions stellt es als Artefakt kapitel-schema bereit. Bei der Integration ist die Prüfung im PR gegen staging maßgeblich.

1. [Beispiel](content/chapters/zap-test/chapter.json) mit assets in eigenen Unterordner kopieren. Ordnername und id müssen gleich sein. IDs beginnen mit einem Kleinbuchstaben, danach sind auch Ziffern und Bindestriche erlaubt.
2. Start, Räume, Standpunkte und Zielpolygone definieren. Ziele haben kapitelweit eindeutige IDs. Jeder Ausgang benennt ein lokales Ziel sowie Zielraum und dortigen Einstiegspunkt. Die SVGs sind Geometriedaten für den Test. Keine Demo.
3. Gegenstand und zugehöriges Ziel teilen ihre ID. Startort ist Raum-ID, inventory oder consumed. Regeln wählen verb und target, optional with und Bedingungen. Mehrere Regeln werden in Dateireihenfolge geprüft. effects enthält ausschließlich move, say, flag, clear oder practice. Beispiel: nehmen + zettel verschiebt nach inventory. benutzen + zettel + leser prüft den Zettel. Die Bestätigung setzt fertig und verweist auf unit-1.
4. `npm run schema` prüft die Kapitel und exportiert das JSON-Schema. Die Strukturprüfung allein erkennt keine fehlenden Medien oder Querverweise. Dafür ist der zweite Prüfschritt im selben Befehl erforderlich. Die Lösbarkeit gehört in Paket 02.

Schema 1, Testkapitel Revision 2. requires, unless und inInventory erlauben Listen oder eine einzelne ID. blocked liefert den Sperrgrund. clear entfernt ein Flag. Dialoge mit choices bieten Antwort-IDs mit Text und Effekten. say kann zum nächsten Dialog verzweigen. Das optionale after mit flag und dialogue ersetzt bei gesetztem Flag die Antwort. Maßgeblich ist der Zustand an der Stelle des Effekts. Pro Schritt darf sich jeder Objektort und jedes Flag nur einmal ändern. Leere Antwort-Effekte beenden das Gespräch. Gehen nutzt Punkte, Ziele und Ausgänge ohne gesonderte Regel. Geben erfordert einen Empfänger und verbucht die Übergabe als consumed. Ein Gegenstand liegt genau an einem Ort. Bei einer Ablage in einem Raum muss es dort ein entsprechendes Ziel geben.


### Regeln, Kombinationen und Kurzantworten

Alle Einträge in requires müssen gesetzt sein, alle in unless fehlen, alle in inInventory im Inventar liegen. Leere Listen schränken nichts ein. Die erste vollständig passende Regel gewinnt. Spezifische Fälle gehören vor die allgemeine Antwort. Der Validator erkennt unbekannte IDs, widersprüchliche Flags und identische Bedingungsmengen auch bei vertauschter Listenreihenfolge.

Beispiel für einen Dialogausschnitt mit vier Phasen. Die verwendeten IDs müssen im jeweiligen Kapitel definiert sein.

```json
[
  {"verb":"reden","target":"chani","requires":["rueckgabe"],"effects":[{"type":"say","dialogue":"danke"}]},
  {"verb":"reden","target":"chani","requires":["laufband","abgegeben"],"unless":["rueckgabe","fertig"],"inInventory":["zettel"],"effects":[{"type":"say","dialogue":"bereit"}]},
  {"verb":"reden","target":"chani","requires":["laufband"],"effects":[{"type":"say","dialogue":"licht"}]},
  {"verb":"reden","target":"chani","effects":[{"type":"say","dialogue":"frage"}]}
]
```

Benutzen vergleicht beide Reihenfolgen innerhalb derselben Regelreihenfolge. Der angegebene zweite Szenenpartner ist der bevorzugte Laufpunkt. Geben bleibt gerichtet. Bei direkter und kombinierter Nutzung desselben Objekts wählt ein normaler Tipp die verfügbare direkte Aktion. Für die Kombination übergibt der Aufrufer `{pick: id, combine: true}`. Unter Gehen wird ein Inventartipp bereits in select und auch bei direkter Befehlsübergabe zu Ansehen.

Für ein Szenenziel oder einen Gegenstand genügt etwa `"answers": {"drücken": "Der Sandsack gewinnt."}`. Ein passender Regelablauf oder expliziter Sperrgrund hat Vorrang. Ohne Regel gilt die Zielantwort vor dem Standardtext. Für wiederholte Ablehnungen übergibt der Client als viertes Argument von resolveCommand einen lokalen Variantenindex. Ohne Angabe dient die Zugnummer der Textauswahl. Der Text beeinflusst weder Spielfortschritt noch Lösbarkeit.

### Befehl und Spielstand
Der Einstieg liegt in [packages/adventure-core/index.ts](packages/adventure-core/index.ts). Nur geprüfte Kapitel an start und resolveCommand übergeben. select hält Verb und erste Auswahl lokal. Ein vollständiger Befehl hat verb, target und optional with. Ein offener Dialog akzeptiert nur answer mit Antwort-ID oder cancel. Eine Ablehnung behält den Stand und enthält einen Grund. Bei sichtbaren Zielen enthält events zuerst walk zum abweichenden Standpunkt und danach reply mit dem Text. Die Bewegung gilt nur für die Darstellung. Bei Inventar oder gleichem Standpunkt entfällt walk. Ungültige Spielstände, verborgene Ziele oder unzulässige Dialogeingaben liefern keine Darstellungsereignisse.

Ein gültiger Zug liefert eine neue Zustandskopie mit erhöhter Zugnummer. Ereignisse für Laufweg, Eingang, Übergabe, Text, Übung und Abschluss werden als Daten ausgegeben. practice meldet den Anlass an die spätere Lernintegration. Erst nach fünf Antworten darf diese den nächsten Spielabschnitt zeigen. Die Auswertung selbst gehört zu 04.

save erzeugt einen JSON-Snapshot, restore prüft Version, Kapitel, Revision, Raum, Wegpunkt, Objektorte, Flags, Dialog, Abschluss und Zugnummer. Keine automatische Rücksetzung bei Fehlern. Das Format speichert keine Eingabeentwürfe. Der Snapshot ist ein Datenaustauschformat und ersetzt weder die Persistenz noch die spätere Altstandskonvertierung.

### Automatische Durchspielprüfung
`npm run solve` prüft das Referenzkapitel, `npm run solve -- content/chapters/<id>` ein anderes Verzeichnis. `npm run check` führt die Prüfung für ZAP zusätzlich zu Typen, Tests und Schemaexport aus.

Der Solver ruft resolveCommand für alle Regelbefehle, Laufziele, Antworten und Abbrüche auf. Abgelehnte Aktionen verändern nichts. Er fasst Zustände mit identischen spielrelevanten Daten zusammen. Nur die Zugnummer entfällt, weil keine Regel davon abhängt. Bei einer künftigen zeit- oder zugabhängigen Regel muss der Suchschlüssel entsprechend erweitert werden.

Breitensuche liefert einen kürzesten Weg. Rückwärtssuche ab sämtlichen Abschlüssen bestimmt alle Zustände mit mindestens einem Weg zum Ziel. deadEnds zählt jeden erreichbaren Zustand ohne solchen Weg, auch in Kreisläufen. example zeigt einen Weg in die Sackgasse. Bei 10.000 Zuständen und weiteren unbekannten Folgezuständen meldet der Solver complete=false und deadEnds=null. In diesem Fall, bei Unlösbarkeit oder bei Sackgassen scheitert die Prüfung. Die Aussage gilt für die geprüfte Kapitelfassung und ihre Adventure-Logik. Gerätebedienung und spätere Lernintegration sind eigene Prüfungen.

## Paket 03A · Stand des Umbaus auf Schema 2
Branch `claude/03a-engine`. Der frühere Client für zwei fest programmierte Räume ist entfernt, sein letzter Stand liegt auf `feature/03-originaloberflaeche`.

| Datei | Aufgabe |
|---|---|
| `packages/schema/v2.ts` | Zod-Definition für `chapter_logic.json`, `scene_geometry.json` und `character.json`. `assemble` prüft beide Kapiteldateien gemeinsam und erzeugt das Laufzeitmodell für den unveränderten Kern. |
| `packages/geometry/path.ts` | Wegsuche auf begehbaren Flächen um Hindernisse. Client und Prüfung nutzen dieselbe Funktion. |
| `packages/web-client/load.ts` | Findet Kapitel und Figuren über ihre Ordner. Auswahl mit `?kapitel=<id>`, sonst das erste. |
| `packages/web-client/scene.ts` | Zeichnet Hintergrund, Figur, Vordergrund und Ziele nur aus Daten. |
| `packages/web-client/app.ts` | Bedienung und Verbindung zum Kern. |
| `tools/preview/` | Zugangsschutz und Konfiguration der Testadresse `walldorf-claude-03a`. |

**Geometrie.** Koordinaten sind Bildpunkte des Hintergrunds gemäß `size`. `perspective` nennt für zwei Höhen die Bildpunkte je Zentimeter, dazwischen wird linear gerechnet. `foreground` beschreibt Teile des Hintergrunds, hinter denen eine Figur verschwindet, sobald ihr Fußpunkt über `base` liegt. `stand` ist der feste Standpunkt je Objekt. Freies Laufen ändert den Spielstand nicht.

**Texte und Laufziel.** Antippen des Textfelds oder Loslaufen schließt den aktuellen Text, danach folgt ein wartender. Das Textfeld hat eine feste Höhe. Die Bedienung erklärt der Client nur beim allerersten Start, der Merker liegt im Browser unter `walldorf.v3.bedienung`. Bei freiem Laufen zeigt ein goldener Punkt das tatsächliche Ziel.

**Entwurf.** Ohne `finish` lässt sich ein Kapitel laden, gilt aber als Entwurf und ist nicht freigebbar.

**Objektzustände.** Die Logik legt mit `when` fest, wann ein Zustand gilt. Die Geometrie liefert dazu Bild, Trefferfläche und Zeichen. `current` wählt alle drei gemeinsam.

**Spielstand.** Ein Schnappschuss je Kapitel unter `walldorf.v3.<kapitel-id>` im Browser, gespeichert nach jedem gültigen Zug. Passt er nicht zur Fassung, bleibt er liegen und das neue Spiel wird nicht gespeichert. `previous` im Kapitel erlaubt die Übernahme älterer Stände, auch dabei bleibt das Original erhalten.

**Prüfung.** `npm run check` prüft Typen, Tests und alle Kapitel und bricht bei Sackgassen ab. Kapiteltests liegen in `content/chapters/<id>/tests`, Engine-Tests nutzen nur erfundene Daten in `tests/fixtures`. Ein Test sucht alle Kapitel-IDs in `packages`, `tools` und `tests`. Das Beispiel in der [Schnittstellen-Doku](docs/KAPITEL_FORMAT.md) wird mitgetestet. Bildnachweise stehen in [BILDER.md](docs/BILDER.md).

**Offen.** Abnahme auf dem iPhone in Safari. Danach 03B.

**Lokaler Aufbau** mit Node 24. Ein autorisierter Checkout von `chris79az/walldorf-adventure` am Stand `b684803ff83108ba20eab53f53dc22f587377bac` liefert GUI, Figuren und einzelne Inventarbilder unter `assets/privat`. Beides bleibt durch `.gitignore` außerhalb des öffentlichen Repos.

```sh
npm ci
npm run ui:import -- /pfad/zum/ersten-repo
node content/import.mjs /pfad/zum/ersten-repo
npm run ui:dev
```

**Hotspots** lassen sich weiter mit `tools/hotspot-editor.html` zeichnen. Der Umbau zum Geometrie-Editor ist 03C.

## Zielbild für Paket 03
Die vier Bedienelemente übersetzen Eingaben in die neun bestehenden Kernbefehle. Nehmen, Ansehen und Reden sind direkte Aktionen. Gehen erfolgt automatisch oder durch Bodentipp. Benutzen berücksichtigt Ziel, Zustand und deklarierte Interaktionen. Eine geschlossene Klappe geöffnet, eine offene geschlossen und eine Taste gedrückt. Die Kombination aus Inventarauswahl und Ziel ergibt je nach Regel Geben oder Benutzen. Geben ist gerichtet. Ein falscher Versuch erzeugt eine passende Antwort ohne automatische Rätsellösung. Die Spiellogik bleibt im Kern. Die Oberfläche zeigt den beabsichtigten Befehl.

### Bildaufbau und räumliche Regeln
1. Zuerst ein vollständiges Szenenbild mit allen Gegenständen abstimmen. Erst danach bewegliche Elemente daraus freistellen und den Hintergrund an der Entnahmestelle sauber ergänzen. Unbewegliche Motive bleiben im Hintergrund. Für Klappen und Türen deckungsgleiche Zustandsbilder mit identischer Kamera und ausreichend Öffnungsraum vorsehen.
2. Je Szene Horizont, Fluchtpunkte, Lichtquelle, Schattenrichtung, Maßstab nach Tiefe und begehbare Flächen festlegen. Pro Objekt geprüfte Position, Größe, Ausrichtung, Kontaktpunkt, Auflagefläche und Referenzansicht hinterlegen. Platzierung nur an freigegebenen Orten. Bei fehlender Zuordnung die Szene zur Korrektur melden. Keine automatische Ersatzposition, schwebenden Objekte, weißen Ränder oder vereinfachten SVG-Ersatzgrafiken. SVG bleibt für Interaktion und Überlagerung geeignet.
3. Figuren folgen erreichbaren Wegpunkten auf freien Bodenflächen, umgehen Möbel und stoppen vor dem Ziel. Laufanimation und Blickrichtung folgen der Bewegung und dem Gesprächspartner. Größe aus der Fußposition in der Szene ableiten. Fußlinien und Vordergrundmasken bestimmen die Verdeckung. Kontakt- und Schlagschatten sowie Kostümvarianten an dieselbe Perspektive binden. Keine sichtbaren Positionssprünge.
4. Zusammengesetzte Ansicht mit der Vorlage vergleichen. Beim Aufnehmen verschwinden Objekt, Schatten und Ziel gemeinsam. Beim Öffnen wechseln Bild und Trefferfläche synchron. Der tatsächliche Spielstand bestimmt die Darstellung.
