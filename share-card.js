import { formatPlate, plateIndex } from './estimate.js?v=4'

const cardTitle = 'Me l’ha detto la sfera.'
const picker = document.querySelector('#pick')
const slider = document.querySelector('#plate-picker')
const output = document.querySelector('#selected-plate')
const canvas = document.querySelector('#share-card')
const random = document.querySelector('#random-pick')
const comparison = document.querySelector('#comparison-form')
const predicted = document.querySelector('#predicted-plate')
const actual = document.querySelector('#actual-plate')
const predictionHelp = document.querySelector('#prediction-help')
const comparisonError = document.querySelector('#comparison-error')
const verdict = document.querySelector('#verdict')
const verdictCard = document.querySelector('#verdict-card')
const verdictImage = document.querySelector('#verdict-image')

function drawSparkle(ctx, x, y, radius) {
  ctx.beginPath()
  ctx.moveTo(x, y - radius)
  ctx.quadraticCurveTo(x + radius * .15, y - radius * .15, x + radius, y)
  ctx.quadraticCurveTo(x + radius * .15, y + radius * .15, x, y + radius)
  ctx.quadraticCurveTo(x - radius * .15, y + radius * .15, x - radius, y)
  ctx.quadraticCurveTo(x - radius * .15, y - radius * .15, x, y - radius)
  ctx.fill()
}

function drawCard(canvas, plate, title, caption) {
  const ctx = canvas.getContext('2d')
  const background = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
  background.addColorStop(0, '#170c31')
  background.addColorStop(.55, '#28154d')
  background.addColorStop(1, '#3c1b65')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const glow = ctx.createRadialGradient(540, 407, 40, 540, 407, 370)
  glow.addColorStop(0, '#9d63ef9c')
  glow.addColorStop(1, '#9d63ef00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.beginPath()
  ctx.roundRect(28, 28, 1024, 664, 34)
  ctx.lineWidth = 2
  ctx.strokeStyle = '#e6cfff55'
  ctx.stroke()

  const crystal = ctx.createRadialGradient(469, 311, 7, 540, 411, 180)
  crystal.addColorStop(0, '#f3dbff')
  crystal.addColorStop(.43, '#b477ed')
  crystal.addColorStop(.82, '#6d36b9')
  crystal.addColorStop(1, '#381869')
  ctx.fillStyle = crystal
  ctx.beginPath()
  ctx.arc(540, 410, 174, 0, 2 * Math.PI)
  ctx.fill()
  ctx.strokeStyle = '#e5c4ffad'
  ctx.stroke()

  ctx.strokeStyle = '#efd7ff60'
  ctx.beginPath()
  ctx.ellipse(540, 410, 232, 107, -.37, 0, 2 * Math.PI)
  ctx.stroke()
  ctx.strokeStyle = '#fff1ff96'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(540, 410, 151, -2.72, -1.7)
  ctx.stroke()

  ctx.fillStyle = '#eccbff'
  for (const [x, y, radius] of [[152, 306, 24], [911, 302, 14], [962, 462, 22], [210, 561, 12], [807, 550, 13]]) {
    drawSparkle(ctx, x, y, radius)
  }
  ctx.fillStyle = '#ffdbad'
  for (const [x, y, radius] of [[195, 278, 8], [874, 275, 16], [137, 529, 9], [920, 558, 7]]) {
    drawSparkle(ctx, x, y, radius)
  }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#facfa5'
  ctx.font = '800 31px system-ui, sans-serif'
  ctx.fillText('✦  Targamanzia', 540, 91)
  ctx.fillStyle = '#fff5ff'
  ctx.font = '800 78px system-ui, sans-serif'
  ctx.fillText(title, 540, 177, 940)

  ctx.save()
  ctx.translate(540, 418)
  ctx.rotate(-.07)
  ctx.beginPath()
  ctx.roundRect(-390, -77, 780, 154, 19)
  ctx.fillStyle = '#fffaff'
  ctx.shadowColor = '#110422ad'
  ctx.shadowBlur = 35
  ctx.shadowOffsetY = 17
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.clip()
  ctx.fillStyle = '#3446a9'
  ctx.fillRect(-390, -77, 75, 154)
  ctx.fillRect(315, -77, 75, 154)
  ctx.fillStyle = '#ffdc9b'
  drawSparkle(ctx, -352, -26, 13)
  ctx.fillStyle = '#ffffff'
  ctx.font = '700 31px system-ui, sans-serif'
  ctx.fillText('I', -352, 27)
  ctx.fillStyle = '#20143a'
  ctx.font = '800 94px ui-monospace, monospace'
  ctx.fillText(plate, 0, 3, 590)
  ctx.restore()

  ctx.beginPath()
  ctx.roundRect(284, 602, 512, 51, 26)
  ctx.fillStyle = '#1b0c35'
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = '#e6cfff65'
  ctx.stroke()
  ctx.fillStyle = '#f7eaff'
  ctx.font = '600 27px system-ui, sans-serif'
  ctx.fillText(caption, 540, 629)
}

function renderSelection() {
  const plate = formatPlate(slider.valueAsNumber)
  output.value = plate
  slider.setAttribute('aria-valuetext', plate)
  drawCard(canvas, plate, cardTitle, 'La mia puntata · Stima indicativa')
  document.querySelector('#card-status').textContent = ''
  if (!predicted.value.trim()) clearVerdict()
}

export function showPlatePicker(result) {
  picker.hidden = !result
  predictionHelp.hidden = !result
  if (!result) {
    if (!predicted.value.trim()) clearVerdict()
    return
  }
  const lower = plateIndex(result.lower.replaceAll(' ', ''))
  const upper = plateIndex(result.upper.replaceAll(' ', ''))
  slider.min = lower
  slider.max = upper
  slider.valueAsNumber = lower + Math.floor((upper - lower) / 2)
  slider.disabled = lower === upper
  random.disabled = slider.disabled
  renderSelection()
}

function getCardFile(canvas, filename) {
  const png = canvas.toDataURL('image/png').split(',')[1]
  const bytes = Uint8Array.from(atob(png), character => character.charCodeAt(0))
  return new File([bytes], filename, { type: 'image/png' })
}

function downloadCard(file) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

function wireExport(canvas, filename, share, download, status, title) {
  const probe = new File([], filename, { type: 'image/png' })
  share.hidden = !navigator.canShare?.({ files: [probe] })
  download.addEventListener('click', () => downloadCard(getCardFile(canvas, filename)))
  share.addEventListener('click', async () => {
    try {
      await navigator.share({ files: [getCardFile(canvas, filename)], title: title() })
    } catch (error) {
      if (error.name !== 'AbortError') status.textContent = 'Condivisione non riuscita. Puoi scaricare il PNG.'
    }
  })
}

slider.addEventListener('input', renderSelection)
random.addEventListener('click', () => {
  const min = Number(slider.min)
  const current = slider.valueAsNumber
  // Estrae tra tutte le posizioni tranne quella già selezionata.
  const next = min + Math.floor(Math.random() * (Number(slider.max) - min))
  slider.valueAsNumber = next >= current ? next + 1 : next
  renderSelection()
})

function clearVerdict() {
  verdict.textContent = ''
  verdictCard.hidden = true
  comparisonError.hidden = true
  document.querySelector('#verdict-status').textContent = ''
  for (const field of [predicted, actual]) {
    field.removeAttribute('aria-invalid')
    field.removeAttribute('aria-errormessage')
  }
}

function showComparisonError(input, message) {
  comparisonError.textContent = message
  comparisonError.hidden = false
  input.setAttribute('aria-invalid', 'true')
  input.setAttribute('aria-errormessage', comparisonError.id)
  input.focus()
}

function readPlate(value) {
  return plateIndex(value.toUpperCase().replace(/\s/g, ''))
}

let verdictTitle
comparison.addEventListener('input', clearVerdict)
comparison.addEventListener('submit', event => {
  event.preventDefault()
  clearVerdict()
  const prediction = predicted.value.trim() ? readPlate(predicted.value)
    : picker.hidden ? null : slider.valueAsNumber
  if (prediction === null) {
    showComparisonError(predicted, 'Inserisci la targa della puntata nel formato AB 123 CD.')
    return
  }
  const registered = readPlate(actual.value)
  if (registered === null) {
    showComparisonError(actual, 'Inserisci la targa effettiva nel formato AB 123 CD.')
    return
  }

  const matched = prediction === registered
  verdictTitle = matched ? 'La sfera ci ha preso!' : 'La sfera ha preso un abbaglio.'
  verdict.textContent = verdictTitle
  drawCard(verdictImage, formatPlate(prediction), verdictTitle, 'La mia puntata · Il verdetto')
  verdictCard.hidden = false
})

wireExport(canvas, 'targamanzia.png', document.querySelector('#share-card-button'),
  document.querySelector('#download-card-button'), document.querySelector('#card-status'), () => cardTitle)
wireExport(verdictImage, 'targamanzia-verdetto.png', document.querySelector('#share-verdict'),
  document.querySelector('#download-verdict'), document.querySelector('#verdict-status'), () => verdictTitle)
