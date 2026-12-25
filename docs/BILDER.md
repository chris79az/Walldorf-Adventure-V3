# Bildregeln

Gelten für jedes Kapitel. Die geprüften Bilder eines Kapitels stehen in `content/chapters/<id>/NOTIZEN.md`.

## Regel

Vorhandene Bilder verwenden. Claude zeichnet und gestaltet keine Bilder. Erlaubt ist nur, vorhandene Bilder unverändert freizustellen, auszuschneiden oder zusammenzusetzen. Fehlt ein Bild, wird es gemeldet und kommt von Christoph oder Codex.

## Quellen

1. Bilder, die schon in V3 liegen.
2. Das erste Repo `walldorf-adventure`, nur lesen.
3. Das private Repo `Walldorf-Adventure-V3-Material`, nur lesen. Christoph hat es am 23.12.2026 genannt. Die Art Bible darin gehört zu einer anderen Geschichte und dient nur für Stil und Maßstab. Seit dem 25.12.2026 liegen dort auch Texte zu zwei Geschichten, siehe die README dort. Sie sind Vorlagen und nicht zum Bau freigegeben.

Der Online-Bau erreicht nur V3 und das erste Repo. Ein Bild aus dem Material-Repo muss deshalb ins öffentliche V3-Repo und braucht dafür je Bild Christophs Zustimmung.

## Prüfung vor dem Einchecken

- Herkunft und Ersteller festhalten.
- Echte Personen, private Daten, fremde Logos und Marken melden. Christoph entscheidet, ob das Bild öffentlich sein darf.
- Ungeklärte Bilder nicht einchecken. Sie liegen unter `assets/privat` und kommen erst beim Bauen dazu. `bilder.json` im Kapitel nennt je Bild den Pfad im ersten Repo, `content/import.mjs` kopiert sie unverändert.
- GUI-Grafiken, Schrift und Figuren stammen aus dem ersten Repo und werden ebenfalls nur beim Bauen übernommen.

## Bildaufbau

1. Zuerst das vollständige Szenenbild mit allen Gegenständen abstimmen. Erst danach Bewegliches freistellen und den Hintergrund dort ergänzen. Unbewegliches bleibt im Hintergrund.
2. Klappen und Türen brauchen deckungsgleiche Zustandsbilder mit gleicher Kamera und genug Platz zum Öffnen.
3. Je Szene Horizont, Lichtquelle, Schattenrichtung und Maßstab festlegen. Jeder Gegenstand liegt auf einer passenden Fläche. Keine schwebenden Dinge, weißen Ränder oder vereinfachten Ersatzgrafiken.
4. Figuren bleiben an Gesicht, Haaren und Proportionen erkennbar, auch mit anderer Kleidung und beim Laufen.
5. Beim Nehmen verschwinden Gegenstand, Schatten und Ziel gemeinsam. Beim Öffnen wechseln Bild und Trefferfläche zusammen.
6. Die zusammengesetzte Ansicht mit der Vorlage vergleichen.
