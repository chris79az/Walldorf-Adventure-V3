# Plan · Profile und Datenbank (Paket 04, Teil 2)

**Stand 22.12.2026 · Nur ein Plan, nichts davon ist gebaut.** Umsetzung erst nach Christophs LOS. Grundlagen: [ARCHITECTURE.md](../ARCHITECTURE.md), [REQUIREMENTS.md](../REQUIREMENTS.md).

## Was die Kinder merken

1. Beim Start den eigenen Namen antippen, fertig. Kein Code, keine PIN.
2. XP, Lernstand und Abenteuerstand sind auf jedem Gerät gleich.
3. Ohne Netz läuft das Spiel weiter und gleicht später ab.

## Was gespeichert wird

Eine eigene Datenbank für V3 (Cloudflare D1). Das alte Spiel und seine Daten bleiben unberührt.

| Tabelle | Inhalt |
|---|---|
| `players` | Kennung, angezeigter Name, angelegt am |
| `words` | Englisch, Deutsch, weitere Bedeutungen, Unit, Buch, für alle Kinder gleich, entfernt am |
| `answers` | jede Antwort: Kind, Wort, richtig, Art, Kapitel, Zeitpunkt, eindeutige Nummer |
| `progress` | je Kind und Wort: gesehen, richtig, falsch, Lernkasten, zuletzt, fällig |
| `saves` | je Kind und Kapitel: Abenteuerstand und Fassung |

XP werden aus `answers` berechnet und nicht getrennt gezählt. So können sie nie auseinanderlaufen. Die eindeutige Nummer verhindert, dass eine Antwort nach einem Netzfehler doppelt zählt.

## Schritte, jeder mit eigener Prüfung

| | Schritt | Daten | Aufwand |
|---|---|---|---|
| 1 | Datenbank und Schnittstelle, Prüfung aller Eingaben auf dem Server | nur erfundene Kinder | mittel |
| 2 | Namensauswahl im Spiel, Abgleich mit dem Browser, Verhalten ohne Netz | nur erfundene Kinder | mittel |
| 3 | Übernahme proben: alte Daten nur lesen, sichern, in eine Testkopie einspielen, Summen je Kind vergleichen | **eigenes LOS** | mittel |
| 4 | Echte Übernahme. Bei jeder Abweichung Abbruch. Im Original wird nichts geändert oder gelöscht | **eigenes LOS** | klein |

Die Elternansicht mit PIN bleibt in Paket 05.

## Regeln

- Der jetzige Lernstand im Browser (`walldorf.v3-lernen`) wird beim ersten Anmelden dem gewählten Namen gutgeschrieben, einmalig.
- Zwei Geräte gleichzeitig: Antworten werden zusammengezählt. Beim Abenteuerstand gilt der neuere, vorher fragt das Spiel nach.
- Echte Namen, Wörter und Daten kommen nie ins öffentliche Repo, auch nicht in Tests.
- Die Namenswahl ist kein Schutz: Wer die Adresse kennt, kann jeden Namen wählen. So ist es entschieden. Die Testadresse ist seit dem 22.12.2026 ohne Passwort offen. Vor echten Daten der Kinder kommt ein gemeinsames Passwort davor.

## Entschieden von Christoph am 23.12.2026

1. Drei Namen stehen zur Auswahl. Sie stehen nur in der Datenbank, nie im Repo.
2. Alle Kinder bekommen dieselben Schulwörter. Lernstand und XP zählen je Kind.
3. Bevor echte Namen oder Lernstände gespeichert werden, wird ein gemeinsames Passwort eingeschaltet.
