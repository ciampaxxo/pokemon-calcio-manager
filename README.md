# Pokémon Calcio Manager

Gioco manageriale di calcio con i Pokémon, nello stile di Football Manager, che gira nel browser senza installare nulla.

## Modalità

**Carriera (principale)**
- 10 campionati regionali (Kanto, Johto, Hoenn, Sinnoh, Unima, Kalos, Alola, Galar, Paldea e Insubria), ognuno con 4 divisioni da 10 squadre: 400 club. I club portano i nomi italiani delle città e dei luoghi della loro regione; l'Insubria ha le sue città (Mediolanum, Belgiro, Vergate, Nebbiate, Valforno…). Le rose partono da 15 giocatori e possono arrivare a 24 (minimo 13, con almeno 2 portieri, 4 difensori, 4 centrocampisti e 2 attaccanti).
  Ogni Pokémon nasce e gioca soprattutto nel campionato della sua regione; l'Insubria non ha Pokémon propri e li prende da tutte le regioni.
- Ogni forma è un Pokémon a sé e non ci sono evoluzioni. Gli esemplari per forma dipendono dal BST (statistiche di Pokémon Essentials): da 500 in su ne esistono 2, da 400 a 499 ne esistono 3. Quando uno di loro si ritira, la stessa specie torna da giovanissima nelle giovanili di un club.
  Le forme più deboli (BST sotto 400) hanno più copie, quante ne servono a riempire le rose, e popolano soprattutto le divisioni inferiori.
- Leggendari, ultra creature e forme paradosso esistono in un solo esemplare.
- Ogni Pokémon ha anche la sua versione **shiny**: un solo esemplare al mondo, un po' più forte della forma normale (circa 4 punti di valutazione), con i suoi sprite. `tools/build-shiny.py` crea gli atlanti `data/followers/shinyN.png` dalla cartella «Followers shiny» di Essentials.
- Ogni club può avere al massimo 2 leggendari. All'inizio ce n'è circa uno ogni quattro club; gli altri possono comparire negli anni nelle giovanili.
- Ogni stagione si giocano:
  - 18 giornate di campionato: l'ultima retrocede e la prima della divisione sotto sale; la penultima e la seconda della divisione sotto si giocano uno spareggio di andata e ritorno;
  - le coppe nazionali alla Copa del Rey: tutti i 40 club della regione, gare secche, sorteggio libero fra le divisioni, in casa la squadra di divisione più bassa (turno preliminare fra le 16 più deboli, poi sedicesimi);
  - la Lega dei Campioni e la Coppa delle Regioni: 16 squadre ciascuna, 4 gironi, poi quarti e semifinali andata e ritorno e finale secca;
  - la Coppa dei Tipi: 18 nazionali, una per ogni tipo principale; se alleni in prima divisione, a inizio stagione puoi sceglierne una da allenare e convocare tu i giocatori (pagina Nazionale).
  - un trofeo disegnato per ogni coppa, nello stile del paese a cui si ispira la regione (Insubria: trofei italiani), in Bacheca, Carriera e Albo d'oro.
- Da gestire:
  - rosa, tattiche (modulo, stile, ritmo, linea, pressione, rigoristi), allenamento con focus e intensità;
  - giovanili, staff, osservatori per regione, mercato con trattative e contratti;
  - rinnovi, cessioni, finanze e sponsor;
  - le strutture della società (vedi sotto);
  - fiducia della dirigenza, esoneri e offerte di lavoro.
- **Mercato attivo**, sull'esempio di Openfoot Manager:
  - nelle finestre (precampionato e giornate 9-11) i club del computer comprano, vendono e si prestano giocatori fra loro: qualche centinaio di trasferimenti a stagione;
  - ogni club mette in lista chi non gli serve e compra per coprire il reparto più scoperto o migliorare il titolare più debole, nei limiti di cassa e monte stipendi;
  - i colpi più grossi passano dalle voci di mercato e si chiudono, o saltano, la settimana dopo;
  - prestiti fino a fine stagione: i giovani che non giocano vanno in una divisione più bassa; anche l'utente può offrire i suoi giocatori in prestito o chiederne;
  - arrivano offerte anche per i giocatori non in vendita;
  - il Centro trasferimenti raccoglie movimenti ufficiali, voci, prestiti e record.
- **Budget della dirigenza**: a inizio stagione la dirigenza fissa un budget per il mercato e uno per gli stipendi; il 75% delle cessioni torna sul mercato e i fondi si possono spostare fra i due (1 M di mercato vale 300 mila ₽ l'anno di stipendi).
- **Staff**: oltre ad assumere, si possono mandare i collaboratori a un corso di aggiornamento che li porta a una stella in più (con lo stipendio che sale).
- **Livelli fra le divisioni**: un giocatore sceglie guardando la forza della squadra e lo stipendio offerto. Per scendere in un club più debole di lui chiede un ingaggio più alto (+8% per ogni punto di distacco oltre i 6; a fine carriera il margine cresce): pagando, o accogliendo le sue richieste, anche una squadra modesta può convincerlo. Chi è troppo forte per la sua squadra chiede la cessione o un rinnovo più caro; i talenti rinascono più spesso nei vivai dei club grandi.
- **Mercato giorno per giorno**: con la finestra aperta il tempo passa un giorno alla volta (le partite si giocano la domenica). «Continua» si ferma a ogni novità, «Un giorno» avanza di un solo giorno.
- **Trattative con i club** (pagina Trattative): offri una cifra, pagabile subito o in 2-3 rate annuali, con una percentuale sulla futura rivendita e un tuo giocatore in cambio. Il club risponde dopo uno o due giorni: accetta, rilancia o rifiuta; le offerte irrisorie lo irritano e dopo troppi no chiude per una settimana. Le offerte per i tuoi giocatori arrivano nella posta: accetta, rifiuta (il giocatore può restarci male) o fai una controproposta. Alla chiusura del mercato le trattative aperte saltano.
- **Trattative con il giocatore**: ognuno ha le sue richieste (ruolo, durata, clausola rescissoria se scende di livello, premio alla firma se svincolato). Ogni richiesta accolta riduce di un quinto il sovrapprezzo per giocare in una squadra più debole. Tre tentativi, poi si alza dal tavolo. Dopo l'accordo, visite mediche e annuncio il giorno dopo. Una promessa non mantenuta fa crollare il morale; con la clausola un club più importante può portarti via il giocatore.
- **Contratti e rinnovi**: a inizio carriera tutti i contratti durano 5 stagioni. Il rinnovo si tratta in qualsiasi momento quando mancano 3 stagioni o meno. Avvisi per i contratti in scadenza a inizio stagione, a metà e verso la fine; dalla seconda metà della stagione gli altri club possono strappare un pre-contratto e portare via il giocatore a parametro zero.
- **Premi e contributi**: a inizio stagione la società versa un contributo che cresce con la divisione e con il piazzamento dell'anno prima; a fine campionato si incassano i premi per la posizione, un bonus per la promozione o un paracadute per la retrocessione; le coppe pagano ogni turno superato, l'accesso e le vittorie nei gironi europei e anche il finalista sconfitto. Tutte le cifre sono nella pagina Finanze.
- **Conti in rosso**: un saldo negativo costa interessi ogni settimana e fa perdere fiducia alla dirigenza; un buco più grande di un anno di entrate costa la panchina.
- **Prestito bancario**: per uscire dal rosso o finanziare i lavori, da restituire in una stagione con l'8% di interessi.
- **Mercato con filtri** a forbice (valutazione, età, prezzo richiesto), stipendio massimo, divisione, tipo, rarità, potenziale, contratti in scadenza e «Alla mia portata»; risultati a pagine e ordinabili; «Trova giocatori simili» dalla scheda di un giocatore.
- **Consigli dello staff** nelle trattative, **preparazione della partita** (fino a 3 sessioni: possesso, non possesso, palle inattive), **indicazioni dalla panchina** in diretta, **analisi del dopo partita** (mappe di calore e rete dei passaggi) e **sorteggi di coppa animati**, sull'idea delle novità di FM27 Touch.
- **Calendario** della stagione mese per mese, con la data di oggi: competizioni, finestre di mercato, avversari e risultati.
- **Note di aggiornamento** nel menu principale e nelle impostazioni (`js/patchnotes.js`).
- **Amichevoli di precampionato** organizzate dall'allenatore, e una segnalazione quando nelle giovanili arriva un possibile fenomeno.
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
- I Pokémon crescono in allenamento e invecchiano. Squalifiche dopo 6 gialli o un rosso (una giornata), infortuni brevi: una rosa da 15 basta per una stagione, ma allungarla aiuta.

**Web app**
- Si installa sul telefono o sul computer (manifest e icone) e funziona anche offline, grazie al service worker `sw.js` che tiene in cache tutti i file.
- Sul telefono il menu diventa una barra in basso (Home, Mercato, Rosa, Tattiche, Altro; la Posta è fra le schede in alto della Home), le schede si aprono dal basso e il tabellone usa le sigle dei club. In alto, le schede del gruppo della sezione aperta (per esempio Rosa · Tattiche · Allenamento · Giovanili).
- Il menu è diviso in gruppi con icone; la home mette in evidenza la prossima partita, i numeri principali e l'analisi dell'ultima partita.
- Nelle tattiche si trascinano i giocatori per scambiarli (anche con il dito); la formazione resta la stessa da una stagione all'altra.
- Nelle trattative club e giocatori si avvicinano alla tua offerta a ogni giro, fino a un margine nascosto.
- Nelle trattative il giocatore giudica il livello della tua squadra dalla classifica (e dal piazzamento dell'anno prima), non dalla forza della rosa. Le promesse di minutaggio valgono dalle partite dopo la firma. La posta avvisa dell'ultima settimana e dell'ultimo giorno di mercato, e dei ritiri (annuncio in primavera, conferma a fine stagione).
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
node tests/clubs.test.mjs      # strutture, club fondato, mercato attivo e prestiti, salvataggi vecchi
```

## Struttura

| File | Contenuto |
| --- | --- |
| `js/data.js` | Specie, tipi, ruoli, attributi, moduli |
| `js/world.js` | Generazione di club e giocatori |
| `js/engine.js` | Motore partita a zone, minuto per minuto |
| `js/comps.js` | Competizioni e calendario |
| `js/market.js` | Mercato fra i club, prestiti, voci, budget della dirigenza |
| `js/facilities.js` | Strutture: costi, cantieri, manutenzione, effetti |
| `js/season.js` | Avanzamento: allenamento, finanze, mercato, dirigenza, fine stagione |
| `js/screens.js` | Le schermate della carriera |
| `js/live.js` | La partita in diretta |
| `js/draft.js` | La modalità Draft |
| `js/draftui.js` | Le schermate della modalità Draft |
| `js/store.js` | I salvataggi |

Il motore e i sistemi di gioco prendono spunto, come idee, dalla documentazione di Openfoot Manager; non contengono il suo codice.
