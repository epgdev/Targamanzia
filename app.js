import { dateControl, syncDateControl } from './calendar.js?v=4'
import { readSharedPick, showPlatePicker } from './share-card.js?v=9'
import { historicalReference, observations } from './observations.js?v=4'
import { estimate, estimateFromHistory, parseDate, prepareObservations, subtractDays } from './estimate.js?v=4'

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

const scenarios = document.querySelector('#delay-scenarios')
const delayResults = document.querySelector('#delay-results')

function estimateFor(samples, time, today) {
  const measured = estimate(samples, time, today)
  const historical = measured.lower ? null : estimateFromHistory(historicalReference, time)
  return { result: historical ?? measured, historical }
}

function renderDelays(samples, time, today) {
  delayResults.replaceChildren()
  for (const weeks of [1, 2]) {
    const delayed = subtractDays(time, -weeks * 7)
    const { result } = estimateFor(samples, delayed, today)
    const row = document.createElement('div')
    row.className = 'detail'
    const label = document.createElement('dt')
    label.textContent = `+${weeks} ${weeks === 1 ? 'settimana' : 'settimane'} · ${formatDate.format(delayed)}`
    const value = document.createElement('dd')
    value.textContent = result.lower ? `${result.lower} – ${result.upper}` : 'Stima non disponibile'
    row.append(label, value)
    delayResults.append(row)
  }
  scenarios.hidden = false
}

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

function updateDeliveryMinimum(today) {
  const offset = lead.validity.valid ? lead.valueAsNumber : 0
  delivery.min = new Date(subtractDays(today, -offset)).toISOString().slice(0, 10)
  syncDateControl()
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
  if (field === delivery) field = dateControl
  error.textContent = message
  error.hidden = false
  field.setAttribute('aria-invalid', 'true')
  field.setAttribute('aria-errormessage', error.id)
  field.focus()
}

function clearError() {
  error.hidden = true
  for (const field of [dateControl, lead]) {
    field.removeAttribute('aria-invalid')
    field.removeAttribute('aria-errormessage')
  }
}

form.noValidate = true
updateDeliveryMinimum(todayInItaly())
renderSources(prepareObservations(observations, todayInItaly()))

function resetEstimate() {
  scenarios.hidden = true
  showPlatePicker(null)
  status.textContent = 'In attesa'
  range.textContent = 'Da calcolare'
  registration.textContent = '—'
  confidence.textContent = '—'
  explanation.textContent = 'Scegli una data di consegna per calcolare la stima.'
}

function restoreSharedPick() {
  const shared = readSharedPick()
  if (!shared) {
    if (status.textContent === 'Puntata condivisa') resetEstimate()
    return
  }
  resetEstimate()
  status.textContent = 'Puntata condivisa'
  range.textContent = `${shared.lower} – ${shared.upper}`
  explanation.textContent = 'Intervallo indicativo del link. Scegli una data per calcolare una nuova stima.'
  showPlatePicker(shared, shared.selection)
  document.querySelector('#pick').scrollIntoView()
}

restoreSharedPick()
window.addEventListener('hashchange', () => {
  if (!location.hash || location.hash.startsWith('#puntata=')) restoreSharedPick()
})

form.addEventListener('input', () => {
  clearError()
  updateDeliveryMinimum(todayInItaly())
  if (range.textContent !== 'Da calcolare') {
    resetEstimate()
    explanation.textContent = 'Calcola di nuovo dopo aver modificato i dati.'
  }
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
  const today = todayInItaly()
  updateDeliveryMinimum(today)
  if (time < today) {
    showError(delivery, `Con questo anticipo, scegli una consegna dal ${formatDate.format(parseDate(delivery.min))} in poi oppure riduci i giorni di anticipo.`)
    return
  }
  const samples = prepareObservations(observations, today)
  const { result, historical } = estimateFor(samples, time, today)
  if (historical) {
    status.textContent = 'Proiezione storica'
  } else {
    status.textContent = result.experimental ? 'Stima sperimentale' : result.lower ? 'Stima indicativa' : 'Dati insufficienti'
  }
  range.textContent = result.lower ? `${result.lower} – ${result.upper}` : 'Non disponibile'
  registration.textContent = formatDate.format(time)
  confidence.textContent = result.confidence ?? 'Non valutabile'
  explanation.textContent = result.explanation
  showPlatePicker(result.lower ? result : null)
  renderDelays(samples, time, today)
})
