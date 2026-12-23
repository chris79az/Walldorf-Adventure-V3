# Kapitelformat · Schnittstelle für Autoren

Ein Kapitel besteht aus zwei Dateien und einem Bilderordner. Programmieren ist nicht nötig. Welche Felder es gibt, steht in `chapter.schema.json`. Diese Seite erklärt, **was sie bewirken**.

```
content/chapters/<kapitel-id>/
  chapter_logic.json     Geschichte, Rätsel, Dialoge, Texte
  scene_geometry.json    Positionen, Größen, Laufflächen
  assets/                Bilder
content/characters/<figuren-id>/
  character.json         Figur, in allen Kapiteln nutzbar
```

**Stand:** 22.12.2026, verbindlich für alle Kapitel.

## Vor dem Bauen

Zuerst das Drehbuch schreiben und freigeben lassen, dann die Dateien. Der Prüfer erkennt Fehler in der Technik, aber keine Widersprüche in Geschichte oder Bild. Jede Frage muss sich klar beantworten lassen. Sonst das Rätsel ändern.

**Geschichte, für jedes Rätsel**

- Warum gibt es das Problem? Passt es zu Tageszeit, Ort und Wetter im Bild?
- Warum hilft keine der anwesenden Figuren sofort? Der Grund muss einleuchten und nicht nur das Rätsel verlängern.
- Warum löst genau dieser Gegenstand das Problem? Gäbe es im Bild etwas Naheliegenderes?
- Woher weiß die Figur, was sie sagt? Behauptet sie etwas, das sie noch nicht wissen oder sehen kann?
- Ist jeder Gegenstand frei, sobald der Spieler weiß, wofür er ihn braucht? Egal, von wem der Hinweis kam.
- Wo ist am Ende jeder Gegenstand? Geliehenes wird zurückgegeben, Versprochenes eingelöst.
- Verrät ein früher Satz schon die Auflösung? Namen und Zusammenhänge erst nennen, wenn der Spieler sie entdeckt.

**Handlung, für jeden Schritt.** Der naheliegende Knopf muss genügen. Umständlichere Wege dürfen zusätzlich gehen.

- Was man liest, entdeckt oder vergleicht: **Ansehen**.
- Was man einsteckt: **Nehmen**, auch aus einer Tasche oder Schublade.
- Ist der passende Gegenstand schon dabei: **Benutzen** direkt auf das Ziel, ohne ihn erst im Inventar anzutippen.
- Was man jemandem zeigt, erzählt oder gibt: **Reden** genügt. Hat die Spielfigur das Gesuchte dabei, übergibt sie es im Gespräch.
- Was man gelesen hat, gilt als bekannt, auch wenn man es nicht eingesteckt hat.
- Eine Person sagt alles, was gerade zu sagen ist, in **einem** Gespräch. Niemand muss sie zweimal ansprechen, wenn dazwischen nichts Neues passiert ist.
- Gehören zwei Stellen für den Spieler zusammen, etwa Auto und Kofferraum, antworten beide sinnvoll.
- Verschwindet etwas aus dem Bild oder aus der Tasche, sagt jemand, was damit passiert. Auch dann, wenn der Spieler es nie eingesteckt hat.
- Wer eine Frage stellt, gibt einen Hinweis, wo die Antwort zu finden ist.

**Andere Reihenfolge.** Jeden Satz mit dem prüfen, was der Spieler schon weiß oder getan hat:

- Fragt die Figur nach etwas, das sie längst gefunden hat?
- Kehrt der Spieler mit einem ungelösten Problem zu einer Person zurück, hilft ihm ihr Satz dann weiter?
- Stimmt der Satz mit dem überein, was gerade im Bild zu sehen ist?

**Bild, für jeden Ort**

- Ist alles zu sehen, wovon die Texte sprechen? Stimmen Licht, Farbe, Anzahl und Zustand?
- Sagt kein Text, dass man durch eine Tür oder einen Ausgang im Bild gehen soll? Orte wechselt man nur über die Karte.
- Verdeckt kein goldenes Zeichen das, worauf es zeigt?
- Stimmen die Größen zu Figuren und Umgebung? Ist jeder Gegenstand auf dem Handy erkennbar und nicht verdeckt?
- Steht jedes eingesetzte Bild glaubwürdig im Raum? Es darf nicht auf einem ähnlichen Gegenstand des Hintergrunds kleben.

Fehlt ein passendes Bild, melden. Nicht mit einem unpassenden bauen.

## 1. IDs

- Kleinbuchstaben, Ziffern und Bindestrich, beginnend mit einem Buchstaben. Ordnername und `id` des Kapitels sind gleich.
- Beide Dateien sind nur über IDs verbunden. Objekte, Szenen, Zustände und Dialoge werden immer mit ihrer ID genannt.
- **Reserviert** und als ID verboten: `inventory`, `consumed`, `none`, `unfinished`. IDs mit `test-` sind nur für Beispiele und Tests.

## 2. Objekte

| `type` | Bedeutung | Pflichtangaben |
|---|---|---|
| `item` | Gegenstand, den man einstecken kann | `start`, `icon` |
| `figure` | Person | `scene`, `character` |
| `scenery` | Teil der Szene, etwa Tür oder Automat | `scene` |
| `exit` | Verbindung zu einem anderen Ort, nur über die Karte | `scene` |

**Wo ist ein Gegenstand?** Immer an genau einem Ort:

- `start` mit einer Szenen-ID: liegt dort
- `start: "inventory"`: von Anfang an dabei
- `start: "none"`: entsteht erst später, zum Beispiel durch Kombinieren
- `consumed`: verbraucht oder weggegeben, nur als Ziel einer Regel

`visibleIf` blendet ein Objekt erst ein, wenn dieser Zustand gesetzt ist.

**`answers`** sind kurze Antworten je Aktion, wenn keine Regel greift, zum Beispiel `{"ansehen": "Ein alter Hebel."}`. Jedes sichtbare Objekt braucht eine Antwort oder Regel für `ansehen`, jede Figur eine für `reden`. Bei Figuren auch eigene Sätze für `nehmen` und `benutzen` schreiben, sonst redet das Spiel über sie wie über einen Gegenstand. Ausgänge brauchen keine.

Ein `item` ohne Regel für `nehmen` ist erlaubt. Dann erklärt `answers.nehmen`, warum es liegen bleibt. Steckt etwas in einer Kulisse, etwa einer Tasche oder Schublade, darf `nehmen` auch auf die Kulisse zielen und den Gegenstand ins Inventar legen.

**`states`** ändern das Aussehen. Der erste Eintrag, dessen `when` zutrifft, gilt. Ein letzter Eintrag mit `{}` gilt immer. So kann ein Objekt auch ganz aus Zustandsbildern bestehen, ohne im Hintergrund gemalt zu sein. Wechselt eine Person oder ein Ding Platz und Haltung, zwei Objekte mit je einem `visibleIf` anlegen und beim Wechsel den einen Zustand mit `clear` zurücknehmen, den anderen mit `flag` setzen. Bild, Trefferfläche und goldenes Zeichen dazu stehen in der Geometrie.

## 3. Aktionen

Der Spieler sieht vier Knöpfe: **Nehmen, Ansehen, Reden, Benutzen**. Regeln kennen neun Aktionen:

| `verb` | Wie der Spieler sie auslöst |
|---|---|
| `nehmen`, `ansehen`, `reden` | gleichnamiger Knopf, dann Objekt |
| `benutzen` | Benutzen, dann Objekt. Mit `with`: Gegenstand aus dem Inventar, dann zweites Ziel. |
| `öffnen`, `schließen`, `drücken` | Benutzen, dann Objekt. Das Spiel wählt die Aktion, deren Regel gerade erlaubt ist. |
| `geben` | Benutzen, Gegenstand aus dem Inventar, dann Figur. Gibt es für das Paar nur eine Regel mit `benutzen`, gilt diese. |
| `gehen` | Boden oder Karte. Dafür gibt es keine Regeln, sondern `exits`. |

**Antippen ohne Knopf:** Bei Gegenständen und Kulissen heißt das Ansehen, bei Personen Reden. Wer eine Person nur ansehen will, wählt vorher „Ansehen“. Ein Knopf leuchtet nur, wenn ihn der Spieler selbst gewählt hat.

## 4. Regeln

Eine Regel sagt: Wenn der Spieler `verb` auf `target` anwendet und die Bedingungen stimmen, passieren die `effects`.

**Reihenfolge:** Die Regeln werden von oben nach unten geprüft. **Die erste vollständig passende gewinnt.** Spezielle Fälle gehören nach oben, der allgemeine nach unten.

**Bedingungen.** Alles Angegebene muss gleichzeitig zutreffen. Jede nimmt eine ID oder eine Liste.

| Bedingung | Trifft zu, wenn |
|---|---|
| `requires` | alle diese Zustände gesetzt sind |
| `unless` | keiner dieser Zustände gesetzt ist |
| `inInventory` | alle diese Gegenstände im Inventar sind |

`blocked` ist der Sperrgrund: Diesen Satz sagt die Spielfigur, wenn die Bedingungen noch nicht stimmen. Er nennt, was fehlt („Dafür brauche ich den Schlüssel.“), nicht nur, dass es nicht geht.

**Kombinieren.** Bei `benutzen` mit `with` ist die Reihenfolge der beiden egal. Bei `geben` ist `target` der Gegenstand und `with` die Figur.

### Effekte

| `type` | Wirkung |
|---|---|
| `flag` | setzt einen Zustand aus der Liste `flags` |
| `clear` | nimmt ihn zurück. Der Abschluss lässt sich nicht zurücknehmen. |
| `move` | legt `item` an `location`: Szene, `inventory` oder `consumed` |
| `say` | zeigt einen Dialog. Mit `after` erscheint ein anderer Dialog, wenn der genannte Zustand gesetzt ist, egal wie lange schon. |
| `practice` | löst „Kurz üben“ mit fünf Wörtern für einen Bereich aus `units` aus |
| `word` | stellt danach eine einzelne Wortfrage. `en` nennt das Wort aus `words`. |

Die Effekte laufen der Reihe nach. **Grenzen pro Regel:** höchstens ein `say`, höchstens eine Wortübung (`practice` oder `word`), jeder Gegenstand und jeder Zustand nur einmal.

- `nehmen` muss einen Gegenstand als Ziel nach `inventory` legen, `geben` nach `consumed`.
- Soll eine Figur den Gegenstand ansehen, kurz benutzen oder ablehnen, ihn aber nicht behalten, passt `benutzen` mit der Figur in `with`. Der Spieler tippt dafür genau dasselbe.
- `ansehen` darf nichts bewegen.
- Neuer Gegenstand durch Kombinieren: Ausgangsteile nach `consumed`, den neuen mit `start: "none"` nach `inventory`.

### Welche Antwort erscheint?

1. Text der passenden Regel
2. `blocked` der ersten Regel für diese Aktion mit demselben `target` und demselben `with`
3. `answers` des Objekts
4. Standardantwort des Spiels, zum Beispiel „Das passt so nicht zusammen.“

Scheitert eine Regel nur an `unless`, sagt das Spiel „Das ist schon erledigt.“ Passt dieser Satz nicht, darunter eine eigene Regel für diese Lage anlegen.

Bei `geben` zählt zuerst `answers.geben` des Gegenstands, dann die der Figur. `answers` spricht immer die Spielfigur. Soll die andere Person selbst antworten, braucht es eine Regel mit `say`. Wählt der Spieler unter Benutzen einen Gegenstand aus dem Inventar, fragt das Spiel nach dem zweiten Ziel. `answers.benutzen` erscheint nur bei Objekten in der Szene.

## 5. Dialoge

Jeder Dialog hat `speaker` und `text`. Kurz halten: Bis etwa 90 Zeichen passen gut ins Textfeld. Bei längeren Texten wächst die Sprechblase nach oben über das Bild. Bilder und Name kommen von der Figur.

**Verzweigung.** Mit `choices` wählt der Spieler eine Antwort. Jede hat `id`, `text` und eigene `effects`. Ein `say` darin führt zum nächsten Dialog. Leere `effects` beenden das Gespräch. Der Spieler kann ein Gespräch jederzeit beenden und die Figur neu ansprechen, deshalb darf kein nötiger Hinweis nur einmal vorkommen.

`intro` ist der Dialog beim ersten Start.

## 6. Wörter üben

Beides startet als Effekt einer Regel oder Antwort. Der Spielzug ist dann schon gespeichert, Fehler halten das Abenteuer nie auf. Das Spiel stellt die Fragen, mischt die Antworten und zählt die Punkte. Der Autor legt nur Wort und Zeitpunkt fest.

| Effekt | Was passiert | Punkte |
|---|---|---|
| `{"type": "word", "en": "key"}` | Eine Frage im Spielfluss: drei Antworten, ein Versuch | 30 XP |
| `{"type": "practice", "unit": "werkstatt"}` | „Kurz üben“: fünf Wörter hintereinander, ohne Überspringen | 10 XP je Wort |

Falsch bringt 0 XP und zeigt die richtige Lösung. Für dasselbe Wort zählt je Art nur der erste Versuch am Tag.

- **Eindeutig:** Das deutsche Wort muss auch ohne Zusammenhang klar sein. „Zettel“ allein kann vieles heißen, „Abholzettel“ nicht.
- **Passend zur Geschichte:** Die Wortfrage gehört zu dem, was gerade in der Hand oder im Bild ist.
- **Nicht zu dicht:** Zwischen zwei Wortübungen liegt mindestens eine andere Aktion oder ein Ortswechsel.
- Jedes Wort und jeder Bereich kommt je Durchgang nur einmal, auch wenn der Spieler die Aktion wiederholt.
- Drei der fünf Wörter kommen aus dem Kapitel, zwei aus den Schulwörtern. Hat der Spieler eine Unit gewählt, kommen sie von dort.
- „Kurz üben“ wartet, bis der Text gelesen und weggetippt ist.
- Gespräche gehen vor. Die Übung kommt, sobald das Gespräch zu Ende ist.
- „Kurz üben“ gehört an den letzten Schritt, auf jedem Weg zum Ende. Danach öffnet sich der Abschluss sofort. Für unterwegs gibt es `word`.
- Wörter ohne `unit` nehmen an jeder Übung teil. So fragt die Übung am Ende das ganze Kapitel ab.
- „Kurz üben“ nimmt drei Wörter aus dem Kapitel und zwei Schulwörter, falsch beantwortete zuerst, dazu immer ein neues Schulwort.
- Im Reiter Vokabeln übt der Spieler mit „Jetzt üben“ freiwillig, so oft er will. Dafür ist im Kapitel nichts nötig.

## 7. Räume, Karte und Abschluss

- `exits` einer Szene nennen das Ausgangs-Objekt, die Zielszene `to` und dort den Ankunftspunkt `entry`.
- **Orte wechselt man nur über die Karte.** Ausgänge verbinden die Szenen, sind aber nie im Bild antippbar. Sie bekommen keinen Platz in der Geometrie, keine Regeln und keine Antworten. Jede Zielszene steht in `map`.
- Einen noch gesperrten Ort macht `visibleIf` am Ausgang. In `blocked` steht, was dafür noch fehlt.
- `arrival` ist der Dialog bei jeder Ankunft durch einen Raumwechsel.
- `map` listet die Orte. Erreichbar ist ein Ort, wenn aus der aktuellen Szene ein sichtbarer Ausgang dorthin führt. Sonst erscheinen `locked` und der Satz `blocked`. Ändert sich der Grund im Lauf der Geschichte, ist `blocked` eine Liste aus `when` und `text`, der erste passende gilt. Ein Ort ohne `scene` bleibt immer gesperrt und wirkt unfertig. Der Prüfer weist darauf hin. Beim Antippen des Orts, an dem man schon ist, sagt die Figur „Hier bin ich schon.“
- Ins Spiel kommt ein Kapitel erst mit seiner ID in `content/start.json`. Die Reihenfolge dort ist die Reihenfolge im Spiel. Nach „Geschafft!“ geht es mit dem nächsten weiter.
- `finish` ist der Zustand, der das Kapitel beendet. Ohne `finish` gilt es als Entwurf.
- Nach dem Abschluss kann sich der Spieler weiter umsehen: ansehen, reden und Orte wechseln. Verändern lässt sich nichts mehr, Nehmen und Benutzen antworten dann wie Ansehen. Eigene Sätze dafür kommen aus Regeln mit `requires` auf den Abschluss.
- **Der Abschluss beendet jedes Gespräch.** Der letzte Satz ist deshalb ein Dialog ohne `choices`.

## 8. Hinweise, Fortschritt und Wörter

`hints`, `progress.steps`, `solutions` und `states` benutzen `when`. Alles Angegebene muss zutreffen, ein leeres `{}` trifft immer zu.

| Feld in `when` | Trifft zu, wenn |
|---|---|
| `requires`, `unless`, `inInventory` | wie bei Regeln |
| `scene` | der Spieler in dieser Szene ist |
| `moved` | diese Gegenstände nicht mehr an ihrem Startort sind |

- `hints`: Der erste passende Hinweis erscheint. Der letzte sollte `{}` haben. Der Hinweis für den Abschluss steht auch im Fenster „Geschafft!“ und erzählt dort kurz, wie es ausgegangen ist.
- `progress`: Jeder zutreffende Schritt zählt, `total` ist die Gesamtzahl. Nur Zustände nennen, die bleiben, sonst sinkt der Fortschritt wieder. Und nur Schritte, die auf jedem Lösungsweg vorkommen, sonst steht bei „Geschafft!“ eine unvollständige Zahl.
- `solutions`: nur nötig, wenn das Kapitel mehrere Lösungswege haben soll. `when` beschreibt den Endstand, an dem man den Weg erkennt. Der Prüfer weist jeden Weg einzeln nach. Dafür darf am Ende eines Wegs nur genau ein Eintrag zutreffen.
- `words`: Wortliste im Reiter Vokabeln und Vorrat für alle Fragen, immer Wort zu Wort, britisches Englisch wie im Schulbuch. Jedes Wort und jede Bedeutung nur einmal. Mindestens fünf Wörter für `practice`, drei für `word`. Mit `unit` gehört ein Wort zu einem Übungsbereich. Hat ein Bereich keine eigenen Wörter, nimmt „Kurz üben“ alle Wörter des Kapitels. Mit `when` erscheint ein Wort erst in der Liste, wenn es in der Geschichte vorkam. Das ist Pflicht für jedes Wort, das sonst eine spätere Lösung verrät.
- `previous`: nur bei neuer Fassung eines Kapitels nötig. **Ändern sich Zustände, Gegenstände oder Schritte oder fällt ein Gespräch mit Auswahl weg, steigt `revision` um eins**, und die bisherige Fassung kommt mit `key` (`walldorf.v3.<Kapitel-ID>`), `chapter` und alter `revision` in `previous`. Sonst verlieren Spieler ihren Stand.
  - `adds` nennt der Reihe nach, wie ein alter Stand in der neuen Fassung aussieht: Trifft `when` zu, werden `flags` gesetzt, `clears` zurückgenommen und die Gegenstände in `consumed` verbraucht. `scene` versetzt die Spielfigur. Ein fertiges Kapitel muss danach die volle Punktzahl in `progress` haben.
  - Beispiel: `{"when": {"requires": "tuer-offen"}, "flags": "schluessel-benutzt"}`

## 9. Geometrie

Die Datei entsteht am einfachsten im [Editor](EDITOR.md).

Alle Angaben sind Bildpunkte im Hintergrund, `[x, y]` von links oben. `size` ist die Größe dieses Rasters und muss dasselbe Seitenverhältnis haben wie das Bild.

| Feld | Bedeutung |
|---|---|
| `perspective` | Zwei Höhen mit Bildpunkten je Zentimeter. Dazwischen und darüber hinaus wird gleichmäßig weitergerechnet, hinten wird alles kleiner. |
| `walkable`, `obstacles` | Begehbare Flächen und Hindernisse darin |
| `surfaces` | Ablageflächen. `pxPerCm` nur, wenn die Fläche einen eigenen Maßstab hat, etwa eine Theke. |
| `entries` | Ankunftspunkte. Der erste ist der Startpunkt. |
| `foreground` | Teile des Hintergrunds, hinter denen Figuren verschwinden, solange ihr Fußpunkt über `base` liegt |
| `label` | `true`, wenn der Szenenname nicht schon im Bild steht |

**`placements`**, ein Eintrag je Objekt und Szene:

| Feld | Bedeutung |
|---|---|
| `hotspot`, `marker`, `stand` | Trefferfläche, goldenes Zeichen und Standpunkt der Spielfigur. Immer Pflicht. |
| `image`, `at`, `widthCm`, `surface` | Pflicht bei Gegenständen, möglich auch bei Kulissen, die nicht im Hintergrund gemalt sind. `at` ist die Mitte der Unterkante und muss auf der Ablagefläche liegen. `at` und `widthCm` gelten für das ganze Bild samt durchsichtigem Rand. |
| `flat` | Liegt flach, ohne Schatten |
| `at`, `facing` | Bei Figuren: Fußpunkt und Blickrichtung. Ohne `at` ist die Figur schon im Hintergrund gemalt. |
| `blocks` | Bodenfläche, um die herumgelaufen wird, solange das Objekt da ist |
| `states` | Je Zustand `image` mit `box` `[x, y, Breite, Höhe]`, dazu bei Bedarf neuer `hotspot` und `marker`. Zustandsbilder liegen hinter allen Gegenständen und Figuren. |

Überlappen sich Trefferflächen, gewinnt das Objekt, das in `placements` weiter unten steht. Der Prüfer rechnet mit der Fläche des gerade gültigen Zustands.

**Kleine Dinge** trifft man auch knapp daneben. Das Spiel macht jedes Ziel auf dem Bildschirm mindestens 44 Punkte groß, also so groß wie eine Fingerkuppe. `hotspot` deshalb einfach um den sichtbaren Gegenstand legen und nicht künstlich vergrößern.

**Geöffnetes reagiert überall.** Zeigt ein Zustand mehr als vorher, etwa einen offenen Kofferraum, braucht er einen eigenen `hotspot` um alles, was dann zu sehen ist, auch um das Innere.

Jeder Standpunkt muss vom ersten Ankunftspunkt aus erreichbar sein, auch wenn noch alle Gegenstände im Weg stehen.

## 10. Bilder

WebP, PNG oder SVG in `assets/`. Bilder unter `assets/privat/` liegen nicht im öffentlichen Repo und kommen erst beim Bauen dazu. Gegenstände, Icons und Figuren sind freigestellt mit durchsichtigem Hintergrund. Zustandsbilder, die einen Teil des Hintergrunds ersetzen, sind deckungsgleich mit ihm. Eigenständige Objekte dürfen frei in ihrer `box` stehen. Keine goldenen Zeichen im Bild, die setzt das Spiel.

## 11. Prüfbericht

Der Prüfer spielt jedes Kapitel automatisch durch und schreibt einen Bericht.

**🔴 Rot, Freigabe gesperrt**

- Aufbau, Verweise oder Bilder stimmen nicht
- Gegenstand außerhalb der Ablagefläche, Standpunkt nicht erreichbar
- Hintergrund hat ein anderes Seitenverhältnis als `size`
- Kapitel nicht lösbar, Sackgasse, verlangter Lösungsweg fehlt oder zu viele Spielstände für eine vollständige Prüfung
- Szene oder Objekt kommt nie vor
- Pflichttext fehlt: `ansehen` bei jedem Objekt außer Ausgängen, `reden` bei jeder Figur
- Aktion geht noch nicht und `blocked` fehlt, oder eine erfolgreiche Aktion bleibt ohne Text
- Spielstand lässt sich nicht speichern und laden
- Kapitel ohne `finish`, oder nach dem letzten Schritt käme noch eine Antwort zum Antippen

**🟡 Gelb, bitte ansehen**

- Ziele überlappen: Auf dem kleinsten Handy trifft man statt des gemeinten Ziels oft ein anderes, oder zwei Zeichen liegen fast übereinander
- Reagiert nicht überall: Ein Zustandsbild zeigt mehr, als sich antippen lässt
- Gegenstand ist verdeckt oder ragt aus dem Bild
- Größe auffällig: Gegenstände unter 3 oder über 80 cm, Figuren unter 80 oder über 210 cm, derselbe Gegenstand in zwei Szenen mehr als ein Viertel verschieden
- Bild nicht freigestellt oder Zustandsbild mit anderem Seitenverhältnis als `box`
- Regel, Zustand oder Dialog wird nie benutzt, oder der Hinweise-Knopf hat keine Hilfe
- Zwei Wortübungen folgen auf einem Lösungsweg direkt aufeinander
- Am Ende ist die Fortschrittsanzeige nicht voll, oder sie sinkt zwischendurch
- Unnatürliche Aktion: Ein Schritt klappt nur auf einem Umweg, der naheliegende Knopf hilft nicht weiter. Bei Personen muss Reden genügen.
- Satz für Dinge bei einer Person: Ohne eigenen Text antwortet das Spiel bei `nehmen` oder `benutzen` wie bei einem Gegenstand
- Gespräch doppelt: Man muss dieselbe Person zweimal ansprechen und steckt dazwischen nur etwas ein
- Ein goldenes Zeichen verdeckt seinen Gegenstand, oder ein Ort auf der Karte hat keine Szene

**🟢 Grün** heißt technisch in Ordnung. Ob ein Rätsel verständlich ist und Spaß macht, entscheidet ein Mensch.

**Danach gehört zu jedem Kapitel der Durchgang als Kind.** Wie er geht, steht in REQUIREMENTS.md unter „Vom Drehbuch zum Bau“.

Zu Fehlern im Spielablauf nennt der Bericht die Schritte dorthin. Dazu listet er, wo nur eine Standardantwort erscheint. Das ist kein Fehler.

## 12. Vollständiges Beispiel

Ein Raum mit Werkbank: Griff und Klinge kombinieren, die Kiste öffnen, mit der Werkstattleiterin sprechen.

<!-- chapter_logic.json -->
```json
{
  "schemaVersion": 2, "id": "test-werkstatt", "title": "Die Kiste", "revision": 1,
  "player": "test-held", "startScene": "test-raum", "finish": "test-fertig", "intro": "test-anfang",
  "flags": ["test-auf", "test-geholfen", "test-fertig"], "units": ["test-werkzeug"],
  "scenes": [
    {"id": "test-raum", "name": "Werkstatt", "exits": [{"object": "test-tuer", "to": "test-hof", "entry": "test-tor"}]},
    {"id": "test-hof", "name": "Hof", "arrival": "test-luft", "exits": [{"object": "test-zurueck", "to": "test-raum", "entry": "test-start"}]}
  ],
  "objects": [
    {"id": "test-griff", "name": "Griff", "type": "item", "start": "inventory", "icon": "assets/griff.png", "answers": {"ansehen": "Ein Griff ohne Klinge."}},
    {"id": "test-klinge", "name": "Klinge", "type": "item", "start": "test-raum", "icon": "assets/klinge.png", "answers": {"ansehen": "Eine Klinge ohne Griff."}},
    {"id": "test-dreher", "name": "Schraubendreher", "type": "item", "start": "none", "icon": "assets/dreher.png", "answers": {"ansehen": "Selbst gebaut!"}},
    {"id": "test-kiste", "name": "Kiste", "type": "scenery", "scene": "test-raum", "answers": {"ansehen": "Fest verschraubt."},
      "states": [{"id": "offen", "when": {"requires": "test-auf"}}]},
    {"id": "test-chefin", "name": "Chefin", "type": "figure", "character": "test-held", "scene": "test-raum", "answers": {"ansehen": "Sie hat alles im Blick.", "nehmen": "Die Chefin geht lieber selbst.", "benutzen": "Ich frage sie lieber etwas."}},
    {"id": "test-tuer", "name": "Hof", "type": "exit", "scene": "test-raum"},
    {"id": "test-zurueck", "name": "Werkstatt", "type": "exit", "scene": "test-hof"}
  ],
  "dialogues": [
    {"id": "test-anfang", "speaker": "test-held", "text": "Was wohl in der Kiste ist?"},
    {"id": "test-nimm", "speaker": "test-held", "text": "Die kann ich brauchen."},
    {"id": "test-gebaut", "speaker": "test-held", "text": "Passt! Ein Schraubendreher."},
    {"id": "test-klick", "speaker": "test-held", "text": "Die Kiste ist auf."},
    {"id": "test-luft", "speaker": "test-held", "text": "Frische Luft."},
    {"id": "test-frage", "speaker": "test-held", "text": "Brauchst du Hilfe?", "choices": [
      {"id": "test-ja", "text": "Ja, bitte.", "effects": [{"type": "say", "dialogue": "test-tipp"}]},
      {"id": "test-mach", "text": "Machst du sie auf?", "effects": [{"type": "flag", "flag": "test-auf"}, {"type": "flag", "flag": "test-geholfen"}, {"type": "say", "dialogue": "test-klick"}]},
      {"id": "test-nein", "text": "Nein, danke.", "effects": []}]},
    {"id": "test-tipp", "speaker": "test-held", "text": "Griff und Klinge gehören zusammen."},
    {"id": "test-ende", "speaker": "test-held", "text": "Geschafft!"}
  ],
  "rules": [
    {"verb": "nehmen", "target": "test-klinge", "effects": [{"type": "move", "item": "test-klinge", "location": "inventory"}, {"type": "say", "dialogue": "test-nimm"}]},
    {"verb": "benutzen", "target": "test-griff", "with": "test-klinge", "inInventory": ["test-griff", "test-klinge"], "blocked": "Erst muss ich die Klinge nehmen.",
      "effects": [{"type": "move", "item": "test-griff", "location": "consumed"}, {"type": "move", "item": "test-klinge", "location": "consumed"},
        {"type": "move", "item": "test-dreher", "location": "inventory"}, {"type": "say", "dialogue": "test-gebaut"}, {"type": "practice", "unit": "test-werkzeug"}]},
    {"verb": "benutzen", "target": "test-dreher", "with": "test-kiste", "unless": "test-auf",
      "effects": [{"type": "flag", "flag": "test-auf"}, {"type": "say", "dialogue": "test-klick"}]},
    {"verb": "öffnen", "target": "test-kiste", "requires": "test-auf", "blocked": "Dafür brauche ich Werkzeug.",
      "effects": [{"type": "flag", "flag": "test-fertig"}, {"type": "say", "dialogue": "test-ende"}, {"type": "word", "en": "box"}]},
    {"verb": "benutzen", "target": "test-kiste", "inInventory": "test-dreher", "unless": "test-auf",
      "effects": [{"type": "flag", "flag": "test-auf"}, {"type": "say", "dialogue": "test-klick"}]},
    {"verb": "reden", "target": "test-chefin", "effects": [{"type": "say", "dialogue": "test-frage"}]}
  ],
  "hints": [
    {"when": {"requires": "test-auf"}, "text": "Ich öffne die Kiste."},
    {"when": {"inInventory": "test-dreher"}, "text": "Damit bekomme ich die Kiste auf."},
    {"when": {"moved": "test-klinge"}, "text": "Griff und Klinge passen zusammen."},
    {"when": {}, "text": "Ich schaue auf die Werkbank."}
  ],
  "solutions": [
    {"name": "Selbst gebaut", "when": {"moved": "test-griff"}},
    {"name": "Chefin hilft", "when": {"requires": "test-geholfen"}}
  ],
  "progress": {"total": 2, "steps": [{"requires": "test-auf"}, {"requires": "test-fertig"}]},
  "map": [
    {"name": "Werkstatt", "scene": "test-raum", "image": "assets/karte-raum.png", "blocked": "Da komme ich nicht hin."},
    {"name": "Hof", "scene": "test-hof", "image": "assets/karte-hof.png", "blocked": "Da komme ich nicht hin."}
  ],
  "words": [
    {"en": "screwdriver", "de": "Schraubendreher", "unit": "test-werkzeug"}, {"en": "handle", "de": "Griff", "unit": "test-werkzeug"},
    {"en": "blade", "de": "Klinge", "unit": "test-werkzeug"}, {"en": "bench", "de": "Werkbank", "unit": "test-werkzeug"},
    {"en": "screw", "de": "Schraube", "unit": "test-werkzeug"}, {"en": "box", "de": "Kiste"}, {"en": "door", "de": "Tür"}
  ]
}
```

<!-- scene_geometry.json -->
```json
{
  "schemaVersion": 2, "chapter": "test-werkstatt",
  "scenes": [
    {"id": "test-raum", "background": "assets/raum.png", "size": [400, 200],
      "perspective": [{"y": 100, "pxPerCm": 0.5}, {"y": 200, "pxPerCm": 1}],
      "walkable": [[[0, 100], [400, 100], [400, 200], [0, 200]]], "obstacles": [],
      "surfaces": [{"id": "test-bank", "pxPerCm": 0.8, "polygon": [[100, 60], [180, 60], [180, 95], [100, 95]]}],
      "entries": [{"id": "test-start", "at": [20, 150]}], "foreground": [],
      "placements": [
        {"object": "test-klinge", "image": "assets/klinge.png", "at": [140, 80], "widthCm": 20, "surface": "test-bank", "flat": true,
          "hotspot": [[130, 70], [150, 70], [150, 85], [130, 85]], "marker": [140, 60], "stand": [140, 120]},
        {"object": "test-kiste", "hotspot": [[300, 50], [360, 50], [360, 95], [300, 95]], "marker": [330, 40], "stand": [330, 130],
          "states": [{"id": "offen", "image": "assets/kiste-offen.png", "box": [300, 40, 60, 55]}]},
        {"object": "test-chefin", "at": [230, 130], "facing": "left", "blocks": [[215, 125], [245, 125], [245, 135], [215, 135]],
          "hotspot": [[215, 40], [245, 40], [245, 130], [215, 130]], "marker": [230, 35], "stand": [190, 140]}
      ]},
    {"id": "test-hof", "background": "assets/hof.png", "size": [400, 200], "label": true,
      "perspective": [{"y": 100, "pxPerCm": 0.5}, {"y": 200, "pxPerCm": 1}],
      "walkable": [[[0, 100], [400, 100], [400, 200], [0, 200]]], "obstacles": [], "surfaces": [],
      "entries": [{"id": "test-tor", "at": [380, 150]}], "foreground": [],
      "placements": []}
  ]
}
```

<!-- character.json -->
```json
{
  "schemaVersion": 2, "id": "test-held", "name": "Held", "heightCm": 150, "portrait": "assets/portrait.png",
  "body": {"height": 100, "foot": [50, 100],
    "parts": [{"image": "assets/koerper.png", "box": [0, 0, 100, 100], "pivot": [50, 50], "swing": 0}]}
}
```
