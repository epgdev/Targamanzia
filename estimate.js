const letters = 'ABCDEFGHJKLMNPRSTVWXYZ'
const firstLetters = letters.slice(0, -1) // Serie Z riservata al formato posteriore quadrato.
const radix = letters.length
const day = 86_400_000
const maxAge = 60
const maxHorizon = 90

export function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return null
  const time = Date.parse(value)
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) return null
  return time
}

export function subtractDays(time, days) {
  return time - days * day
}

export function plateIndex(plate) {
  const match = /^([A-Z])([A-Z])(\d{3})([A-Z])([A-Z])$/.exec(plate)
  if (!match) return null
  const [, first, second, digits, third, fourth] = match
  const positions = [firstLetters.indexOf(first), ...[second, third, fourth].map(letter => letters.indexOf(letter))]
  if (positions.includes(-1)) return null
  const [a, b, c, d] = positions
  return ((((a * radix + b) * radix + c) * radix + d) * 1000) + Number(digits)
}

export function formatPlate(index) {
  const limit = firstLetters.length * radix ** 3 * 1000
  if (index < 0 || index >= limit) return null
  const digits = String(index % 1000).padStart(3, '0')
  const group = Math.floor(index / 1000)
  const first = firstLetters[Math.floor(group / radix ** 3)]
  const second = letters[Math.floor(group / radix ** 2) % radix]
  const third = letters[Math.floor(group / radix) % radix]
  const fourth = letters[group % radix]
  return `${first}${second} ${digits} ${third}${fourth}`
}

export function prepareObservations(observations, today) {
  const samples = []
  for (const observation of observations) {
    const { date, plate, block, sourceName, sourceUrl } = observation
    const time = parseDate(date)
    const isBlock = block !== undefined
    if (isBlock && (plate !== undefined || !/^[A-Z]{4}$/.test(block))) return null
    const index = plateIndex(isBlock ? `${block.slice(0, 2)}000${block.slice(2)}` : plate)
    if (time === null || time > today || index === null || !sourceName?.trim()) return null
    try {
      if (new URL(sourceUrl).protocol !== 'https:') return null
    } catch {
      return null
    }
    samples.push({ time, index, lastIndex: index + (isBlock ? 999 : 0), isBlock, sourceName, sourceUrl })
  }
  samples.sort((a, b) => a.time - b.time)
  const consistent = samples.every((sample, i) => i === 0 ||
    (sample.time > samples[i - 1].time && sample.index > samples[i - 1].lastIndex))
  const comparable = samples.every(sample => sample.isBlock === samples[0].isBlock)
  return consistent && comparable ? samples : null
}

export function estimate(samples, registration, today) {
  const unavailable = explanation => ({ explanation })
  if (!samples) return unavailable('Le rilevazioni configurate contengono valori non validi o non confrontabili.')
  if (samples.length < 3) return unavailable('Servono almeno tre rilevazioni datate e confrontabili per calcolare un intervallo.')
  const latest = samples.at(-1)
  if (today - latest.time > maxAge * day) return unavailable('L’ultima rilevazione risale a oltre 60 giorni fa.')
  const recent = samples.filter(sample => latest.time - sample.time <= maxHorizon * day)
  if (recent.length < 3) return unavailable('Servono almeno tre rilevazioni nei 90 giorni che terminano con l’ultima rilevazione.')
  const daysAhead = (registration - latest.time) / day
  if (daysAhead < 0 || daysAhead > maxHorizon) {
    return unavailable('L’intervallo si può calcolare dall’ultima rilevazione fino a 90 giorni dopo.')
  }

  const rates = recent.slice(1).map((current, i) => {
    const previous = recent[i]
    const elapsed = (current.time - previous.time) / day
    return {
      min: (current.index - previous.lastIndex) / elapsed,
      max: (current.lastIndex - previous.index) / elapsed,
    }
  })
  // Arrotondare verso l’esterno per includere entrambi gli estremi.
  // Almeno una posizione per lato, anche quando i ritmi osservati coincidono.
  const lower = formatPlate(Math.floor(latest.index + Math.min(...rates.map(rate => rate.min)) * daysAhead) - 1)
  const upper = formatPlate(Math.ceil(latest.lastIndex + Math.max(...rates.map(rate => rate.max)) * daysAhead) + 1)
  if (!lower || !upper) return unavailable('La proiezione supera la serie ordinaria gestita dal modello.')

  return {
    lower,
    upper,
    confidence: !latest.isBlock && daysAhead <= 30 && today - latest.time <= 30 * day ? 'Moderata' : 'Bassa',
    experimental: latest.isBlock,
    explanation: latest.isBlock
      ? `Proiezione sperimentale da ${recent.length} blocchi rilevati per data di prima immatricolazione. L’intervallo include l’incertezza sulle cifre, sui lotti e sulla data di assegnazione della targa.`
      : `Intervallo ricavato da ${recent.length} rilevazioni, proiettando i ritmi minimo e massimo osservati. L’affidabilità considera la freschezza dei dati e la distanza temporale, senza esprimere una probabilità.`,
  }
}

export function estimateFromHistory(reference, registration) {
  const end = parseDate(reference.through)
  const start = parseDate(reference.from)
  const first = plateIndex(`${reference.prefix}000AA`)
  const months = elapsed => elapsed / (day * (365.25 / 12))
  if (registration < start || registration > end + 365 * day || first === null) return null

  const last = first + radix ** 2 * 1000 - 1
  const lowerIndex = first + Math.floor(reference.minPerMonth * Math.max(0, months(registration - end)))
  const upperIndex = last + Math.ceil(reference.maxPerMonth * months(registration - start))
  const lower = formatPlate(lowerIndex)
  const upper = formatPlate(upperIndex)
  if (!lower || !upper) return null

  const number = new Intl.NumberFormat('it-IT')
  return {
    lower,
    upper,
    confidence: 'Bassa',
    explanation: `Proiezione da ${reference.prefix} nell’aprile 2026, a ${number.format(reference.minPerMonth)}–${number.format(reference.maxPerMonth)} posizioni al mese. Le cifre indicano gli estremi della sequenza e ripartono da 000 a ogni cambio delle lettere finali. I lotti locali possono spostare la targa effettiva.`,
  }
}
