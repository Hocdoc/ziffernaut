# Ziffernaut

Rechnen im Weltall: ein Rechentrainer für die 2. bis 4. Klasse Volksschule, gezeichnet in ein kariertes Rechenheft.
Läuft im Browser auf Handy, Tablet und Computer, auf Deutsch oder Englisch (je nach Browser-Sprache, umschaltbar).

## Spiele

| Spiel | Worum es geht |
| --- | --- |
| Meteoritenhagel | Rechnungen fallen vom Himmel und werden mit der richtigen Antwort abgeschossen |
| Raketenstart | 60 Sekunden, jede richtige Antwort lässt die Rakete steigen |
| Sternenpaare | Memory aus Rechnung und Ergebnis, ohne Zeitdruck |
| Training | 10 Rechnungen mit Tipps, dazu Lückenrechnungen, Teilen mit Rest und schriftliches Rechnen |

Jede gelöste Rechnung bringt einen Stern. Damit gibt es im Hangar neue Raketen und Mitflieger, dazu Sticker und
eine Rekordliste je Spiel und Klasse. Falsch gelöste Rechnungen kommen öfter wieder, bis sie sitzen.

Die Zahlenräume folgen dem österreichischen Lehrplan der Volksschule (2023): bis 100, bis 1000, bis 1 000 000.

Alle Daten liegen nur im `localStorage` des Browsers. Es gibt keinen Server, keine Werbung und kein Tracking.
Nach dem ersten Besuch funktioniert das Spiel auch offline.

Unter „Für Eltern“ lässt sich der Spielstand als Datei speichern und wieder laden. Eine andere Adresse kann ihn auch per
Link übergeben: `#/import/` und dahinter der mit `encodeURIComponent` kodierte Inhalt von `ziffernaut:v1`.

## Entwickeln

```sh
npm install
npm run dev      # Entwicklungsserver
npm test         # Tests der Rechenlogik und des Spielstands
npm run build    # fertige Seite in dist/
```

## Auf GitHub Pages veröffentlichen

1. Auf GitHub ein leeres Repository anlegen (für kostenloses Pages öffentlich).
2. Dort unter *Settings → Pages → Source* den Eintrag **GitHub Actions** wählen.
3. Hochladen:

   ```sh
   git remote add origin git@github.com:<name>/ziffernaut.git
   git push -u origin main
   ```

Danach baut `.github/workflows/deploy.yml` die Seite bei jedem Push neu. Adresse: `https://<name>.github.io/ziffernaut/`

## Aufbau

- `src/math/` Rechnungen erzeugen, formatieren, Tipps (ohne Oberfläche, getestet)
- `src/games/` die vier Spiele
- `src/views/` Startseite, Hangar, Rekorde, Eltern, Ergebnis, Impressum (Name und Ort in `imprint.ts`)
- `src/ui/` Zeichnungen (SVG), Tastenfeld, Rechenkästchen
- `src/i18n.ts` alle Texte, `src/audio.ts` alle Klänge (im Browser erzeugt)

Schriften: Grandstander und Andika, beide SIL Open Font License 1.1 (`public/font-licenses.txt`).
