# VoluMath: preparazione commerciale

Stato: prototipo locale, non pronto per clienti paganti. Prezzi scelti: euro; abbonamento mensile e annuale e licenza a vita. IVA e condizioni dettagliate da definire.

## Prezzi scelti

| Formula | Prezzo | Periodo e condizioni |
|---|---:|---|
| Mensile | 99 EUR | Abbonamento mensile. |
| Annuale | 999 EUR | Abbonamento annuale; risparmio di 189 EUR rispetto a 12 mensilita da 99 EUR, pari al 15,91%. |
| Lifetime | 3.999 EUR | Pagamento unico; previste assistenza e garanzia decennale. |

I prezzi non specificano ancora se l'IVA sia inclusa. Prima di pubblicare l'offerta occorre definire con precisione cosa coprono assistenza e garanzia decennale (durata, decorrenza, canali, tempi di risposta, aggiornamenti, compatibilita, esclusioni e rapporto con la licenza a vita), verificando le condizioni con un professionista. Nessuna promessa sui futuri feed o sui risultati di trading e implicita nel prezzo.

## Risultati disponibili

- Pacchetto ZIP di valutazione con quattro strumenti e indicatori compilati. Richiede installazione manuale delle dipendenze.
- Script per ricreare il pacchetto senza esportare dati locali, credenziali, log o cartelle di backup.

## Blocchi prima di vendere

1. Account e licenze: le schermate attuali sono dimostrative. Login, registrazione e codici attivano localmente senza verifica; non devono essere presentati come servizio reale. Occorre autenticazione server, verifica dell'accesso e gestione delle revoche.
2. Pagamenti: definire il provider (ad esempio Stripe), configurare separatamente prodotto ricorrente e prodotto una tantum, checkout ospitato e portale di gestione. Le modifiche a una sottoscrizione devono essere confermate dal server, non dalla pagina di ritorno del browser.
3. Licenza: definire numero di dispositivi, uso offline, durata della tolleranza in assenza di rete, condizioni di sospensione, rimborsi e contenuto della licenza a vita. Le chiavi e i segreti di pagamento devono rimanere lato server; mai distribuire segreti nel pacchetto Windows.
4. Hosting: acquistare o configurare un dominio, pubblicare il servizio di account e configurare HTTPS, backup e monitoraggio.
5. Consegna: creare installer firmato e testarlo su PC Windows pulito, includendo o installando runtime compatibili. Verificare installazione, aggiornamenti, disinstallazione, MT5 e varianti dei nomi broker.
6. Pagina vendita: aggiornare la landing esistente, che oggi pubblicizza licenza a vita tramite MQL5 Market e prezzo/canale non confermati. Rivedere affermazioni su dati istituzionali, segnali e costi del feed.
7. Dati e prodotto: dichiarare cosa e stimato sui CFD, la disponibilita del book e i limiti delle analisi; verificare diritti di distribuzione e termini del broker/fornitore.
8. Prima della vendita: predisporre condizioni, privacy, fiscalita e assistenza con professionisti competenti per il paese di vendita.

## Decisioni da prendere

- Provider di pagamento e paese di registrazione dell'attivita.
- Trattamento IVA, rinnovi, eventuale prova e condizioni di cancellazione.
- Limite dispositivi, politica offline e condizioni della licenza a vita.
- Dominio, indirizzo di assistenza e tempi di risposta.
- Ambito del primo rilascio, broker supportati e distribuzione degli indicatori.

## Prossima implementazione

Preparare ambiente di test del provider pagamenti e un backend di account e autorizzazioni con prezzi configurabili. Collegare checkout e portale soltanto dopo aver definito gli identificativi prodotto di test; provare acquisto, rinnovo, annullamento, rimborso, eventi duplicati e accesso scaduto. Non raccogliere password o dati di pagamento nelle schermate dimostrative.
