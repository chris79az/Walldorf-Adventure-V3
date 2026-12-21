# Bildregeln

Gelten für jedes Kapitel. Die geprüften Bilder eines Kapitels stehen in `content/chapters/<id>/NOTIZEN.md`.

## Regel

Vorhandene Bilder verwenden. Claude zeichnet und gestaltet keine Bilder. Erlaubt ist nur, vorhandene Bilder unverändert freizustellen, auszuschneiden oder zusammenzusetzen. Fehlt ein Bild, wird es gemeldet und kommt von Christoph oder Codex.

## Prüfung vor dem Einchecken

- Herkunft und Ersteller festhalten.
- Echte Personen, private Daten, fremde Logos und Marken melden. Christoph entscheidet, ob das Bild öffentlich sein darf.
- Ungeklärte Bilder nicht einchecken. Sie liegen unter `assets/privat` und kommen erst beim Bauen dazu. `bilder.json` im Kapitel nennt je Bild den Pfad im ersten Repo, `content/import.mjs` kopiert sie unverändert.
- GUI-Grafiken, Schrift und Figuren stammen aus dem ersten Repo und werden ebenfalls nur beim Bauen übernommen.
