# VoluMath Futures: base multifeed

Questa cartella è una fondazione tecnica separata dalla versione MT5. Non è ancora una copia operativa della piattaforma: non include una connessione CQG, TT, Rithmic o Teton, autenticazione clienti, trading o dati di mercato. Non avvia né modifica il bridge MT5.

## Struttura

- `src/providers/adapter.js`: interfaccia dei connettori.
- `src/providers/cqg.js`, `tt.js`, `rithmic.js` e `teton.js`: segnaposto non connessi. `connect()` e `subscribe()` restituiscono un errore esplicito.
- `src/index.js`: selezione esplicita dei provider e stato delle integrazioni.
- `test/`: verifiche dei comportamenti di sicurezza dello stato non implementato.

Eseguire `npm test` nella cartella. È richiesto Node.js 18 o successivo; non sono necessarie dipendenze aggiuntive.

## Contratto proposto per i dati

Prima di collegare il motore VoluMath, ogni evento dovrà indicare provider e identificativo effettivo del contratto (borsa, simbolo e scadenza quando disponibili), tipo evento, istante del feed con relativa precisione, istante di ricezione e stato di aggiornamento. Prezzo, quantità e profondità devono mantenere unità e granularità fornite dalla fonte. Le operazioni, le quotazioni e gli aggiornamenti del book sono eventi distinti; non dedurre contratti scambiati o aggressione da una semplice variazione bid/ask. Sequenze, cancellazioni, correzioni e recupero dopo disconnessione vanno gestiti secondo le specifiche del singolo feed.

La disponibilità di storico, profondità, aggressione e volumi dipende da fornitore, broker, abbonamenti e permessi della borsa. Le specifiche definitive e la mappatura degli eventi richiedono la documentazione ufficiale e dati autorizzati del provider.

## Prossimi passaggi

1. Ottenere da CQG, TT, Rithmic e dal fornitore di Teton le condizioni per sviluppatori, SDK/API e diritti necessari per distribuzione e dati.
2. Scegliere il primo feed e predisporre ambiente di prova e conto abilitato, senza salvare credenziali nel repository.
3. Implementare il connettore autorizzato, gli stati e le riconnessioni in base alle sue specifiche, poi collaudare con dati di test autorizzati.
4. Definire e verificare l'adattamento al motore VoluMath, sessioni e scadenze, prima di presentare la versione come operativa.
5. Implementare separatamente account e licenze; i pulsanti della landing sono percorsi informativi, non login.

Teton ? principalmente un servizio di instradamento ordini associato a Sierra Chart: non si presume che fornisca direttamente dati di mercato tramite un API esterna. TT e gli altri servizi vanno verificati per disponibilit?, diritti, dati e modalit? di integrazione prima di promettere compatibilit?. I segnaposto non stabiliscono una connessione.
