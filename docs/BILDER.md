# Bildregeln

Gelten für jedes Kapitel. Die geprüften Bilder eines Kapitels stehen in `content/chapters/<id>/NOTIZEN.md`.

## Regel

Vorhandene Bilder verwenden. Claude zeichnet und gestaltet keine Bilder. Erlaubt ist nur, vorhandene Bilder unverändert freizustellen, auszuschneiden oder zusammenzusetzen. Fehlt ein Bild, wird es gemeldet und kommt von Christoph oder Codex.

## Quellen

1. Bilder, die schon in V3 liegen.
2. Das erste Repo `walldorf-adventure`, nur lesen.
3. Das private Repo `Walldorf-Adventure-V3-Material`, nur lesen. Christoph hat es am 23.12.2026 genannt. Die Art Bible darin gehört zu einer anderen Geschichte und dient nur für Stil und Maßstab.

Der Online-Bau erreicht nur V3 und das erste Repo. Ein Bild aus dem Material-Repo muss deshalb ins öffentliche V3-Repo und braucht dafür je Bild Christophs Zustimmung.

## Prüfung vor dem Einchecken

- Herkunft und Ersteller festhalten.
- Echte Personen, private Daten, fremde Logos und Marken melden. Christoph entscheidet, ob das Bild öffentlich sein darf.
- Ungeklärte Bilder nicht einchecken. Sie liegen unter `assets/privat` und kommen erst beim Bauen dazu. `bilder.json` im Kapitel nennt je Bild den Pfad im ersten Repo, `content/import.mjs` kopiert sie unverändert.
- GUI-Grafiken, Schrift und Figuren stammen aus dem ersten Repo und werden ebenfalls nur beim Bauen übernommen.
