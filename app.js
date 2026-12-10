import { historicalReference, observations } from './observations.js'
import { estimate, estimateFromHistory, parseDate, prepareObservations, subtractDays } from './estimate.js'

const form = document.querySelector('#estimate-form')
const delivery = document.querySelector('#delivery')
const lead = document.querySelector('#lead')
const error = document.querySelector('#form-error')
const status = document.querySelector('#status')
const range = document.querySelector('#range')
const registration = document.querySelector('#registration')
const confidence = document.querySelector('#confidence')
const explanation = document.querySelector('#explanation')
const formatDate = new Intl.DateTimeFormat('it-IT', { dateStyle: 'long', timeZone: 'UTC' })

function todayInItaly() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Rome',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const fields = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return parseDate(`${fields.year}-${fields.month}-${fields.day}`)
}

function renderSources(samples) {
  const latest = samples?.at(-1)
  if (latest) {
    const dateLabel = latest.isBlock ? 'Prima immatricolazione più recente nel campione' : 'Ultima rilevazione verificata'
    document.querySelector('#data-update').textContent = `${dateLabel}: ${formatDate.format(latest.time)}.`
    document.querySelector('#no-sources').hidden = true
  }
  const list = document.querySelector('#sources')
  const sources = [...historicalReference.sources, ...(samples ?? []).map(sample => ({
    name: `${sample.sourceName} · ${formatDate.format(sample.time)}`,
    url: sample.sourceUrl,
  }))]
  for (const source of sources) {
    const row = document.createElement('li')
    const link = document.createElement('a')
    link.href = source.url
    link.textContent = source.name
    row.append(link)
    list.append(row)
  }
  list.hidden = false
}

function showError(field, message) {
  error.textContent = message
  error.hidden = false
  field.setAttribute('aria-invalid', 'true')
  field.setAttribute('aria-errormessage', error.id)
  field.focus()
}

function clearError() {
  error.hidden = true
  for (const field of [delivery, lead]) {
    field.removeAttribute('aria-invalid')
    field.removeAttribute('aria-errormessage')
  }
}

form.noValidate = true
renderSources(prepareObservations(observations, todayInItaly()))

form.addEventListener('input', () => {
  clearError()
  if (registration.textContent === '—') return
  status.textContent = 'In attesa'
  range.textContent = 'Da calcolare'
  document.querySelector('#range-label').textContent = 'Intervallo indicativo'
  registration.textContent = '—'
  confidence.textContent = '—'
  explanation.textContent = 'Calcola di nuovo dopo aver modificato i dati.'
})

form.addEventListener('submit', event => {
  event.preventDefault()
  clearError()
  const date = parseDate(delivery.value)
  if (date === null) {
    showError(delivery, 'Inserisci una data di consegna valida.')
    return
  }
  if (!lead.validity.valid) {
    showError(lead, 'Inserisci un numero intero di giorni tra 0 e 365.')
    return
  }
  const time = subtractDays(date, lead.valueAsNumber)
  if (time < parseDate('0001-01-01')) {
    showError(lead, 'Riduci i giorni di anticipo per ottenere una data valida.')
    return
  }
  const today = todayInItaly()
  const measured = estimate(prepareObservations(observations, today), time, today)
  const historical = measured.lower ? null : estimateFromHistory(historicalReference, time)
  const result = historical ?? measured
  if (historical) {
    status.textContent = 'Proiezione storica'
  } else {
    status.textContent = result.experimental ? 'Stima sperimentale' : result.lower ? 'Stima indicativa' : 'Dati insufficienti'
  }
  range.textContent = result.lower ? `${result.lower} – ${result.upper}` : 'Non disponibile'
  document.querySelector('#range-label').textContent = historical ? 'Prefissi indicativi' : 'Intervallo indicativo'
  registration.textContent = formatDate.format(time)
  confidence.textContent = result.confidence ?? 'Non valutabile'
  explanation.textContent = result.explanation
})
