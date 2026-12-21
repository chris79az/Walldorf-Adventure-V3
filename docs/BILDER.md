# Bildprüfung

Geprüft am 21.12.2026 von Claude für Paket 03A. Regel siehe [Pflichtenheft B2](LASTEN_PFLICHTENHEFT.md). Offene Punkte entscheidet Christoph.

## Bilder im öffentlichen Repo · `content/chapters/zap-koffer/assets`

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

## Regel

Vorhandene Bilder verwenden. Claude zeichnet und gestaltet keine Bilder. Erlaubt ist nur, vorhandene Bilder unverändert freizustellen, auszuschneiden oder zusammenzusetzen. Fehlt ein Bild, wird es gemeldet und kommt von Christoph oder Codex.

## Nicht im Repo, nur beim Bauen übernommen

GUI-Grafiken und Schrift (`tools/import-ui.mjs`) sowie Laufbild und Porträts von Carlos und Mama (`content/import.mjs`) stammen aus dem ersten Repo. Ebenso der Zettel im Inventar unter `assets/privat`.

## Offen für Christoph

- [ ] Dürfen Mercedes-Stern und der Name SAP öffentlich bleiben? Beides lag schon vor 03A im Repo, für den Test ist es kein Hindernis.
