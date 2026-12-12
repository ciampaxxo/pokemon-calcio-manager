// Note di aggiornamento: la più recente per prima. Si leggono dal menu principale e dalle impostazioni.
import { esc, modal } from './ui.js';

export const PATCH_NOTES = [
  { v: '1.6', d: '12 dicembre 2026', t: 'I trofei', l: [
    'Ogni coppa ha il suo trofeo disegnato, con uno stile per regione: la coppa con lo scudo d\'oro e quella slanciata con la rosetta per Insubria, la corona per Galar, l\'esagono per Kalos, la coppa con la corona sul coperchio per Paldea, il pallone per Unima, la stella e il crisantemo per Kanto.',
    'Lacca rossa e oro con il portale torii per Johto, onde e conchiglie per Hoenn, cristalli di ghiaccio e fiocchi di neve per Sinnoh, totem di legno e tavola da surf con i fiori per Alola.',
    'Coppe fra regioni: la Lega dei Campioni ha la coppa d\'argento dalle grandi orecchie, la Coppa delle Regioni la coppa alta a petali sul plinto giallo, la Coppa dei Tipi il trofeo dorato con due figure che reggono il globo.',
    'Il campionato di Prima Divisione si vince in oro, la Seconda in argento, la Terza in bronzo, la Quarta in acciaio.',
    'La Bacheca del club mostra i trofei con quante volte e in che stagioni sono stati vinti. In Carriera c\'è la bacheca dell\'allenatore (dai trofei vinti da ora in poi), nell\'Albo d\'oro la galleria di tutti i trofei e un trofeo accanto a ogni vincitrice.'
  ] },
  { v: '1.5', d: '12 dicembre 2026', t: 'Allena una nazionale', l: [
    'Nuova pagina Nazionale (gruppo Stagione), che si sblocca quando alleni un club di prima divisione: a inizio stagione scegli quale delle 18 nazionali allenare nella Coppa dei Tipi di fine stagione. Per ogni tipo vedi quanti Pokémon ci sono e quanto è forte la squadra.',
    'Convocazioni: da 16 a 23 Pokémon del tipo scelto, da qualsiasi club, con almeno 2 portieri. Filtri per ruolo e nome, «Convoca i migliori» per una lista pronta, modulo e stile per il torneo. Puoi cambiare tutto fino all\'inizio della coppa.',
    'Chi è infortunato quando comincia il torneo viene sostituito dal vice con il migliore rimasto; se ne hai convocati meno di 16 completa lui la lista.',
    'Le partite della tua nazionale si giocano come quelle del club: preparazione, diretta o simulazione, analisi del dopo partita. Durante la coppa la pagina Tattiche ha i pulsanti Club e Nazionale.',
    'Messaggi nella posta: l\'invito a inizio stagione, il promemoria tre settimane prima del torneo e il risultato finale. Vincere la coppa alza la tua reputazione da allenatore (finale e semifinale un po\' meno).'
  ] },
  { v: '1.4', d: '11 dicembre 2026', t: 'Mercato più equilibrato', l: [
    'Svincolati: niente cartellino, ma l\'agente chiede un premio alla firma legato al valore del giocatore (circa un quarto/un terzo del valore) e uno stipendio un po\' più alto. Le pretese calano man mano che la finestra va avanti, fino a un quarto in meno all\'ultimo giorno: non conviene più fare tutto il primo giorno.',
    'Giovani svincolati: i club del computer tengono i loro talenti delle giovanili (potenziale alto) invece di svincolarli a 18 anni; fra i nuovi svincolati i giovanissimi sono pochi e meno pronti.',
    'I club del computer tengono d\'occhio i migliori svincolati e li ingaggiano durante il mercato.',
    'Prezzi dei club più bassi: i titolari costano poco sopra il loro valore, le riserve un po\' sotto, e con 1-2 anni di contratto il prezzo scende.',
    'Trattative più morbide: il club parte da una richiesta più vicina al minimo, scende più in fretta verso la tua offerta e ha un margine nascosto più ampio, che cresce verso la fine del mercato. Anche il giocatore concede di più sullo stipendio.'
  ] },
  { v: '1.3', d: '11 dicembre 2026', t: 'Aspettative giuste e avvisi di mercato', l: [
    'Sul telefono la barra in basso ha Mercato al posto di Posta. La Posta si apre dalle schede in alto della Home; il numero dei messaggi nuovi è sul pulsante Home, quello delle trattative che aspettano una tua risposta su Mercato.',
    'Promesse ai giocatori: per chi arriva a stagione in corso contano solo le partite giocate dalla squadra dopo la firma, non quelle di tutta la stagione. Con meno di 6 partite a disposizione la promessa non si giudica.',
    'Trattative: il giocatore giudica il livello della tua squadra dai risultati, non dalla forza della rosa: la classifica di quest\'anno (sempre di più man mano che si gioca), a inizio stagione il piazzamento dell\'anno scorso o il prestigio del club. Una squadra prima in classifica convince più facilmente giocatori migliori.',
    'Ritiri: in primavera i giocatori anziani della tua rosa annunciano se smetteranno a fine stagione (messaggio nella posta e avviso nella scheda; non rinnovano più) e a fine stagione arriva il messaggio con chi si è ritirato.',
    'Avvisi di chiusura del mercato, in estate e in inverno: all\'inizio dell\'ultima settimana e nell\'ultimo giorno utile, con il numero di trattative aperte e i pulsanti per andare alle trattative o al mercato.'
  ] },
  { v: '1.2', d: '11 dicembre 2026', t: 'Nuova grafica, trascinamento e trattative più vere', l: [
    'Nuova home: la prossima partita in evidenza con i due stemmi, riquadri rapidi (classifica, fiducia, condizione, saldo, posta) e l\'ultima partita con la sua analisi sempre consultabile.',
    'Menu diviso in gruppi con icone (Ufficio, Squadra, Stagione, Mercato, Società, Gioco). Sul telefono, in alto, le schede del gruppo per passare da una sezione all\'altra; il menu «Altro» è diviso per gruppi.',
    'Tattiche: trascina un giocatore su un altro per scambiarli, o dall\'elenco al campo con la maniglia ⠿. Funziona anche con il dito.',
    'L\'analisi del dopo partita ora funziona anche dopo le partite giocate in diretta (prima risultava vuota).',
    'Aggiornamenti: il codice del gioco ora si scarica sempre fresco quando c\'è rete (prima poteva restare la versione vecchia salvata nel dispositivo). Se arriva una versione nuova a gioco aperto compare «Aggiornamento pronto».',
    'La formazione non viene più rifatta a inizio stagione: resta la tua, il vice sostituisce solo chi non c\'è più o non è disponibile.',
    'Trattative: club e giocatori si avvicinano alla tua offerta a ogni giro, di più se rilanci davvero; sotto la richiesta minima c\'è un margine nascosto (club con pochi soldi, giocatore scontento, contratto in scadenza). Un rilancio di almeno un quarto della distanza non consuma pazienza.',
    'Quando vendi, il club acquirente alza sempre un po\' l\'offerta, arriva al suo massimo se sei vicino e a volte fa uno sforzo finale.'
  ] },
  { v: '1.1', d: '11 dicembre 2026', t: 'Mercato con filtri e novità in stile FM27', l: [
    'Mercato: tutti i giocatori, a pagine da 25 a 200, ordinabili per valutazione, prezzo, età, potenziale e stipendio.',
    'Nuovi filtri: forbice di valutazione, età e prezzo richiesto, stipendio massimo, divisione del club, tipo, rarità (unici, shiny, rari, comuni), potenziale, contratto in scadenza, niente leggendari e «Alla mia portata» (budget e margine stipendi).',
    'Si vede il prezzo che chiede oggi il club, non solo il valore.',
    'Tattiche: la condizione dei titolari si vede sul campo (barra sotto ogni giocatore) e nella nuova tabella «In campo», con morale e stato.',
    '«Trova giocatori simili»: dalla scheda di un giocatore, alternative con ruolo, attributi ed età vicini.',
    'Consigli dello staff nelle trattative: l’osservatore stima quanto chiede il club o fin dove può arrivare chi compra; l’allenatore in seconda dice quanto chiederebbe il giocatore accogliendo le sue richieste.',
    'Preparazione della partita: fino a 3 sessioni (possesso, non possesso, palle inattive) prima di ogni gara.',
    'Indicazioni dalla panchina durante la diretta (Incoraggia, Pretendi di più, Mantieni la calma, Concentrazione): la squadra può reagire bene o male.',
    'Analisi del dopo partita: mappe di calore delle due squadre e rete dei passaggi della tua.',
    'Sorteggi di coppa animati quando coinvolgono la tua squadra, con la velocità che scegli nelle impostazioni.',
    'Le città dell’Insubria: Belgiro, Vergate, Nebbiate, Valforno, Borgo Gran cima, ValSonda, Borgo Olona, Cerchia, Verde Pista, Borgo Mosto e Mediolanum.'
  ] },
  { v: '1.0', d: '11 dicembre 2026', t: 'Shiny, Insubria e calendario', l: [
    'Dieci campionati regionali: ai nove delle regioni dei giochi si aggiunge l’Insubria, con le città di Mediolanum, Belgiro, Vergate, Nebbiate, Valforno e le altre, e Pokémon di tutte le regioni.',
    'Squadre con i nomi italiani delle città e dei luoghi delle regioni (Smeraldopoli, Fiordoropoli, Porto Alghepoli…). Galar, Alola e Paldea tengono i nomi originali.',
    'Versioni shiny: ogni Pokémon ha la sua, in un solo esemplare al mondo e un po’ più forte (circa 4 punti di valutazione). Ha i suoi sprite e un bordo dorato.',
    'Nuove copie: le forme con BST da 400 a 499 esistono in 3 esemplari, quelle da 500 in su in 2. Leggendari, ultra creature e forme paradosso restano unici. Le forme più deboli hanno le copie che servono a riempire le rose.',
    'Calendario della stagione mese per mese, con la data di oggi in alto: competizioni, finestre di mercato, avversari e risultati.',
    'Cifre più precise: nelle trattative si può offrire in mila ₽ o in milioni, con passi da 10 mila ₽.',
    'Posta su telefono in verticale: il messaggio aperto e i suoi pulsanti (come «Apri la trattativa») stanno sopra l’elenco.',
    'Note di aggiornamento nel menu principale e nelle impostazioni.'
  ] },
  { v: '0.9', d: '11 dicembre 2026', t: 'Nove campionati', l: [
    'Tornano i campionati di tutte le regioni: Kanto, Johto, Hoenn, Sinnoh, Unima, Kalos, Alola, Galar e Paldea.',
    'Mercato delle squadre del computer più veloce.'
  ] },
  { v: '0.8', d: '8 dicembre 2026', t: 'Mercato giorno per giorno', l: [
    'Durante il mercato il tempo passa un giorno alla volta: i club rispondono dopo uno o due giorni.',
    'Trattative con i club (cifra, rate, percentuale sulla rivendita, giocatore in cambio) e con i giocatori (stipendio, durata, premio alla firma, ruolo promesso, clausola).',
    'Rinnovi trattabili prima della scadenza, avvisi sui contratti in scadenza, pre-contratti a parametro zero. In una carriera nuova tutti i contratti durano 5 stagioni.',
    'Pagina Trattative con le trattative in corso e i contratti in scadenza.'
  ] },
  { v: '0.7', d: '8 dicembre 2026', t: 'Partita in diretta fedele', l: [
    'Il campo della partita in diretta riproduce le azioni vere del motore: passaggi, contrasti, tiri, parate, gol.'
  ] },
  { v: '0.6', d: '8 dicembre 2026', t: 'Stipendi e forza della squadra', l: [
    'Il giocatore sceglie in base alla forza della squadra e allo stipendio: pagando di più si convince anche chi è più forte.',
    'Spareggi promozione-retrocessione, divisioni più distinte, svincolati.'
  ] },
  { v: '0.5', d: '8 dicembre 2026', t: 'Società e mercato attivo', l: [
    'Strutture della società (stadio, centro allenamento, infermeria, vivaio, laboratorio, marketing) e fondazione di un club.',
    'Rose fino a 24 giocatori e mercato attivo fra i club del computer, con prestiti e Centro trasferimenti.',
    'Contributo della società e premi per piazzamenti e coppe.'
  ] },
  { v: '0.4', d: '8 dicembre 2026', t: 'Sul telefono', l: [
    'Web app installabile e utilizzabile offline, ottimizzata per il telefono.',
    'Attributi calcistici ricavati dalle statistiche base di Pokémon Essentials.'
  ] },
  { v: '0.3', d: '8 dicembre 2026', t: 'Campo animato', l: [
    'Campo animato nella partita in diretta con gli sprite Followers di Essentials.'
  ] },
  { v: '0.2', d: '8 dicembre 2026', t: 'Forme uniche', l: [
    'Le forme più forti esistono in un solo esemplare, i leggendari sono unici, coppa nazionale aperta a tutti i club.'
  ] },
  { v: '0.1', d: '8 dicembre 2026', t: 'Prima versione', l: [
    'Carriera manageriale, motore della partita, competizioni nazionali e internazionali, Coppa dei Tipi e modalità Draft.'
  ] }
];
export const VERSION = PATCH_NOTES[0].v;

export function notesHTML(n = PATCH_NOTES.length) {
  return PATCH_NOTES.slice(0, n).map(p => `<div class="pn-v"><h4>Versione ${esc(p.v)} · ${esc(p.t)} <small class="mut">${esc(p.d)}</small></h4><ul>${p.l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('');
}
export function showNotes() {
  modal(`<h3>Note di aggiornamento</h3><div class="pnotes">${notesHTML()}</div><div class="row"><button class="btn" data-act="close">Chiudi</button></div>`);
}
