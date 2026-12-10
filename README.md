# Targamanzia

Sito statico per stimare un intervallo di targhe italiane a partire dalla consegna prevista di un’auto. Per eseguirlo in locale, dalla radice del progetto:

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Aprire `http://127.0.0.1:3000`. I moduli JavaScript richiedono un server HTTP. Il sito non usa servizi esterni durante il calcolo e non conserva i dati inseriti.

## Proiezione storica

Quando le rilevazioni puntuali non sono sufficienti, il sito mostra un intervallo di targhe ad affidabilità bassa, con le tre cifre agli estremi. Parte dall’intero prefisso HC riportato da VehiclesDB nell’aprile 2026. Usa 140.000–165.000 posizioni al mese, arrotondando il confronto tra il volume di auto nuove UNRAE e il ritmo storico tra GA e HA riportato da Motor1. L’incertezza iniziale include tutto aprile e tutte le combinazioni di HC. La proiezione termina il 30 aprile 2027. Le fonti sono elencate nella pagina.

## Rilevazioni

Per un campione sperimentale da InfoTarga, consultare manualmente auto nuove, immatricolate per la prima volta in Italia, di cui sia nota l’assenza di ritargatura. Usare date distinte e blocchi successivi rilevati con lo stesso criterio. Registrare solo `date` (data di prima immatricolazione in formato ISO), `block` (le quattro lettere in ordine, senza le cifre), `sourceName` e `sourceUrl` (la scheda InfoTarga). La scheda è un riferimento allo strumento usato e la rilevazione è manuale. Evitare targhe complete, documenti, account e dati dei proprietari.

Il modello considera tutte le 1.000 combinazioni del blocco per stimare il ritmo e per proiettare gli estremi. I risultati da questi campioni sono marcati come sperimentali, con affidabilità bassa. La data di prima immatricolazione è un riferimento approssimativo per la data di assegnazione e i lotti locali possono sovrapporsi. Usare una sola tipologia di rilevazione per dataset.


`observations.js` parte vuoto. Inserire solo rilevazioni pubbliche verificabili, con data, combinazione nel formato compatto, nome della fonte e URL HTTPS. Ogni rilevazione deve rappresentare lo stesso indicatore di avanzamento nazionale per le targhe ordinarie rettangolari. Targhe avvistate casualmente, dati di aree diverse e serie speciali non sono confrontabili. Verificare anche la continuità delle serie proiettate e l’assenza di blocchi riservati nel tratto interessato prima di abilitare i dati.

Il modello considera almeno tre osservazioni nei 90 giorni fino all’ultima rilevazione. Quest’ultima deve risalire al massimo a 60 giorni prima. Dalla targa più recente proietta i ritmi minimo e massimo tra osservazioni consecutive, fino a 90 giorni in avanti dalla rilevazione. Allarga gli estremi di almeno una posizione. Le soglie sono scelte prudenziali di prodotto. L’indicatore è qualitativo e l’intervallo non ha una copertura statistica misurata.

Il modello riguarda il formato ordinario a due lettere, tre cifre e due lettere. Esclude I, O, Q e U e la serie con prima lettera Z, associata alle targhe posteriori quadrate. Riferimenti da riscontrare prima di attivare le proiezioni con dati reali:

- [D.P.R. 495/1992, regolamento di esecuzione del Codice della strada](https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1992-12-16;495)
- [Targhe d’immatricolazione dell’Italia, descrizione del formato e della progressione](https://it.wikipedia.org/wiki/Targhe_d%27immatricolazione_dell%27Italia)
