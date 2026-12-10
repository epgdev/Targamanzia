import { parseDate, subtractDays } from './estimate.js?v=4'

export const dateControl = document.querySelector('#date-trigger')
const valueLabel = document.querySelector('#date-display')
const input = document.querySelector('#delivery')
const dialog = document.querySelector('#date-dialog')
const monthLabel = document.querySelector('#calendar-month')
const previous = document.querySelector('#calendar-prev')
const next = document.querySelector('#calendar-next')
const days = document.querySelector('#calendar-days')
const error = document.querySelector('#calendar-error')
const monthFormat = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const dateFormat = new Intl.DateTimeFormat('it-IT', { dateStyle: 'long', timeZone: 'UTC' })

let visibleMonth
let openingValue

function startOfMonth(time, offset = 0) {
  const date = new Date(time)
  date.setUTCDate(1)
  return date.setUTCMonth(date.getUTCMonth() + offset)
}

function renderMonth(focusDay = null) {
  const minimum = parseDate(input.min)
  const end = startOfMonth(visibleMonth, 1)
  const leading = (new Date(visibleMonth).getUTCDay() + 6) % 7
  monthLabel.textContent = monthFormat.format(visibleMonth)
  previous.disabled = visibleMonth <= startOfMonth(minimum)
  next.disabled = end > parseDate('9999-12-31')
  days.replaceChildren()
  for (let i = 0; i < leading; i++) days.append(document.createElement('span'))
  const selected = parseDate(input.value)
  const focusTime = focusDay ?? (selected >= Math.max(visibleMonth, minimum) && selected < end
    ? selected : Math.max(visibleMonth, minimum))

  for (let time = visibleMonth; time < end; time = subtractDays(time, -1)) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = new Date(time).getUTCDate()
    button.dataset.time = time
    button.disabled = time < minimum
    button.tabIndex = time === focusTime ? 0 : -1
    button.setAttribute('aria-label', dateFormat.format(time))
    button.setAttribute('aria-pressed', String(time === selected))
    days.append(button)
  }
  if (focusDay !== null) days.querySelector('[tabindex="0"]')?.focus()
}

export function syncDateControl() {
  const time = parseDate(input.value)
  valueLabel.textContent = time === null ? 'Scegli una data' : dateFormat.format(time)
}

function selectDate(time) {
  input.value = new Date(time).toISOString().slice(0, 10)
  dialog.close()
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

dateControl.addEventListener('click', () => {
  openingValue = input.value
  visibleMonth = startOfMonth(Math.max(parseDate(input.value) ?? 0, parseDate(input.min)))
  error.hidden = true
  renderMonth()
  dialog.showModal()
  days.querySelector('[tabindex="0"]')?.focus()
})

function cancelSelection() {
  input.value = openingValue
  dialog.close()
}

document.querySelector('#calendar-close').addEventListener('click', cancelSelection)
dialog.addEventListener('cancel', event => {
  event.preventDefault()
  cancelSelection()
})
dialog.addEventListener('close', () => dateControl.focus())
input.addEventListener('input', event => {
  if (!dialog.open) return
  event.stopPropagation()
  error.hidden = true
})

for (const [button, offset] of [[previous, -1], [next, 1]]) {
  button.addEventListener('click', () => {
    visibleMonth = startOfMonth(visibleMonth, offset)
    renderMonth()
    if (button.disabled) days.querySelector('[tabindex="0"]')?.focus()
  })
}

days.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (button && !button.disabled) selectDate(Number(button.dataset.time))
})

days.addEventListener('keydown', event => {
  const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
  if (!(event.key in offsets) || !event.target.matches('button')) return
  event.preventDefault()
  const time = subtractDays(Number(event.target.dataset.time), -offsets[event.key])
  if (time < parseDate(input.min) || time > parseDate('9999-12-31')) return
  visibleMonth = startOfMonth(time)
  renderMonth(time)
})

document.querySelector('#calendar-confirm').addEventListener('click', () => {
  const time = parseDate(input.value)
  if (time !== null && time >= parseDate(input.min)) {
    selectDate(time)
    return
  }
  error.textContent = `Scegli una data dal ${dateFormat.format(parseDate(input.min))} in poi.`
  error.hidden = false
  input.focus()
})
input.addEventListener('keydown', event => {
  if (event.key !== 'Enter') return
  event.preventDefault()
  document.querySelector('#calendar-confirm').click()
})
