# Anforderungen und praktische Abnahme

Für 11–14-Jährige. Ziel sind 30–45 Minuten pro vollem Kapitel, freie Erkundung, Familienhumor und nachvollziehbare Rätsel. Sprache und Bilder müssen zusammenpassen. Die folgenden Tests sind Sollvorgaben, keine bestandenen Prüfungen.

## Warum der bisherige Ablauf scheiterte
Grundlage sind Christophs Spielberichte, [Fehlerliste](https://github.com/chris79az/walldorf-adventure/blob/b684803ff83108ba20eab53f53dc22f587377bac/BUGS.md) und [Abnahmeliste](https://github.com/chris79az/walldorf-adventure/blob/b684803ff83108ba20eab53f53dc22f587377bac/docs/qa/ABNAHME.md) des ersten Repos. Ein lösbares Rätsel kann praktisch unbedienbar sein, wenn der Spieler sein Ziel nicht findet, sein Verb verliert oder die Wirkung nicht erkennt. Ein bestandener Durchlauf sagt zudem nichts über korrekte Lernpunkte aus. Das sind beobachtbare Probleme und abgeleitete Gegenmaßnahmen. Die internen Ursachen des alten Codes wurden bewusst nicht untersucht.

| Fehlerbild | Verbindlicher Gegencheck |
|---|---|
| Tipp trifft das Nachbarobjekt, Personen nur an den Beinen, Ziele kaum erkennbar | Auf beiden Geräten Mitte und Rand jedes sichtbaren Ziels prüfen. Benachbarte Ziele lösen sich nicht gegenseitig aus. Körper und Kopf treffen die Figur. |
| Unsichtbare Ziele oder störende Emojis | Kleines dezentes goldenes Fadenkreuz dauerhaft über jedem aktiven Szenenziel, auch nach Reload. Inaktive Ziele verlieren Icon und Klickfläche gleichzeitig. Keine Emoji- oder Text-Chips. |
| Inventarklick erzwingt Benutzen, unlogische Verbwahl | Ansehen direkt und Öffnen über Benutzen im Inventar ausführen. Sinnvolle Alternativen für Übergaben im Kapitel definieren. Falsche Kombination erklärt sich aus der Szene. |
| Gegenstand doppelt oder falsch an der Figur | Aufnahme genau einmal. Auch nach Raumwechsel und Reload nur ein Ort. Kein Inventarsymbol als Figurenbild. |
| Weiße Ränder, falsche Ausstattung, falsches Bild zum Text | Sichtprüfung vor jedem Hintergrund, freigegebene Ansichten, Fußpunkte und Bildzustände einzeln vergleichen. |
| Inventar verdeckt, drei Menüs identisch | Safari-Leiste ein- und ausblenden. Alle Plätze erreichbar. Wörterbuch zeigt Bedeutungen, Üben startet Fragen, Fortschritt zeigt Ergebnisse. |
| Alle sechs Antworten falsch und dennoch hohe XP | 12 Rätsel mit sechs Fehlern abschließen. Exakt 0 Vokabel-XP, richtige Lösungen sichtbar. Abenteuerfortschritt getrennt ausweisen. |
| Frage erzwingt Wiederholung oder hält Rätsel an | Handlung vor Frage speichern. Bei „Kurz üben“ alle fünf Antworten verlangen. Fehler kosten keine Wiederholung. |
| Doppelte Optionen, 348 statt erwarteter 445 | Normalisierte Optionen eindeutig. Dateisummen pro Unit gegen Import, Spiel und Elternsicht prüfen. Abweichungen einzeln begründen. |
| Profilwechsel, verlorener Stand, doppelte Aktionen | Eindeutige Namensauswahl, zwei Browser, gleichzeitige Aufnahme, Netzabbruch und Wiedereinstieg mit getrennten Statistiken prüfen. |

## Referenzanalyse für Paket 00
Die Quellen beschreiben Bedienmechaniken. Die rechte Spalte übersetzt sie in eigene V3-Prüfungen. Keine Übernahme von Grafiken, Dialogen oder Figuren. Keine gemessenen Original-Laufzeiten.

| Quelle und Beobachtung | Regel und konkreter Test |
|---|---|
| [The Secret of Monkey Island](https://retrogamer.biz/wp-content/uploads/2016/02/Monkey-Island-The-Secret-of-Monkey-Island-Manual.pdf#page=5) verwendet Gehen als Standard und benennt Ziele in der Befehlszeile. | Freien Boden antippen lässt die Spielfigur zum erreichbaren Wegpunkt laufen. Beim Anvisieren am Laptop erscheint der Objektname. Nach einer abgeschlossenen Aktion ist wieder Gehen aktiv. |
| [Monkey Island 2](https://www.mocagh.org/lucasfilm/mi2uk-alt-manual.pdf#page=5) zeigt das voreingestellte Verb im Befehl. | Vor der Aktion ist erkennbar, was passiert. Ansehen wählen, Gegenstand antippen. Der Text beschreibt ihn, ohne Benutzen vorzuwählen. |
| [Zak McKracken](https://files.replacementdocs.com/Zak_McKracken_-_Manual_-_PC.pdf#page=8) verbindet Inventarobjekte mit der sichtbaren Satzbildung. | Benutzen → Gegenstand zeigt die noch fehlende Ergänzung. Abbrechen oder Verbwechsel löscht den unvollständigen Satz ohne Zustandsänderung. |
| [Fate of Atlantis](https://www.gamesdatabase.org/Media/SYSTEM/Microsoft_DOS/manual/Formated/Indiana_Jones_and_the_Fate_of_Atlantis.pdf#page=7) lässt Gesprächsentscheidungen auf weitere Antwortmöglichkeiten wirken. | Eine Figur gibt einen nachvollziehbaren Hinweis. Nach Lösung ändert sich die passende Antwort. Gespräch verlassen und erneut beginnen darf keinen Hinweis unwiederbringlich sperren. |
| [Day of the Tentacle](https://www.mocagh.org/lucasfilm/samnmax-maniac2-indyatlantis-manual.pdf#page=20) trennt Geben, Benutzen und Aufheben und bietet Dialogauswahl. | Geben erfordert Objekt und Empfänger. Eine unpassende Übergabe liefert eine kurze Reaktion der Figur. Richtige Übergabe zeigt erkennbar, wer das Objekt erhalten hat. |
| [Thimbleweed Park – Touch-Leitfaden](https://www.appunwrapper.com/2017/09/20/thimbleweed-park-touch-controls-guide/) beschreibt direktes Tippen auf Verb, Objekt und Kombinationsziel. | Auf dem iPhone reicht ein Tipp je Auswahl. Keine Mausbewegung, kein Doppeltipp oder langes Drücken erforderlich. Ein Tipp auf das Icon wirkt wie ein Tipp auf sein Objekt. |

### Bewegungen und Rückmeldungen
- Auf Eingabe sofort sichtbare Auswahl oder Zielrückmeldung. Für Greifen und Reden läuft die Figur selbst zum passenden Standpunkt. Für das Lesen im Inventar bleibt sie stehen. Kein zusätzlicher Tipp zum Bestätigen.
- Vor der eigentlichen Interaktion darf ein neues Gehziel den Lauf ändern. Bereits vollzogene Handlungen nicht erneut auslösen. Unerreichbare Ziele geben eine kurze Erklärung. Keine Wege durch Hindernisse oder Figuren.
- Beim Raumwechsel landet die Spielfigur am passenden Eingang. Kein sichtbarer Sprung aus der Bildmitte. Die Sprechblase folgt dem Sprecher, bleibt vollständig lesbar und verdeckt weder das angesprochene Ziel noch die nächste Auswahl.
- Hover oder Touch hebt die Kontur hervor. Drei Sekunden zusätzliche Hervorhebung aller Ziele per „Objekte anzeigen“ oder Leertaste. Die goldenen Fadenkreuze bleiben anschließend sichtbar. Keine Zeitvorgabe für Texte, die Kinder zum schnellen Lesen zwingt.

## Oberfläche und Verben
Dunkelblau und Gold nach dem [freigegebenen Entwurf der Oberfläche](docs/design/SAP-Kantine-V3.png). Identisches quadratisches Spielfeld. iPhone oben Spielwelt und unten Bedienung, grundsätzlich 50:50. Laptop links Spielwelt, rechts und unten Bedienung nach Vorlage. Kompakte proportionale Symbole, Abstand, klare Beschriftung. Safe Areas, dynamische Höhe und bei Bedarf scrollbarer Inhalt. Aktionen fest sichtbar. Tabs für Inventar, Vokabeln, Karte und Orte. Karte umfasst alle Schauplätze. Keine zusätzlichen Hilfemenüs.

**Orte wechselt man nur über die Karte.** Türen und Wege im Bild sind nicht antippbar. Die Karte zeigt nur Orte, die es im Kapitel gibt.

**Gegenstände werden nie getragen gezeigt.** Wie in den klassischen Point-and-Click-Adventures verschwinden sie beim Nehmen aus dem Bild und liegen im Inventar.

**Genau vier sichtbare Aktionen** im 2×2-Raster. Oben Nehmen und Ansehen, darunter Reden und Benutzen. Aktive Aktion gold umrandet. Aktionszeile, Dialog mit Porträt, Inventar, Karte mit Ortsbildern und Sperrstatus, Vokabeln und untere Leiste wie im Entwurf.

Gehen erfolgt automatisch oder durch Bodentipp. Benutzen wählt je nach Objekt und Zustand automatisch Öffnen, Schließen, Drücken oder die direkte Nutzung. Für Kombination oder Übergabe unter Benutzen den Inventargegenstand und anschließend das Ziel antippen. Bei einer Person gilt die passende Übergaberegel. Ansehen im Inventar bleibt direkt möglich. Kein zusätzliches Verbmenü.

Kleine goldene Fadenkreuze mit schwarzer Kontur bleiben an allen aktiven Zielen sichtbar. Bei Figuren knapp über dem Kopf, bei Objekten direkt am Objekt. Kein verdecktes Gesicht, keine Rauten oder Emojis. Objekt und Fadenkreuz lösen dieselbe Aktion aus.

**Visuelle Abnahme** je Szene. Figuren bleiben anhand von Gesicht, Haaren, Silhouette und Proportionen erkennbar, auch mit anderen Kostümen und beim Laufen. Licht, Schatten, Maßstab, Linien und Perspektive aller Objekte müssen zur Umgebung passen. Was genau in einer Szene zu sehen sein muss, steht in den Notizen des Kapitels.

### Neun interne Verben des Kerns
Die folgende Tabelle beschreibt die Engine und ihre Prüffälle. Nur die vier oben genannten Aktionen haben eigene Schaltflächen.

| Verb | Erwartetes Verhalten |
|---|---|
| Gehen | Boden oder erreichbaren Standpunkt ansteuern. Andere Orte nur über die Karte. Ein Tipp auf einen Inventargegenstand bedeutet bei Gehen automatisch Ansehen. |
| Reden | Gespräch mit der richtigen Figur beginnen. |
| Ansehen | Szene oder Inventar beschreiben, ohne den Gegenstand zu verbrauchen. |
| Nehmen | Einen erreichbaren Gegenstand einmal ins Inventar übernehmen. |
| Benutzen | Direkt anwenden oder ein zweites Ziel auswählen. A mit B und B mit A führen zur gleichen Aktion. Bei Geben bleibt die Richtung maßgeblich. |
| Geben | Empfänger auswählen, Übergabe prüfen und Besitz genau einmal ändern. |
| Öffnen | Zugänglichen Behälter öffnen, Sperrgrund bei verriegeltem Ziel erklären. |
| Schließen | Geöffnetes Ziel schließen, Inhalt entsprechend ausblenden. |
| Drücken | Taste oder Schalter betätigen und die sichtbare Wirkung zeigen. |

Jedes Verb braucht einen gültigen und einen ungültigen Testfall. Ungültige Eingaben dürfen keine unbeabsichtigten Effekte erzeugen.

- Mehrere Regeln für denselben Befehl stehen in Kapitelreihenfolge. Die erste vollständig passende Regel gewinnt. Vier verschiedene Gesprächsphasen müssen allein über gesetzte Flags, fehlende Flags und Inventarbesitz formulierbar sein.
- Bei einer Ablehnung am sichtbaren Ziel zuerst zum Standpunkt laufen, dann die Spielfigur antworten lassen. Steht er dort schon oder betrifft die Aktion nur das Inventar, direkt antworten. Kein Weg zu verdeckten oder entfernten Zielen. Ablehnungen verändern weder Rätselstand noch Inventar oder Zugnummer.
- Für einzelne Ziele und Verben können Autoren kurze Antworten ohne eigene Regel angeben. Sonst stehen mehrere Standardtexte zur Verfügung. Beim wiederholten Versuch die lokale Variantenwahl weiterschalten.
- Andere ausdrücklich gewählte Verben bleiben beim Inventarklick erhalten. Unterstützt ein Gegenstand direkte und kombinierte Nutzung, muss beides zugänglich sein.

## Lernen, Familie und Eltern
Einzelwörter und feste Ausdrücke aus dem Schulbuch wie „bus stop“. Keine Sätze, Spracheingabe, Sprachausgabe oder TTS. Schulwörter per Foto einzulesen ist erst nach V3 vorgesehen. Vorhandene Wörter bleiben erhalten. Gezielte Unit-Auswahl, Übersetzungen mit akzeptierten Varianten und Multiple Choice. Pro Anlass und Kind ein Versuch. Richtig gibt die definierten Punkte einmal, falsch null. Korrektur direkt anzeigen. Antwort und XP getrennt vom Rätselabschluss speichern.

V3.0 ist im ersten Release ausschließlich im Einzelspielerbetrieb online. Jedes Gerät gibt einmal das gemeinsame Passwort ein (Christoph, 23.12.2026), danach tippen Kinder nur noch ihren Namen an. Bis zum ersten Release ist das Passwort auf seine Anweisung vom 24.12.2026 abgeschaltet, zum Release wieder einschalten. Kein eigener Code je Kind. Spiel- und Lernstand pro Name, auf jedem Gerät gleich. Fällt das Netz aus, läuft das Spiel weiter und sichert später. Multiplayer folgt später. Elternbereich per PIN mit Profilübersicht, Unit-Bestand, richtigen und falschen Antworten, XP und Wiederholungsbedarf. Spielstand zurücksetzen erhält den Lernstand. Umgesetzt am 24.12.2026, dazu Namen verwalten und der Schalter für das Passwort. Die Namenswahl allein weist keine Identität nach. Keine privaten Daten in der öffentlichen Auswahl.

## Fünf Minuten auf Christophs echtem iPhone nach 03
1. Minute 1 — Ohne Erklärung in der ersten Szene ein Ziel finden und die Spielfigur bewegen. Sind die Icons sichtbar und unaufdringlich?
2. Minute 2 — Reden, Text lesen, abbrechen und erneut ansprechen. Reagiert die richtige Person verständlich?
3. Minute 3 — Einen Gegenstand aufnehmen, ansehen, eine falsche Kombination probieren und korrigieren. Ist die aktuelle Absicht jederzeit klar?
4. Minute 4 — Den Raum wechseln und zwei benachbarte Ziele antippen. Stimmen Laufweg, Trefffläche und Rückmeldung?
5. Minute 5 — Safari-Leiste umschalten, Inventar öffnen und zurückgehen. Bleibt alles erreichbar? Würdest du freiwillig weiterspielen?

Christoph bewertet Touch, Hotspots, Sprechblasen, Laufwege und Spielfluss einzeln. Störende Wartezeit, Rätselraten über die Bedienung oder ein fehlender Gerätebeleg sperren Paket 04. Befund mit Szene und Aktion in Issue #1 festhalten, korrigieren und betroffenen Schritt erneut abnehmen.

### „Kurz üben“ ist Pflicht
Bei einem solchen Anlass pausiert das Abenteuer nach dem bereits gespeicherten Spielzug. Fünf Wörter, je eine Antwort ohne Überspringen oder zweiten Versuch. Falsch gibt 0 XP und zeigt die richtige Lösung. Nach der fünften Antwort geht es auch bei fünf Fehlern weiter. Reload nach Wort 2 setzt bei Wort 3 fort. Einzelne Rätselantworten verlangen keine richtige Lösung.

**Zeitpunkt:** ganz am Ende des Kapitels, damit die Geschichte nicht stockt. Unterwegs gibt es nur einzelne Wortfragen.

**Reihenfolge:** Der Text der Aktion bleibt stehen, „Kurz üben“ öffnet sich beim nächsten Tippen. Was der Spieler dabei antippen wollte, geschieht direkt nach der Übung. Jede Frage zeigt vorher, was sie heute noch bringt.

### Wörter selbst legen
Christophs Ja vom 23.12.2026. Gilt für „Kurz üben“ und freiwilliges Üben. Wortfragen im Spielfluss behalten drei Antworten.

- Neue und zuletzt falsche Wörter kommen mit drei Antworten. War ein Wort zuletzt richtig, legt der Spieler es beim nächsten Mal aus gemischten Buchstaben.
- Ein Tipp legt einen Buchstaben, ein Tipp auf den gelegten nimmt ihn zurück. „Prüfen“ geht erst, wenn alles gelegt ist. Vertippen kostet deshalb nichts.
- Danach gilt dasselbe wie sonst: ein Versuch, 10 XP oder 0 XP mit der richtigen Lösung.
- Leerzeichen, Bindestrich und Apostroph stehen schon da. Wörter mit weniger als 3 oder mehr als 12 Buchstaben behalten drei Antworten.

### Freiwillig üben
Der Knopf „Jetzt üben“ im Reiter Vokabeln startet jederzeit fünf Wörter. Anders als „Kurz üben“ lässt sich das abbrechen. Nach einer Runde gibt es sofort „Noch fünf“. Punkte wie dort, je Wort nur der erste Versuch am Tag.

**Unit wählen:** „Units und Wörter“ zeigt alle Units der Schulwörter, wie viele Wörter zuletzt richtig waren und jedes Wort einzeln. Die gewählte Unit bleibt eingestellt, bis eine andere oder „Gemischt“ gewählt wird. Freiwillig üben fragt dann nur diese Unit ab, erst falsche und fällige, dann neue Wörter. „Kurz üben“ nimmt seine Schulwörter ebenfalls daraus. Falsche Antworten zur Auswahl kommen möglichst aus derselben Unit.

**Stand je Wort:** neu, falsch, richtig oder sicher. Sicher heißt, an mindestens zwei verschiedenen Tagen richtig. Wörter der Geschichte stehen erst in der Liste, wenn sie im Spiel vorkamen. Schulwörter stehen immer da, sie sind zum Lernen gedacht.

### Wortfragen im Spielfluss
Zusätzlich zu „Kurz üben“, wie im ersten Spiel. Nach einer passenden Aktion kommt eine einzelne Frage zu einem Wort aus der Geschichte.

- Die Aktion zählt sofort und wird gespeichert, die Frage kommt danach. Sie hält das Rätsel nie auf.
- Drei Antworten, ein Versuch. Falsch zeigt die richtige Lösung, dann geht es weiter.
- Nie mitten im Gespräch und nicht bei zwei Aktionen direkt hintereinander.
- Neuladen gibt keinen zweiten Versuch und überspringt nichts.
- Neue Fragen sind kurz gesperrt, damit ein Doppeltipp nicht versehentlich antwortet. Solange sind die Knöpfe sichtbar blasser.
- Britisches Englisch wie im Schulbuch. Das deutsche Wort muss ohne Zusammenhang eindeutig sein.

**Punkte:** Wortfrage richtig 30 XP, „Kurz üben“ 10 XP je richtigem Wort. Falsch 0 XP, nie Abzüge. Für jedes Wort zählt je Art nur der erste Versuch am Tag, auch nach einem Neustart. Am nächsten Tag gibt es wieder Punkte.

### Nichts wirkt eingefroren
Jeder Tipp bekommt eine sichtbare Antwort und geht nicht verloren.

- Mitten im Gespräch oder bei einer Wortfrage sagt die Figur, dass erst die Antwort dran ist.
- Ein neuer Knopf bricht nicht ab, was die Figur gerade tut. Nur ein neues Ziel ersetzt das alte.
- Die vier Aktionen sind immer sofort bereit.
- Nach dem letzten Schritt zeigt „weiter“ sofort, dass noch etwas kommt. Folgt darauf „Kurz üben“, öffnet sich der Abschluss direkt nach dem fünften Wort. Nach „Umsehen“ führt ein sichtbarer Knopf direkt ins nächste Kapitel, beim letzten zurück zum Abschluss.
- Die Adresse ohne Angabe öffnet das zuletzt gespielte Kapitel.
- Ist eine Aktion gewählt, zählt auch ein Tipp knapp neben ein Ziel. Weiter daneben fragt die Figur nach, zum Beispiel „Was soll ich nehmen?“. Stumm hinlaufen gibt es nicht.
- „Von vorn spielen“ und „Kapitel neu starten“ fragen immer nach.
- Ein neuer Ort erscheint erst, wenn seine Bilder da sind. Bis dahin bleibt der alte stehen, und es steht da, dass geladen wird.
- Was während „Kurz üben“ angetippt war, übersteht auch ein Neuladen im selben Tab.
- Nach dem letzten Kapitel steht da, dass es das letzte ist.
- Steht die Spielfigur vor einem Ziel, verdeckt sie auch dessen goldenes Zeichen. Was vor ihr liegt, behält seins.
- Am Computer und quer gehalten passt alles ohne Rollen ins Fenster.

### Altstände
Entfällt. Christoph am 23.12.2026: Es gibt keinen Lernfortschritt, der umziehen müsste. Alle Spieler beginnen bei null. Das alte Spiel und seine Daten bleiben unberührt.

## Verbindliche Logikprüfung für jedes Rätsel

Schon beim Entwurf aus Spielersicht durchgehen und während der Umsetzung prüfen. Vor der Abnahme für jedes Rätsel festhalten:

- Woran erkennen Spieler das Ziel und den nächsten sinnvollen Schritt? Alle nötigen Hinweise müssen aus Szene, Dialog oder Inventar hervorgehen. Die Hilfefunktion darf dafür nicht erforderlich sein.
- Ist ein Gegenstand frei, sobald der Spieler weiß, wofür er ihn braucht? Es genügt jeder Hinweis, egal aus welcher Quelle.
- Welche anderen Handlungen und Reihenfolgen sind naheliegend? Gleichwertige Lösungen akzeptieren. Wenn eine Reihenfolge sachlich nötig ist, muss die Reaktion den Grund verständlich machen.
- Was wissen die Figuren bereits, was wurde erledigt? Fortschritt berücksichtigen. Keine Wiederholung von Gesprächen, Übergaben oder Bestätigungen allein zum Setzen eines internen Merkmals.
- Was passiert bei einer plausiblen Fehlhandlung? Eine konkrete, zur Situation passende Antwort geben. Sobald alle sachlichen Voraussetzungen erfüllt sind, muss der nächste Schritt sichtbar verfügbar sein.

Vor der Fertigmeldung den vorgesehenen Weg und mindestens eine naheliegende Alternative aus Spielersicht prüfen. Ein erfolgreicher automatischer Durchlauf allein belegt nur die Lösbarkeit. Unbegründete Pflichtschritte sind offene Logikfehler.

## Verbindlicher Ablaufplan pro Kapitel
Vor der Programmierung muss für jede Szene und jedes Rätsel nachvollziehbar sein, was ein elfjähriges Kind ohne Vorwissen erkennen und entscheiden kann.

- **Einstieg und Ziel.** Was weiß die Spielfigur, was will sie erreichen und warum? Welche Information hat der Spieler tatsächlich schon erhalten?
- **Bild und Bedienung.** Wo befinden sich Figuren und Gegenstände? Standpunkte, Trefferflächen, Markierungen, Schatten und Verdeckungen festlegen. Rätselrelevante Nummern, Anhänger und andere Details in lesbaren Nahaufnahmen zeigen.
- **Lösung und Alternativen.** Je Schritt Ausgangszustand, sichtbaren Hinweis, mögliche Eingaben, Reaktion, Inventaränderung und neuen Zustand angeben. Andere Reihenfolgen, erneutes Ansprechen, falsche Kombinationen und Rückkehr in frühere Räume berücksichtigen. Keine stummen Fehlklicks.
- **Übergang.** Dialog, tatsächliche Voraussetzungen und Karte müssen übereinstimmen. Schickt eine Figur den Spieler irgendwohin, muss der Ort auf der Karte frei sein. Fehlt noch etwas, muss sie es vorher verständlich benennen.
- **Lernen und Abschluss.** Auslöser, Rückmeldung und Rückkehr ins Abenteuer für jede Wortaufgabe beschreiben. Die Auflösung erklärt den Verbleib aller wichtigen Gegenstände. Abschlussbild, Fortschritt und Ergebnis müssen zum erreichten Ziel passen.

### Vom Drehbuch zum Bau
Widersprüche werden auf dem Papier ausgeschlossen, nicht im fertigen Kapitel. Jeder Schritt muss fertig sein, bevor der nächste beginnt.

1. **Drehbuch.** Höchstens eine halbe Seite mit Geschichte, Rätseln und Auflösung. Zu jedem Rätsel stehen die Antworten auf die Prüffragen aus dem Abschnitt „Vor dem Bauen“ in [KAPITEL_FORMAT.md](docs/KAPITEL_FORMAT.md).
2. **Bildabgleich.** Jede Aussage der Geschichte mit den vorhandenen Bildern vergleichen. Passt etwas nicht, die Geschichte ändern oder das fehlende Bild melden.
3. **Gegenprüfung.** Jemand, der nicht mitgeschrieben hat, sucht nur nach Widersprüchen. Alle Funde vor der Vorlage beheben.
4. **Freigabe.** Christoph erhält Drehbuch und ein Probebild je Ort, zusammengesetzt aus den vorhandenen Bildern. Sein Ja mit Bezug auf die Fassung kommt in Issue #1. Erst danach wird mit seinem LOS gebaut.
5. **Nach dem Bau.** Der Prüfer testet die Technik. Zusätzlich das Kapitel im Browser durchspielen und jeden Text mit dem Bild vergleichen. Abweichungen vom Drehbuch erneut vorlegen. Offene Widersprüche in der Meldung an Christoph zuerst nennen.
6. **Durchgang als Kind.** Von Hand spielen und jedes Bild ansehen, ohne die Lösung zu benutzen: `npm run ui:build`, `npm run spielen -- start <kapitel>`, danach Tipp für Tipp mit `npm run spielen -- "tipp X,Y"`. Ein Test, der die Lösung kennt, ersetzt das nicht. Dabei gezielt:
   - knapp neben kleine Dinge tippen und mitten in alles Geöffnete
   - Personen antippen, ohne vorher einen Knopf zu wählen
   - gesperrte Orte zu früh antippen und jede Person zu früh und mehrmals ansprechen
   - nach jedem Schritt fragen: Was würde ein Kind jetzt tun? Hilft genau das weiter?

Ein grüner Prüfbericht sagt nichts darüber, ob Geschichte und Bild stimmen.

## Abnahme der Entwicklungsumgebung vor Paket 04
- **Rot – gesperrt.** Schema- oder Referenzfehler, fehlende Medien, falsches Bildformat oder Seitenverhältnis, unzulässige Ablageflächen, unerreichbare Standpunkte, widersprüchliche Zustände, fehlende Reaktionen, Sackgassen oder fehlerhaftes Wiederherstellen. Größen nur gegen eine definierte Perspektivskala und Toleranz prüfen.
- **Gelb – Sichtprüfung offen.** Mögliche Überdeckungen, unklare Größenverhältnisse und uneindeutige Hotspots prüfen. Menschen beurteilen Zeichenstil, Licht, natürliche Bewegung, Verständlichkeit, Humor, Lernqualität und Spielgefühl. Ein Bildvergleich allein genügt nicht.
- **Grün – technisch bestanden.** Alle erforderlichen Prüfungen vollständig und ohne Fehler. Offene Warnungen vor Abnahme klären. Die technische Prüfung ersetzt keine Freigabe durch Christoph.

**Pflichtnachweis.** Die zwei vorhandenen Szenen und eine unabhängig erstellte dritte Szene laufen mit identischem Kern und Client. Die dritte Szene muss Raumwechsel mit Rückkehr, zwei unterschiedliche erfolgreiche Lösungswege, Aufnahme und Kombination, sichtbaren Bildwechsel, verzweigte Dialoge, sinnvolle Fehlerantworten, Speichern und Wiederherstellen sowie einen Vokabel-Auslöser zeigen. Vor 04 genügt der Nachweis des ausgelösten Lernereignisses. Beide Lösungen mit ihren Aktionsfolgen belegen. Eine reine Dialogänderung muss die Geometriedatei unverändert lassen. Für die dritte Szene dürfen ausschließlich Kapiteldateien und Medien hinzukommen.