# Targamanzia

Sito statico per stimare un intervallo di targhe italiane a partire dalla consegna prevista di un’auto. Per eseguirlo in locale, dalla radice del progetto:

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Aprire `http://127.0.0.1:3000`. I moduli JavaScript richiedono un server HTTP. Il sito non usa servizi esterni durante il calcolo e non conserva i dati inseriti.

## Rilevazioni

`observations.js` parte vuoto. Inserire solo rilevazioni pubbliche verificabili, con data, combinazione nel formato compatto, nome della fonte e URL HTTPS. Ogni rilevazione deve rappresentare lo stesso indicatore di avanzamento nazionale per le targhe ordinarie rettangolari. Targhe avvistate casualmente, dati di aree diverse e serie speciali non sono confrontabili. Verificare anche la continuità delle serie proiettate e l’assenza di blocchi riservati nel tratto interessato prima di abilitare i dati.

Il modello considera almeno tre osservazioni nei 90 giorni fino all’ultima rilevazione. Quest’ultima deve risalire al massimo a 60 giorni prima. Dalla targa più recente proietta i ritmi minimo e massimo tra osservazioni consecutive, fino a 90 giorni in avanti dalla rilevazione. Allarga gli estremi di almeno una posizione. Le soglie sono scelte prudenziali di prodotto. L’indicatore è qualitativo e l’intervallo non ha una copertura statistica misurata.

Il modello riguarda il formato ordinario a due lettere, tre cifre e due lettere. Esclude I, O, Q e U e la serie con prima lettera Z, associata alle targhe posteriori quadrate. Riferimenti da riscontrare prima di attivare le proiezioni con dati reali:

- [D.P.R. 495/1992, regolamento di esecuzione del Codice della strada](https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1992-12-16;495)
- [Targhe d’immatricolazione dell’Italia, descrizione del formato e della progressione](https://it.wikipedia.org/wiki/Targhe_d%27immatricolazione_dell%27Italia)
