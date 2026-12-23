# Notizen zum Kapitel ZAP-Koffer

Alles, was nur dieses Kapitel betrifft. Allgemeine Regeln stehen in `AGENTS.md`. Demo-Feinschliff an diesem Kapitel hat keinen Vorrang vor der Entwicklungsumgebung.

## Rätselregel in der Kantine

Freigegeben von Christoph am 21.12.2026.

**Abgrenzung:** Das ist eine reine Datenänderung in `chapter_logic.json` der Kantine. Weder Engine noch Solver bekommen dafür eigenen Code. Regeln mit Bedingungen kann der Kern bereits.

**Früherer Fehler, behoben:** Zettel nehmen → mit dem Koffer vergleichen → mit Mama reden. Danach lässt sich der Koffer nie mehr nehmen.

**Regel seit Fassung 6:** Mit Mama reden zählt immer. Es gilt die erste passende Zeile von oben:

| Stand | Mit Mama reden bewirkt |
|---|---|
| 1. Parkplatz schon frei | Mama schickt Carlos zum Auto. |
| 2. Mama hat ihn schon losgeschickt, Koffer steht noch da | Sie erinnert ihn an den Koffer. |
| 3. Verglichen, Koffer dabei | Mama behält den Zettel, der Parkplatz wird frei. |
| 4. Verglichen, Koffer steht noch da | Mama behält den Zettel und schickt ihn mit dem Koffer zum Auto. Nimmt er den Koffer, wird der Parkplatz frei. Ein zweites Gespräch braucht es nicht. |
| 5. Nicht verglichen, Koffer schon dabei | Mama fragt, ob Carlos herausgefunden hat, wem der Koffer gehört. Sie spricht **nicht** davon, dass er ihn nehmen darf. |
| 6. Nicht verglichen, Koffer steht noch da | Mama erklärt, dass es nicht ihr Koffer ist. Er darf jetzt genommen werden. |

**Vergleichen von Zettel und Koffer** (Koffer ansehen oder beides miteinander benutzen)

- Es genügt, den Zettel gelesen zu haben, auch wenn er noch auf der Theke liegt. Der Koffer darf in der Szene stehen **oder** im Inventar liegen.
- Nur zum Kombinieren mit „Benutzen“ muss Carlos den Zettel dabeihaben. Die Reihenfolge beim Antippen ist egal.
- Es klappt vor und nach dem Gespräch mit Mama.

**Zettel oder Koffer zeigen** (Benutzen, dann Mama)

- Verglichen: gleiches Ergebnis wie Reden.
- Sonst behält Carlos beides, und Mama sagt, was noch fehlt.

**Abnahme:** Alle Reihenfolgen aus Reden, Zettel nehmen, Koffer nehmen und Vergleichen führen zum Parkplatz. Versucht Carlos den Koffer vor dem ersten Gespräch zu nehmen, sagt er wie bisher, dass er erst Mama fragt. Alle anderen Rätsel bleiben unverändert.

## Sprache

Kinder sagen Mama, Objekttexte verwenden Alex.

## Bilder

Geprüft am 21.12.2026.

| Bild | Herkunft | Auffälligkeit |
|---|---|---|
| `kantine.webp` | von Codex auf `feature/03-originaloberflaeche` eingecheckt | Schriftzug „SAP-KANTINE“, Mama als gezeichnete Figur |
| `parkplatz.webp` | aus Codex' Parkplatzbild, Adapter entfernt | **Mercedes-Stern** auf Heck und Felgen |
| `heck-offen.webp` | Ausschnitt aus Codex' Bild mit offener Klappe | **Mercedes-Stern** |
| `saeule-strom.webp` | aus Codex' Parkplatzbild zusammengesetzt | keine |
| `koffer.webp`, `adapter.webp` | aus Codex' Bildern freigestellt | keine |
| `zettel-theke.webp` | Codex' Original aus dem freigegebenen Entwurf, freigestellt | Rest des Fadenkreuzes liegt unter dem Zeichen des Spiels |
| `karte-*.webp` | Ausschnitte aus Codex' Bildern | Parkplatz mit **Mercedes-Stern** |
| `docs/design/SAP-Kantine-V3.png` | freigegebener Entwurf | „SAP“, Carlos und Mama gezeichnet |

Nur beim Bauen übernommen: der Zettel im Inventar unter `assets/privat`.

- [ ] Christoph entscheidet, ob Mercedes-Stern und der Name SAP öffentlich bleiben dürfen. Beides lag schon vor 03A im Repo.

Der Adapter ist im freigegebenen Bild gut 38 cm groß.

## Optische Abnahme

**Visuelle Abnahme** in der SAP-Kantine mit Carlos, Alex, Koffer mit gelbem Band auf dem Boden, blauem Abholzettel auf der Theke und Kaffeemaschine. Keine freistehende Fundfach-Grafik. Auch der alte gezeichnete Parkplatzautomat muss vor dessen Abnahme ersetzt werden. Figuren bleiben anhand von Gesicht, Haaren, Silhouette und Proportionen erkennbar, auch mit anderen Kostümen und beim Laufen. Licht, Schatten, Maßstab, Linien und Perspektive aller Objekte müssen zur Umgebung passen.

## Frühere Fehlerbilder

| Fehlerbild | Gegencheck |
|---|---|
| Heckklappe am Rad, Personen nur an den Beinen, Trainingsrad kaum erkennbar | Auf beiden Geräten Mitte und Rand jedes sichtbaren Ziels prüfen. Rad löst keine Heckklappe aus. Körper und Kopf treffen die Figur. |
| Koffer doppelt oder über Carlos’ Kopf | Aufnahme genau einmal. Auch nach Raumwechsel und Reload nur ein Ort. Kein Inventarsymbol als Figurenbild. |
| Weiße Ränder, Chani ohne Kopfhörer, falsches Bild zum Text | Sichtprüfung vor beiden Hintergründen, Kopfhörer, freigegebene Ansichten, Fußpunkte und Bildzustände einzeln vergleichen. |

## iPhone-Test, kapitelbezogene Schritte

1. Minute 1 — Ohne Erklärung in der Kantine ein Ziel finden und Carlos bewegen. Sind die Icons sichtbar und unaufdringlich?
3. Minute 3 — Zettel aufnehmen, ansehen, eine falsche Kombination probieren und korrigieren. Ist die aktuelle Absicht jederzeit klar?
4. Minute 4 — Zum Parkplatz wechseln, Heckklappe und angrenzendes Rad antippen. Stimmen Laufweg, Trefffläche und Rückmeldung?

## Bestand im ersten Repo

- [ZAP-Koffer](https://github.com/chris79az/walldorf-adventure/blob/b684803ff83108ba20eab53f53dc22f587377bac/public/levels/zap-koffer/level.mjs) führt von der SAP-Kantine über den Ladeparkplatz zum ZAP. Vertauschte Koffer, Adapter, Heckklappe und London-Anruf bilden die Handlung. Carlos, Mama Alex und Schwester Chani sind die zentralen Figuren. Opa gehört zum weiteren Figurenbestand. Texte und Hinweise vor Übernahme mit den Bildern abgleichen.
- 18 referenzierte WebP-Dateien unter public/levels/zap-koffer/ am Prüfstand als Binärdateien abgerufen. Räume kantine, parkplatz, zap. Finale abschluss. Weitere Bilder training, demo, zettel, lampe, adapter, tuete, frei, heck, fund, details, anruf, dunkel, hell, glocke. Dateinachweis ersetzt keine Freistellungs-, Rechte- oder Sichtprüfung. Familienfiguren nur in freigegebenen Ansichten übernehmen.

## Aus dem Projektplan

**Paket 03**

1. Nur die SAP-Kantine überarbeiten. Vier Aktionen, kontextabhängiges Benutzen, Inventarkombinationen und goldene Fadenkreuze gemäß REQUIREMENTS.md. Figuren, Requisiten, Beleuchtung und Laufwege gemäß ARCHITECTURE.md. Den Abholzettel auf der Theke in die Rätselkette einpassen.
2. Echten Screenshot aus der programmierten Oberfläche mit dem Entwurf vergleichen und Christoph zur visuellen Abnahme vorlegen. Bis zur Freigabe keine Arbeit an weiteren Szenen.
3. Anschließend den Parkplatz nach derselben Methode abstimmen. Den bisherigen Automaten ersetzen. Zwei Räume mit Karte, Dialogen, vollständiger Bedienleiste und lokalem Polygonhelfer abnehmen. Codex prüft Änderungen gezielt, Claude übernimmt den vollständigen Durchlauf einschließlich WebKit bei 390 × 844, Inventar, Raumwechsel und Laptop mit Maus.

**Paket 05**

Kantine, EQB am Ladeparkplatz und ZAP mit vollständiger Koffergeschichte, Figuren, Hinweisen, Gegenständen, Karte, London-Finale und Lernanlässen integrieren. Bildrechte, Bildzustände, Freistellung und Texte prüfen. Elternansicht, Unit-Übung und kontrollierten Reset fertigstellen. Kompletten Weg automatisiert und praktisch durchlaufen, auch mit sechs absichtlich falschen Antworten.

## Offene Punkte aus den Tests

Feinschliff, hält die Entwicklungsumgebung nicht auf. Umsetzung erst nach Freigabe.

- [x] 22.12.2026: 15 Sätze berichtigt, die in bestimmten Lagen nicht zu Bild oder Spielstand passten. Grundlage war die Prüfung auf Widersprüche.
- [x] 22.12.2026: Zettel und Koffer kombinieren wurde zu wenig angedeutet. Zeigt man Mama den Zettel, schlägt sie es jetzt vor.
- [x] 22.12.2026: Carlos steht in der Kantine weiter weg von Mama, das Zeichen der Ladesäule sitzt an der Säule statt vor dem Baum. Beides auch im Kapitel „Der falsche Stecker“.
- [x] 22.12.2026: **Funde aus vier Testberichten, weiter Fassung 6.** Freigabe Christoph am 22.12.2026, 14:52 Uhr. Nur Texte und zwei Regeln, Spielstände bleiben gültig.
  - Carlos fragt nicht mehr nach der Nummer am Koffer, wenn er die Sieben schon gefunden hat.
  - Mama kümmert sich um den Zettel, statt einen zu behalten, den er nie genommen hat.
  - Das Auto ist „nicht abgeschlossen“ statt „offen“. Klemmt die Klappe, nennt Mama die Ladesäule.
  - Am Auto weist Mama auf die blaue Tasche hin.
  - Eigene Sätze für Nehmen und Benutzen bei Mama am Auto.
- [x] 22.12.2026: **Durchgang als Kind, Fassung 6.** Freigabe Christoph am 22.12.2026, 13:19 Uhr. Gefunden beim Spielen von Hand.
  - Der offene Kofferraum reagiert überall, nicht nur an der Klappe.
  - „Mamas Auto“ antwortet auf Benutzen wie die Klappe.
  - Gelesen genügt: Der Koffer zeigt die Sieben auch, wenn der Zettel noch auf der Theke liegt.
  - Mama schickt Carlos nach dem Vergleichen gleich los, ohne zweites Gespräch.
  - Der Zettel nennt Chani nicht mehr. Ihren Namen findet Carlos erst am Anhänger der blauen Tasche.
  - Der gesperrte Parkplatz sagt je nach Lage, was fehlt: erst Mama, dann der Koffer.
  - Spielstände der Fassungen 3, 4 und 5 gehen ohne Verlust weiter.
- [x] 22.12.2026: **Natürliche Handlungen, Fassung 5.** Freigabe Christoph am 22.12.2026, 12:14 Uhr. Die bisherigen Wege gehen zusätzlich.
  - Hat Carlos den Zettel dabei und sieht sich den Koffer an, findet er die Sieben.
  - Den Anhänger der blauen Tasche liest man mit Ansehen, vor oder nach dem Einladen.
  - „Benutzen“ auf die offene Klappe lädt den Koffer ein. Schließen lässt sie sich vorher nicht mehr. „Benutzen“ auf die Ladesäule setzt den Adapter ein.
  - Mama kommt, sobald der Koffer im Auto ist, und fragt, wem er gehört. Mit der Antwort endet das Kapitel.
  - Spielstände der Fassungen 3 und 4 gehen ohne Verlust weiter.
- [x] 22.12.2026: **Geschichte am Auto, Fassung 4.** Freigabe Christoph am 22.12.2026: „Zieh alles durch“. Drei Tester hatten unabhängig dieselben Lücken gefunden.
  - Der Koffer kommt mit „Benutzen“ in den offenen Kofferraum, danach ist er nicht mehr im Inventar und steht sichtbar neben der blauen Tasche. Auf die Tasche getippt sagt Carlos, dass daneben noch Platz ist. Danach bleibt die Klappe offen.
  - Am Anhänger der Tasche steht „Chani, ZAP, 7“. Das Gespräch mit Mama am Auto beendet das Kapitel. In die Kantine geht es dann nicht mehr, denn dort ist Mama ins Bild gemalt.
  - Das Auto ist nicht abgeschlossen, das sagt Mama. Ein Satz am Auto erklärt, dass die Klappe ohne Strom nicht aufgeht. Mama sagt am Ende, wo ihr eigener Koffer ist.
  - Fortschritt bis 11. Spielstände der Fassung 3 gehen ohne Verlust weiter, geprüft mit allen Lagen in `tests/staende-3.json`.
- [x] 22.12.2026: „Geschafft!“ bei 8/9. Ursache war ein neuer Schritt ohne Übernahme alter Spielstände.
- Bewusst gelassen: Der Prüfer meldet, dass Mama und das Auto sich überdecken. Sie steht davor, ein Tipp auf sie trifft immer sie.
- [x] 22.12.2026: Texte nach dem Ende, Ablehnungen bei Mama, Koffer und Adapter, Hinweise in Ich-Form, Fortschritt sinkt nicht mehr beim Schließen der Klappe, Carlos steht nicht mehr auf dem Koffer.
- [x] 22.12.2026: ZAP-Studio von der Karte genommen, bis es gebaut ist. Dann `map`, Schlusstext und `total` zusammen anpassen.
- [x] 22.12.2026: Zeichen neben den Abholzettel gesetzt, Mama behält den Zettel ausdrücklich, Wörter erscheinen erst mit der Geschichte.
- [x] 22.12.2026: Fortschritt zählt bis 9 statt 12, solange der dritte Ort fehlt. „Geschafft!“ bei 9/12 sah nach einem Fehler aus. Mit dem ZAP-Studio entsprechend erhöhen.
- [ ] **Bilder:** Nach dem Anschließen führt kein Kabel von der Ladesäule zum Auto. Der Adapter liegt nach dem Einsetzen quer in der Ladesäule, die Stifte zeigen heraus. Der ZAP-Anhänger in der blauen Tasche ist nicht zu sehen. Die Ladesäule wirkt schon vor dem Anschließen voll geladen, die Rücklichter leuchten ohne Strom, und die Zahl 8412 bedeutet nichts. Der Abholzettel sieht aus wie ein blaues Tuch. Alles braucht ein neues Bild.
- [ ] Keine Großansichten. Dafür fehlen Bilder, sie müssten von Christoph oder Codex kommen.

**Prüfbericht vom 22.12.2026, Fassung 6:** grün, 0 Fehler, 0 Hinweise, 258 Spielstände. Die Punkte oben kann der Prüfer nicht erkennen, sie betreffen den Sinn der Texte.
- [x] 23.12.2026: „Kurz üben“ kommt erst ganz am Ende, wenn Mama am Auto den Koffer erkennt. In der Kantine steht dafür eine Wortfrage: „ticket“, wenn Mama den Zettel nimmt, sonst „suitcase“. Die Übung nimmt Wörter aus dem ganzen Kapitel statt nur aus der Kantine.
