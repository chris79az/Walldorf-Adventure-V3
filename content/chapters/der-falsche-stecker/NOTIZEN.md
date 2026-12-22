# Notizen zum Kapitel Der falsche Stecker

Alles, was nur dieses Kapitel betrifft.

## Freigabe

[Drehbuch](DREHBUCH.md) Fassung 3, freigegeben von Christoph am 22.12.2026 („Zieh alles durch“).

## Lösungswege

Beide Wege zum Adapter lassen sich mit beiden Enden verbinden. Alle vier Verbindungen stehen in `solutions`.

| Weg zum Adapter | Ende |
|---|---|
| Carlos schließt den Kofferraum auf und greift in die blaue Tasche | Er benutzt den Adapter mit Mamas Koffer und gibt ihr den Schlüssel |
| Chani bekommt den Schlüssel und holt den Adapter | Er gibt Mama den Adapter oder den Schlüssel, sie bekommt immer beides |

- Der Schlüssel passt auch auf „Mamas Auto“. Mit dem Schlüssel im Inventar reicht „Benutzen“ auf Kofferraum oder Auto.
- Ist der Kofferraum schon offen, holt Chani den Adapter trotzdem, wenn sie den Schlüssel bekommt.
- Der Parkplatz wird frei, sobald Mama das Problem erzählt hat. So weiß Carlos immer, was er sucht.
- `schluessel-zurueck` ist derselbe Autoschlüssel, nachdem Chani ihn zurückgegeben hat. Eine Regel mit `geben` muss den Gegenstand abgeben und kann ihn nicht selbst zurücklegen.

## Bilder

| Bild | Herkunft | Auffälligkeit |
|---|---|---|
| `kantine.webp`, `parkplatz.webp`, `heck-offen.webp`, `karte-*.webp` | unverändert aus dem Kapitel ZAP-Koffer | „SAP-KANTINE“, **Mercedes-Stern** auf Auto und Karte |
| `privat/demo.webp` | erstes Repo, `levels/zap-koffer/demo.webp` | Mamas Koffer mit rotem Anhänger, im Raum 43 cm breit |
| `privat/adapter.webp` | erstes Repo, `levels/zap-koffer/adapter.webp` | vorne zwei runde und eine eckige Öffnung, deshalb im Text nur „drei Stifte“ und „drei Löcher“ |
| `privat/key.webp` | erstes Repo, `ui-art/gui/items/key.webp` | keine |

Mama ist in der Kantine in den Hintergrund gemalt. Die privaten Bilder kommen erst beim Bauen dazu (`bilder.json`).

## Offene Punkte

- [ ] Christoph entscheidet, ob Mercedes-Stern und der Name SAP öffentlich bleiben dürfen.
- [ ] Ein genaues Bild eines britischen Reiseadapters müsste von Christoph oder Codex kommen.
- [ ] Die blaue Tasche ist im Kofferraum klein und dunkel. Das goldene Zeichen hilft beim Finden.
- [x] 22.12.2026: Das Schlussgespräch hatte nach dem Abschluss noch eine Antwort zum Antippen. Sie wäre nie erschienen, weil der Abschluss jedes Gespräch beendet. Jetzt ein Satz von Mama für alle vier Enden, dass Chani den Adapter abends wiederbekommt, steht bei „Geschafft!“.
- „Nehmen“ auf die blaue Tasche gibt den Adapter nicht, sondern den Tipp hineinzugreifen. `nehmen` geht nur bei Gegenständen, die im Bild liegen.
- Bewusst gelassen, Hinweis „Fragen zu dicht“: Die Stellen gibt das Drehbuch vor. Dazwischen liegt immer der Weg über die Karte, den der Prüfer nicht mitzählt.
- Bewusst gelassen, Hinweis „Nie benutzt: chani-nachher“: Der Satz erscheint, wenn man nach dem Ende noch einmal zum Auto geht. So weit spielt der Prüfer nicht.
