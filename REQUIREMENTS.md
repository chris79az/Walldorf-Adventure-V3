# Anforderungen

Für 11–14-Jährige. Ziel sind 30–45 Minuten pro vollem Kapitel, freie Erkundung, Familienhumor und nachvollziehbare Rätsel. Sprache und Bilder müssen zusammenpassen. Was davon nachgewiesen ist, steht in Issue #1.

## Bewegung und Rückmeldung
- Freien Boden antippen lässt die Spielfigur dorthin laufen. Ein Tipp je Auswahl genügt, kein Doppeltipp, kein langes Drücken.
- Vor einer Aktion ist erkennbar, was passiert. Bei „Benutzen“ zeigt die Aktionszeile, was noch fehlt. Abbrechen oder ein anderer Knopf löscht die halbe Eingabe ohne Folgen.
- Ein verlassenes Gespräch lässt sich neu beginnen. Kein Hinweis geht dadurch verloren.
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
- Einzelwörter und feste Ausdrücke aus dem Schulbuch wie „bus stop“. Keine Sätze, keine Spracheingabe. Aussprache zum Anhören kommt zum Schluss vor dem Release (Christoph, 23.12.2026), Schulwörter per Foto danach.
- Je Anlass und Kind ein Versuch. Richtig gibt die Punkte einmal, falsch null. Die richtige Lösung steht sofort da. Lernstand und Abenteuer sind getrennt.
- Das erste Release ist ein Einzelspieler-Spiel und läuft online. Multiplayer folgt später.
- **Zugang:** Jedes Gerät gibt einmal das gemeinsame Passwort ein, danach tippen Kinder nur ihren Namen an. Kein eigener Code je Kind. Bis zum ersten Release ist das Passwort auf Christophs Anweisung vom 24.12.2026 abgeschaltet.
- **Stand je Name:** XP, Wörter und Abenteuer sind auf jedem Gerät gleich. Alle Kinder haben dieselben Schulwörter. Alle beginnen bei null, aus dem ersten Spiel wird nichts übernommen, seine Daten bleiben unberührt (Christoph, 23.12.2026).
- **Zwei Geräte:** Antworten zählen von beiden. Beim Abenteuer fragt das Spiel, welcher Stand gelten soll. Fällt das Netz aus, läuft das Spiel weiter und sichert später.
- **Elternbereich** mit eigener PIN: Übersicht je Kind, Units, richtige und falsche Antworten, XP, Wiederholungsbedarf, Namen verwalten, Schalter für das Passwort. Abenteuer zurücksetzen erhält den Lernstand.
- Die Namenswahl beweist nicht, wer spielt. Echte Namen, Wörter und Daten kommen nie ins öffentliche Repo, auch nicht in Tests.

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
- Die Figur läuft zügig. Auch der längste Weg dauert höchstens etwa eine Sekunde, weil die Antwort erst danach kommt.
- Mitten im Gespräch bleibt der Text stehen, bis geantwortet ist. Sonst lässt er sich schließen.
- Eine Nebenfrage im Gespräch beendet es nicht. Die Figur bietet danach die übrigen Fragen wieder an, bis die Hauptfrage beantwortet ist.
- Jeder weitere Druck auf „Hinweise“ im selben Zustand nennt den nächsten passenden Hinweis. Gibt es keinen weiteren, beginnt die Reihe wieder von vorn.
- Die Kapitelwahl zeigt, welche Kapitel geschafft sind.
- Nach dem letzten Schritt zeigt „weiter“ sofort, dass noch etwas kommt. Folgt darauf „Kurz üben“, öffnet sich der Abschluss direkt nach dem fünften Wort. Nach „Umsehen“ führt ein sichtbarer Knopf direkt ins nächste Kapitel, beim letzten zurück zum Abschluss.
- Die Adresse ohne Angabe öffnet das zuletzt gespielte Kapitel.
- Ist eine Aktion gewählt, zählt auch ein Tipp knapp neben ein Ziel. Weiter daneben fragt die Figur nach, zum Beispiel „Was soll ich nehmen?“. Stumm hinlaufen gibt es nicht.
- „Von vorn spielen“ und „Kapitel neu starten“ fragen immer nach.
- Ein neuer Ort erscheint erst, wenn seine Bilder da sind. Bis dahin bleibt der alte stehen, und es steht da, dass geladen wird.
- Was während „Kurz üben“ angetippt war, übersteht auch ein Neuladen im selben Tab.
- Nach dem letzten Kapitel steht da, dass es das letzte ist.
- Steht die Spielfigur vor einem Ziel, verdeckt sie auch dessen goldenes Zeichen. Was vor ihr liegt, behält seins.
- Am Computer und quer gehalten passt alles ohne Rollen ins Fenster.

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

## Abnahme

**Technik.** Der Prüfer meldet Rot, Gelb oder Grün, Einzelheiten in [KAPITEL_FORMAT.md](docs/KAPITEL_FORMAT.md). Rot sperrt, Gelb muss ein Mensch ansehen. Grün ersetzt keine Freigabe durch Christoph.

**Immer mitprüfen,** weil genau das im ersten Spiel schiefging:

- Mitte und Rand jedes Ziels treffen, Nachbarn lösen sich nicht gegenseitig aus. Kopf und Körper gehören zur Figur.
- Ein Gegenstand existiert genau einmal, auch nach Ortswechsel und Neuladen.
- Inaktive Ziele verlieren Zeichen und Trefferfläche gleichzeitig.
- Safari-Leiste ein- und ausblenden, alles bleibt erreichbar.
- Ein Kapitel mit lauter falschen Antworten endet mit genau 0 XP und lässt sich trotzdem abschließen.
- Antworten zur Auswahl sind eindeutig, die Zahl der Wörter je Unit stimmt in Liste, Spiel und Elternbereich überein.
- Zwei Geräte, Netzabbruch und Namenswechsel vermischen keine Stände.

**Fünf Minuten auf dem echten iPhone,** ohne Erklärung:

1. Ein Ziel finden und die Spielfigur bewegen. Sind die Zeichen sichtbar und unaufdringlich?
2. Reden, lesen, abbrechen, erneut ansprechen. Antwortet die richtige Person verständlich?
3. Etwas nehmen, ansehen, falsch kombinieren und korrigieren. Ist immer klar, was gerade passiert?
4. Den Ort wechseln und zwei benachbarte Ziele antippen. Stimmen Laufweg, Treffer und Antwort?
5. Safari-Leiste umschalten, Inventar öffnen, zurückgehen. Würdest du freiwillig weiterspielen?

Christoph bewertet Antippen, Texte, Laufwege und Spielfluss einzeln. Eine Browser-Simulation ersetzt das nicht. Befunde kommen mit Ort und Aktion in Issue #1.
