> **Archiv.** Plan vom 22.12.2026, gebaut am 23.12.2026. Heute gelten [ARCHITECTURE.md](../../ARCHITECTURE.md) und [REQUIREMENTS.md](../../REQUIREMENTS.md).

# Plan · Profile und Datenbank (Paket 04, Teil 2)

**Gebaut am 23.12.2026, beide Schritte.** Wie es funktioniert, steht in [ARCHITECTURE.md](../../ARCHITECTURE.md) unter „Spieler und Abgleich“ und „Zugang“.

## Was die Kinder merken

1. Beim Start den eigenen Namen antippen, fertig. Kein Code, keine PIN.
2. XP, Lernstand und Abenteuerstand sind auf jedem Gerät gleich.
3. Ohne Netz läuft das Spiel weiter und gleicht später ab.

## Was gespeichert wird

Eine eigene Datenbank für V3 (Cloudflare D1). Das alte Spiel und seine Daten bleiben unberührt.

| Tabelle | Inhalt |
|---|---|
| `players` | Kennung, angezeigter Name, angelegt am |
| `words` | Englisch, Deutsch, weitere Bedeutungen, Unit, Quelle, für alle Kinder gleich, entfernt am |
| `answers` | jede Antwort: Kind, Wort, richtig, Art, Kapitel, Zeitpunkt, eindeutige Nummer |
| `resets` | je Kind: wie oft Abenteuer und Gelerntes zurückgesetzt wurden |
| `meta` | Prüfwert von Passwort und PIN, Schalter für das Passwort, Fassung der Tabellen und der Wortliste |
| `saves` | je Kind und Kapitel: Abenteuerstand und Fassung |

XP und Lernkasten werden aus `answers` berechnet und nicht getrennt gezählt. Eine eigene Tabelle `progress` gibt es deshalb nicht. So können sie nie auseinanderlaufen. Die eindeutige Nummer verhindert, dass eine Antwort nach einem Netzfehler doppelt zählt.

## Schritte, jeder mit eigener Prüfung

| | Schritt | Daten | Aufwand |
|---|---|---|---|
| 1 | Datenbank und Schnittstelle, Prüfung aller Eingaben auf dem Server | nur erfundene Kinder | mittel |
| 2 | Namensauswahl im Spiel, Abgleich mit dem Browser, Verhalten ohne Netz | nur erfundene Kinder | mittel |

Die Elternansicht mit PIN aus Paket 05 ist seit dem 24.12.2026 ebenfalls gebaut, siehe „Elternbereich“ in [ARCHITECTURE.md](../../ARCHITECTURE.md).

## Regeln

- Alle beginnen bei null. Es gibt keinen Lernfortschritt, der übernommen werden müsste (Christoph, 23.12.2026).
- Zwei Geräte gleichzeitig: Antworten werden zusammengezählt. Beim Abenteuerstand fragt das Spiel, welcher gelten soll.
- Echte Namen, Wörter und Daten kommen nie ins öffentliche Repo, auch nicht in Tests.
- Die Namenswahl ist kein Schutz: Wer das gemeinsame Passwort kennt, kann jeden Namen wählen. So ist es entschieden.

## Entschieden von Christoph am 23.12.2026

1. Drei Namen stehen zur Auswahl. Sie stehen nur in der Datenbank, nie im Repo.
2. Alle Kinder bekommen dieselben Schulwörter. Lernstand und XP zählen je Kind.
3. Bevor echte Namen oder Lernstände gespeichert werden, wird ein gemeinsames Passwort eingeschaltet.
