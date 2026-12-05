# BLACKOUT CITY ⚡

Pixel-Spiel zum Wiederholen von **Reihen- und Parallelschaltung** (2BF, Elektrotechnik).
Die Kurzschluss-Crew hat das Stromnetz sabotiert – die Schüler bringen Bezirk für Bezirk das Licht zurück und besiegen am Ende den Kurzschluss-König.

- **Spiel:** `index.html`
- **Auswertung für die Lehrkraft:** `lehrer.html` (Trefferquote je Thema, häufigste Fehler, Spielerliste)

## Aufbau eines Durchgangs (ca. 10–15 Minuten)

| # | Auftrag | Thema | Aufgabentypen |
|---|---------|-------|---------------|
| 1 | Werkstatt (Meister Ömer) | Ohmsches Gesetz, Messgeräte | Rechnen, Schaltbild auswählen (A in Reihe / V parallel), Wissensfragen |
| 2 | Späti (Dragan) | Reihenschaltung | R_ges, I, Teilspannung, Maschenregel, „Wo liegt die größte Spannung?“, „Lampe kaputt – was leuchtet?“ |
| 3 | Hochhaus (Oma Hilde) | Parallelschaltung | R_ges, n gleiche R, Knotenregel, Zweigströme, „Wo fließt der größte Strom?“ |
| 4 | Serverraum (Zoe) | Blitzrunde | Karten fallen herunter: „Reihe oder Parallel?“ und „Fakt oder Fake?“ |
| 5 | Baustelle (Kai) | Gemischte Schaltungen | Ziel-Widerstand aus 3 gleichen Widerständen bauen, R_ges gemischt, Lampen-Ausfall |
| 6 | Umspannwerk – BOSS | alles zusammen | Gemischte Schaltung Schritt für Schritt: R_23 → R_ges → I → U_1 → U_23 → I_2 |

**Spielmechanik:** 3 Sicherungen = Leben · Combo-Multiplikator · Zeitbonus · fehlerfreier Auftrag gibt eine Ersatzsicherung zurück · nach jedem Fehler wird der Lösungsweg erklärt · alle Zahlen werden jedes Mal neu erzeugt, sodass Wiederholen nicht langweilig wird.

## Rangliste (Supabase)

1. In Supabase einmal `supabase/schema.sql` im **SQL Editor** ausführen.
2. In `js/config.js` die **Project URL** und den **publishable (anon) key** eintragen.
   Der Schlüssel ist dafür gedacht, öffentlich im Browser zu stehen. Die Tabelle erlaubt per Row Level Security nur Lesen und Eintragen.
3. Ohne Eintrag läuft das Spiel im Offline-Modus (Rangliste nur auf dem jeweiligen Gerät).

**Unpassende Namen löschen:** Supabase → Table Editor → `scores` → Zeile markieren → Delete.
Im Spiel ist zusätzlich ein Filter für gängige Beleidigungen eingebaut.

## Datenschutz

Gespeichert werden nur: Gamertag, Klassenkürzel, Avatar-Nummer, Punkte, Trefferquote, Dauer und welche Aufgabentypen falsch waren.
Die Schüler werden im Spiel aufgefordert, **keinen echten Namen** zu verwenden. Es gibt keine Anmeldung und keine Cookies. Schriften werden von Google Fonts geladen.

## Anpassen

- Fragen, Sortierkarten und Fakt/Fake-Aussagen: `js/tasks.js` (Listen `MC`, `SORT`, `FACTS`)
- Zusammensetzung der Aufträge: `MISSION_TASKS` in `js/tasks.js`
- Texte der Figuren: `MISSIONS` in `js/game.js`
