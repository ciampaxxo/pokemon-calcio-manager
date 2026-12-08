# Pokémon Calcio Manager

Gioco manageriale di calcio con i Pokémon, nello stile di Football Manager, che gira nel browser senza installare nulla.

## Modalità

**Carriera (principale)**
- 9 campionati regionali (Kanto, Johto, Hoenn, Sinnoh, Unima, Kalos, Alola, Galar, Paldea), ognuno con 3 divisioni da 10 squadre: 270 club.
- Ogni stagione si giocano:
  - 18 giornate di campionato, con 2 promozioni e 2 retrocessioni fra una divisione e l'altra;
  - le coppe nazionali, con la prima divisione e le prime 6 della seconda;
  - la Lega dei Campioni e la Coppa delle Regioni: 32 squadre, gironi, poi eliminazione diretta andata e ritorno;
  - la Coppa dei Tipi: 18 nazionali, una per ogni tipo principale.
- Da gestire:
  - rosa, tattiche (modulo, stile, ritmo, linea, pressione, rigoristi), allenamento con focus e intensità;
  - giovanili, staff, osservatori per regione, mercato con trattative e contratti;
  - rinnovi, cessioni, finanze, strutture e sponsor;
  - fiducia della dirigenza, esoneri e offerte di lavoro.
- Le partite si giocano in diretta, con cambi e tattica a gara in corso, oppure si simulano.
- I Pokémon crescono, invecchiano e si evolvono.

**Draft (secondaria)**
- 11 turni: a ogni turno scegli un Pokémon fra tre e lo metti in un posto del modulo.
- Il punteggio misura quanto la tua disposizione si avvicina a quella ottima degli stessi giocatori.
- Alla fine affronti quattro sfidanti sempre più forti.

## Dati

Statistiche e sprite vengono dal progetto Pokérole Companion (`dati.json`, `sprite.json`) e si convertono con:

```
python3 tools/build-data.py ../Pokerole-Companion-app/dati.json ../Pokerole-Companion-app/sprite.json
```

Gli attributi calcistici (Velocità, Fisico, Resistenza, Tiro, Passaggio, Dribbling, Difesa, Parate) si ricavano da Forza, Destrezza, Vitalità, Speciale, Intuito, PS, altezza, peso e tipi.

Il ruolo naturale di ogni specie si assegna a quote, così i portieri restano pochi (circa il 7%).

## Avvio

Serve un qualsiasi server statico, perché i moduli ES non si caricano da `file://`:

```
python3 -m http.server
```

Poi apri `http://localhost:8000`. I salvataggi restano nel browser (IndexedDB) e si possono esportare dalle Impostazioni.

## Test

```
node tests/world.test.mjs      # generazione del mondo
node tests/engine.test.mjs 1200  # taratura del motore partita
node tests/season.test.mjs 2   # due stagioni complete simulate
```

## Struttura

| File | Contenuto |
| --- | --- |
| `js/data.js` | Specie, tipi, ruoli, attributi, moduli |
| `js/world.js` | Generazione di club e giocatori |
| `js/engine.js` | Motore partita a zone, minuto per minuto |
| `js/comps.js` | Competizioni e calendario |
| `js/season.js` | Avanzamento: allenamento, finanze, mercato, dirigenza, fine stagione |
| `js/screens.js` | Le schermate della carriera |
| `js/live.js` | La partita in diretta |
| `js/draft.js` | La modalità Draft |
| `js/draftui.js` | Le schermate della modalità Draft |
| `js/store.js` | I salvataggi |

Il motore e i sistemi di gioco prendono spunto, come idee, dalla documentazione di Openfoot Manager; non contengono il suo codice.
