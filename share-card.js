import { previewCarPlate } from './car-preview.js?v=12'
import { formatPlate, plateIndex } from './estimate.js?v=4'

const cardTitle = 'Me l’ha detto la sfera.'
const picker = document.querySelector('#pick')
const slider = document.querySelector('#plate-picker')
const output = document.querySelector('#selected-plate')
const canvas = document.querySelector('#share-card')
const random = document.querySelector('#random-pick')
const share = document.querySelector('#share-card-button')
const download = document.querySelector('#download-card-button')
const status = document.querySelector('#card-status')
const format = document.querySelector('#card-format')
const sharedPick = document.querySelector('#shared-pick')
const linkField = document.querySelector('#pick-link')
const linkButton = document.querySelector('#copy-pick-link')

function drawSparkle(ctx, x, y, radius) {
  ctx.beginPath()
  ctx.moveTo(x, y - radius)
  ctx.quadraticCurveTo(x + radius * .15, y - radius * .15, x + radius, y)
  ctx.quadraticCurveTo(x + radius * .15, y + radius * .15, x, y + radius)
  ctx.quadraticCurveTo(x - radius * .15, y + radius * .15, x - radius, y)
  ctx.quadraticCurveTo(x - radius * .15, y - radius * .15, x, y - radius)
  ctx.fill()
}

function drawCard(plate) {
  const story = format.value === 'story'
  canvas.height = story ? 1920 : 720
  canvas.classList.toggle('story-card', story)
  const ctx = canvas.getContext('2d')
  const background = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
  background.addColorStop(0, '#170c31')
  background.addColorStop(.55, '#28154d')
  background.addColorStop(1, '#3c1b65')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const centerY = story ? 960 : 407
  const glow = ctx.createRadialGradient(540, centerY, 40, 540, centerY, story ? 620 : 370)
  glow.addColorStop(0, '#9d63ef9c')
  glow.addColorStop(1, '#9d63ef00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.beginPath()
  ctx.roundRect(28, 28, 1024, canvas.height - 56, 34)
  ctx.lineWidth = 2
  ctx.strokeStyle = '#e6cfff55'
  ctx.stroke()

  if (story) {
    ctx.fillStyle = '#eccbff'
    for (const [x, y, radius] of [[225, 518, 16], [848, 610, 28], [134, 1298, 24], [902, 1376, 18]]) {
      drawSparkle(ctx, x, y, radius)
    }
    ctx.fillStyle = '#ffdbad'
    drawSparkle(ctx, 286, 576, 9)
    drawSparkle(ctx, 827, 1440, 10)
  }
  ctx.save()
  if (story) ctx.translate(0, 550)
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
  ctx.restore()

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#facfa5'
  ctx.font = '800 31px system-ui, sans-serif'
  ctx.fillText('✦  Targamanzia', 540, story ? 268 : 91)
  ctx.fillStyle = '#fff5ff'
  ctx.font = '800 78px system-ui, sans-serif'
  ctx.fillText(cardTitle, 540, story ? 410 : 177, 940)

  const captionY = story ? 1520 : 602
  ctx.beginPath()
  ctx.roundRect(284, captionY, 512, 51, 26)
  ctx.fillStyle = '#1b0c35'
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = '#e6cfff65'
  ctx.stroke()
  ctx.fillStyle = '#f7eaff'
  ctx.font = '600 27px system-ui, sans-serif'
  ctx.fillText('La mia puntata · Stima indicativa', 540, captionY + 27)
}

function renderSelection() {
  const plate = formatPlate(slider.valueAsNumber)
  output.value = plate
  slider.setAttribute('aria-valuetext', plate)
  drawCard(plate)
  previewCarPlate(plate)
  status.textContent = ''
  linkField.hidden = true
}

export function showPlatePicker(result, selection = null) {
  picker.hidden = !result
  sharedPick.hidden = selection === null
  if (!result) return
  const lower = plateIndex(result.lower.replaceAll(' ', ''))
  const upper = plateIndex(result.upper.replaceAll(' ', ''))
  slider.min = lower
  slider.max = upper
  slider.valueAsNumber = selection ?? lower + Math.floor((upper - lower) / 2)
  if (selection !== null) sharedPick.textContent = `Puntata condivisa: ${formatPlate(selection)}. Usa lo slider per fare la tua.`
  slider.disabled = lower === upper
  random.disabled = slider.disabled
  renderSelection()
}

function getCardFile() {
  const png = canvas.toDataURL('image/png').split(',')[1]
  const bytes = Uint8Array.from(atob(png), character => character.charCodeAt(0))
  const filename = format.value === 'story' ? 'targamanzia-stories.png' : 'targamanzia.png'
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

slider.addEventListener('input', renderSelection)
format.addEventListener('change', renderSelection)

export function readSharedPick() {
  const values = new URLSearchParams(location.hash.slice(1)).get('puntata')
  if (!values) return null
  const parts = values.split(',')
  if (parts.length !== 3) return null
  const [lower, selection, upper] = parts.map(plateIndex)
  if (lower === null || selection === null || upper === null || selection < lower || selection > upper) return null
  return { lower: formatPlate(lower), selection, upper: formatPlate(upper) }
}

linkButton.addEventListener('click', async () => {
  const url = new URL(location.pathname, location.origin)
  const plates = [Number(slider.min), slider.valueAsNumber, Number(slider.max)].map(index =>
    formatPlate(index).replaceAll(' ', ''))
  url.hash = `puntata=${plates.join(',')}`
  try {
    await navigator.clipboard.writeText(url.href)
    status.textContent = 'Link copiato.'
  } catch {
    linkField.value = url.href
    linkField.hidden = false
    linkField.focus()
    linkField.select()
    status.textContent = 'Copia il link dal campo qui sopra.'
  }
})
random.addEventListener('click', () => {
  const min = Number(slider.min)
  const current = slider.valueAsNumber
  // Estrae tra tutte le posizioni tranne quella già selezionata.
  const next = min + Math.floor(Math.random() * (Number(slider.max) - min))
  slider.valueAsNumber = next >= current ? next + 1 : next
  renderSelection()
})

const probe = new File([], 'targamanzia.png', { type: 'image/png' })
share.hidden = !navigator.canShare?.({ files: [probe] })
download.addEventListener('click', () => downloadCard(getCardFile()))
share.addEventListener('click', async () => {
  try {
    await navigator.share({ files: [getCardFile()], title: cardTitle })
  } catch (error) {
    if (error.name !== 'AbortError') status.textContent = 'Condivisione non riuscita. Puoi scaricare il PNG.'
  }
})
