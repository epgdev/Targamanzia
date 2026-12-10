// Inserire almeno tre rilevazioni datate e comparabili del fronte della serie
// nazionale per autoveicoli con targa posteriore rettangolare.
// Campi: date (AAAA-MM-GG), plate (AA000AA), sourceName, sourceUrl (HTTPS).
// Per campioni InfoTarga usare block (quattro lettere, senza cifre) al posto di
// plate. date è la prima immatricolazione. Usare tre blocchi distinti e in
// avanzamento, rilevati in giorni diversi con lo stesso criterio.
// Ogni fonte deve documentare il criterio di rilevazione e la data.
// Inserire soltanto riferimenti pubblici verificabili, senza dati personali.
export const observations = []

// Proiezione separata dalle osservazioni puntuali. La fonte indica il mese,
// quindi il calcolo considera l’intero intervallo di date e posizioni.
export const historicalReference = {
  prefix: 'HC',
  from: '2026-04-01',
  through: '2026-04-30',
  minPerMonth: 140_000,
  maxPerMonth: 165_000,
  sources: [
    { name: 'VehiclesDB · prefisso HC, aprile 2026', url: 'https://vehiclesdb.com/anno-immatricolazione-targa' },
    { name: 'Motor1 · passaggio da GA a HA, maggio 2025', url: 'https://it.motor1.com/news/728211/nuove-targhe-auto-ha-pensione-gz/' },
    { name: 'UNRAE · immatricolazioni, gennaio–novembre 2026', url: 'https://unrae.it/dati-statistici/immatricolazioni/7899/immatricolazioni-di-autovetture-per-marca-novembre-2026' },
  ],
}
