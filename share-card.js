import { formatPlate, plateIndex } from './estimate.js?v=4'

const picker = document.querySelector('#pick')
const slider = document.querySelector('#plate-picker')
const output = document.querySelector('#selected-plate')
const canvas = document.querySelector('#share-card')
const share = document.querySelector('#share-card-button')
const download = document.querySelector('#download-card-button')
const status = document.querySelector('#card-status')

function drawCard(plate) {
  const ctx = canvas.getContext('2d')
  const background = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
  background.addColorStop(0, '#241145')
  background.addColorStop(1, '#592dad')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const glow = ctx.createRadialGradient(540, 360, 20, 540, 360, 420)
  glow.addColorStop(0, '#bfa5ff80')
  glow.addColorStop(1, '#bfa5ff00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#e8daff'
  ctx.font = '700 32px system-ui, sans-serif'
  ctx.fillText('✦  Targamanzia', 540, 104)
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 82px system-ui, sans-serif'
  ctx.fillText('La mia targa sarà…', 540, 234, 960)

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(120, 326, 840, 172, 20)
  ctx.clip()
  ctx.fillRect(120, 326, 840, 172)
  ctx.fillStyle = '#3452b6'
  ctx.fillRect(120, 326, 82, 172)
  ctx.fillRect(878, 326, 82, 172)
  ctx.fillStyle = '#ffffff'
  ctx.font = '700 36px system-ui, sans-serif'
  ctx.fillText('I', 161, 433)
  ctx.fillStyle = '#20143a'
  ctx.font = '800 100px ui-monospace, monospace'
  ctx.fillText(plate, 540, 414, 640)
  ctx.restore()

  ctx.fillStyle = '#efe6ff'
  ctx.font = '500 29px system-ui, sans-serif'
  ctx.fillText('La mia puntata · Stima indicativa', 540, 616)
}

function renderSelection() {
  const plate = formatPlate(slider.valueAsNumber)
  output.value = plate
  slider.setAttribute('aria-valuetext', plate)
  drawCard(plate)
  status.textContent = ''
}

export function showPlatePicker(result) {
  picker.hidden = !result
  if (!result) return
  const lower = plateIndex(result.lower.replaceAll(' ', ''))
  const upper = plateIndex(result.upper.replaceAll(' ', ''))
  slider.min = lower
  slider.max = upper
  slider.valueAsNumber = lower + Math.floor((upper - lower) / 2)
  slider.disabled = lower === upper
  renderSelection()
}

function getCardFile() {
  const png = canvas.toDataURL('image/png').split(',')[1]
  const bytes = Uint8Array.from(atob(png), character => character.charCodeAt(0))
  return new File([bytes], 'targamanzia.png', { type: 'image/png' })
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
const probe = new File([], 'targamanzia.png', { type: 'image/png' })
share.hidden = !navigator.canShare?.({ files: [probe] })

download.addEventListener('click', () => {
  downloadCard(getCardFile())
})

share.addEventListener('click', async () => {
  const file = getCardFile()
  try {
    await navigator.share({ files: [file], title: 'La mia targa sarà…' })
  } catch (error) {
    if (error.name !== 'AbortError') status.textContent = 'Condivisione non riuscita. Puoi scaricare il PNG.'
  }
})
