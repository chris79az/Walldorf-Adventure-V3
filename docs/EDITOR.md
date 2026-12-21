# Geometrie-Editor

Legt fest, wo in einer Szene was ist. Er ändert nur `scene_geometry.json`. Geschichte, Rätsel und Bilder bleiben unberührt.

**Öffnen:** auf der Testadresse unter `/editor`, lokal mit `npm run ui:dev` unter `/editor.html`. Läuft am Laptop und auf dem iPhone.

## Vorhandenes Kapitel bearbeiten

Oben Kapitel und Szene wählen, ändern, **Speichern**. Die Datei ersetzt `content/chapters/<id>/scene_geometry.json`. Von Hand geschriebene Geometrie einmal im Editor laden und speichern: `npm run check` verlangt dessen Schreibweise.

## Neues Kapitel

1. **Öffnen:** `chapter_logic.json` und alle Bilder zusammen auswählen.
2. Hintergrund für die erste Szene antippen. Weitere Szenen stehen oben mit einem `+`.
3. Von links nach rechts durch die Reiter gehen, bis nichts mehr rot umrandet ist.

## Reiter

| Reiter | Was man festlegt |
|---|---|
| Boden | Laufflächen und Hindernisse |
| Ablagen | Flächen für Gegenstände. Erhöhte Flächen wie eine Theke bekommen einen eigenen Maßstab. |
| Objekte | Platz, Größe, goldenes Zeichen, Standpunkt, Trefferfläche, Hindernis und Aussehen je Zustand |
| Größe | Wie groß die Figur hinten und vorn ist |
| Ankunft | Wo die Figur startet oder ankommt |
| Vordergrund | Was die Figur verdeckt, wenn sie dahinter steht |

## Bedienung

- Punkte mit Finger oder Maus ziehen. Kleine Punkte auf den Kanten fügen eine Ecke hinzu, ✥ verschiebt alles zusammen.
- Pfeile verschieben den gewählten Punkt um einen Bildpunkt, am Laptop auch die Pfeiltasten, mit Umschalt um zehn.
- **Zurück** nimmt den letzten Schritt zurück. **Zoom** hilft bei kleinen Stellen.
- **Vorschau** zeigt die Szene wie im Spiel in iPhone-Breite, mit laufender Figur.
- Die Ampel prüft ständig mit. Antippen zeigt, was auffällt.
- Nicht gespeicherte Änderungen bleiben auf dem Gerät und werden beim nächsten Öffnen angeboten. Eigene Bilder müssen dann neu geladen werden.

Bilder kann der Editor nicht verändern. Fehlt eines, kommt es von Christoph oder Codex.
