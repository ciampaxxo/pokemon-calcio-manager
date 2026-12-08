# Pokémon Calcio Manager

Gioco manageriale di calcio con i Pokémon, nello stile di Football Manager, che gira nel browser senza installare nulla.

## Modalità

**Carriera (principale)**
- 4 campionati regionali (Kanto, Hoenn, Sinnoh, Galar), ognuno con 4 divisioni da 10 squadre: 160 club, con rose da 15 giocatori al massimo.
  I Pokémon delle altre regioni giocano nel campionato più vicino: Johto con Kanto, Alola con Hoenn, Unima con Sinnoh, Kalos e Paldea con Galar.
- Ogni forma è un Pokémon a sé e non ci sono evoluzioni. Le forme con BST di almeno 400 (statistiche di Pokémon Essentials) sono uniche: un solo esemplare al mondo. Quando uno di loro si ritira, la stessa specie torna da giovanissima nelle giovanili di un club.
  Le forme più deboli (BST sotto 400) hanno più copie e popolano soprattutto le divisioni inferiori.
- Anche i leggendari sono unici, e ogni club ne può avere al massimo 2. All'inizio ce n'è circa uno ogni quattro club; gli altri possono comparire negli anni nelle giovanili.
- Ogni stagione si giocano:
  - 18 giornate di campionato, con 2 promozioni e 2 retrocessioni fra una divisione e l'altra;
  - le coppe nazionali alla Copa del Rey: tutti i 40 club della regione, gare secche, sorteggio libero fra le divisioni, in casa la squadra di divisione più bassa (turno preliminare fra le 16 più deboli, poi sedicesimi);
  - la Lega dei Campioni e la Coppa delle Regioni: 16 squadre ciascuna, 4 gironi, poi quarti e semifinali andata e ritorno e finale secca;
  - la Coppa dei Tipi: 18 nazionali, una per ogni tipo principale.
- Da gestire:
  - rosa, tattiche (modulo, stile, ritmo, linea, pressione, rigoristi), allenamento con focus e intensità;
  - giovanili, staff, osservatori per regione, mercato con trattative e contratti;
  - rinnovi, cessioni, finanze e sponsor;
  - le strutture della società (vedi sotto);
  - fiducia della dirigenza, esoneri e offerte di lavoro.
- **Strutture.** Ogni club ha sei strutture, dal livello 1 al 5:

  | Struttura | Effetto |
  | --- | --- |
  | Stadio | più posti (da 3.000 a 60.000) e biglietti più cari |
  | Palestra | crescita in allenamento, meno infortuni nelle sedute |
  | Centro Pokémon | infortuni più brevi, recupero più rapido |
  | Pensione Pokémon | giovani più forti e più numerosi |
  | Laboratorio | osservatori più veloci |
  | Poké Market | merchandising, che rende di più con reputazione alta e Pokémon unici o leggendari in rosa |

  Si migliorano con un cantiere alla volta: si paga all'avvio e i lavori durano da 6 a 36 settimane. Ogni livello ha poi una manutenzione settimanale; durante i lavori allo stadio entra l'80% del pubblico. Anche i club della CPU costruiscono quando hanno i soldi.
- **Fondare un club.** Nella nuova carriera si può fondare un club invece di sceglierne uno esistente:
  - si scelgono la regione, il nome, la città, la sigla, l'anno di fondazione, lo stadio, i colori, la divisa e lo stemma (forma, disegno, simbolo o Pokémon simbolo);
  - il club prende il posto del più debole dell'ultima divisione della regione, che fallisce e libera i suoi giocatori;
  - la rosa iniziale è creata in automatico, giovane e da bassa classifica; le strutture partono tutte dal livello 1;
  - i soci chiedono la promozione entro tre stagioni: fino ad allora il fondatore non può essere esonerato.
- Le partite si giocano in diretta, con cambi e tattica a gara in corso, oppure si simulano.
- I Pokémon crescono in allenamento e invecchiano. Squalifiche dopo 6 gialli o un rosso (una giornata), infortuni brevi: 15 giocatori bastano per una stagione.

**Web app**
- Si installa sul telefono o sul computer (manifest e icone) e funziona anche offline, grazie al service worker `sw.js` che tiene in cache tutti i file.
- Sul telefono il menu diventa una barra in basso (Home, Posta, Rosa, Tattiche, Altro), le schede si aprono dal basso e il tabellone usa le sigle dei club.
- Per installarla serve un indirizzo HTTPS (per esempio GitHub Pages). Dopo ogni modifica ai file del gioco va rigenerato il service worker, così i telefoni scaricano la versione nuova: `python3 tools/make-sw.py`.

**Draft (secondaria)**
- 11 turni: a ogni turno scegli un Pokémon fra tre e lo metti in un posto del modulo.
- Il punteggio misura quanto la tua disposizione si avvicina a quella ottima degli stessi giocatori.
- Alla fine affronti quattro sfidanti sempre più forti.

## Dati

Specie, tipi, ritratti e misure vengono dal progetto Pokérole Companion (`dati.json`, `sprite.json`). Le statistiche base (da cui derivano gli attributi calcistici) e il BST di ogni forma vengono dai file PBS di Pokémon Essentials in `tools/pbs/`; gli sprite del campo sono i Followers di Essentials, impacchettati in `data/followers/`. Si convertono con (il terzo argomento, la cartella Followers, serve solo per rifare gli atlanti):

```
python3 tools/build-data.py ../Pokerole-Companion-app/dati.json ../Pokerole-Companion-app/sprite.json [cartella/Followers]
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
node tests/rarity.test.mjs     # forme uniche, copie, rose da 15, massimo 2 leggendari per club
node tests/clubs.test.mjs      # strutture, cantieri della CPU, club fondato, salvataggi vecchi
```

## Struttura

| File | Contenuto |
| --- | --- |
| `js/data.js` | Specie, tipi, ruoli, attributi, moduli |
| `js/world.js` | Generazione di club e giocatori |
| `js/engine.js` | Motore partita a zone, minuto per minuto |
| `js/comps.js` | Competizioni e calendario |
| `js/facilities.js` | Strutture: costi, cantieri, manutenzione, effetti |
| `js/season.js` | Avanzamento: allenamento, finanze, mercato, dirigenza, fine stagione |
| `js/screens.js` | Le schermate della carriera |
| `js/live.js` | La partita in diretta |
| `js/draft.js` | La modalità Draft |
| `js/draftui.js` | Le schermate della modalità Draft |
| `js/store.js` | I salvataggi |

Il motore e i sistemi di gioco prendono spunto, come idee, dalla documentazione di Openfoot Manager; non contengono il suo codice.
