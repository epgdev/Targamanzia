const references = {
  'fiat grande panda': {
    top: 30,
    front: [193, 284, 130, 28, 'Fiat_Grande_Panda_Elektro_La_Prima_%E2%80%93_f_19072025.jpg'],
    rear: [191, 289, 130, 27, 'Fiat_Grande_Panda_Hybrid_2025_Rear_1_(cropped).jpg'],
  },
  'toyota yaris cross': {
    top: 530,
    front: [200, 279, 118, 30, '2024-2026_Toyota_Yaris_Cross_Hybrid_G.jpg'],
    rear: [200, 190, 117, 29, '2024-2026_Toyota_Yaris_Cross_Hybrid_G_rear.jpg'],
  },
  'dacia duster': {
    top: 1030,
    front: [193, 287, 129, 27, '2024_Dacia_Duster_front.jpg'],
    rear: [194, 208, 124, 26, '2024_Dacia_Duster_rear.jpg'],
  },
}

const form = document.querySelector('#car-search')
const brand = document.querySelector('#car-brand')
const model = document.querySelector('#car-model')
const status = document.querySelector('#car-status')
const views = document.querySelector('#car-views')
const commons = 'https://commons.wikimedia.org'
const spriteUrl = new URL('./assets/auto-illustrate.png', import.meta.url)
const sides = ['front', 'rear'].map(name => {
  const panel = views.querySelector(`[data-car-view="${name}"]`)
  return {
    name,
    canvas: panel.querySelector('canvas'),
    controls: panel.querySelector('.car-photo-controls'),
    photo: panel.querySelector('select'),
    upload: panel.querySelector('input[type=file]'),
    position: panel.querySelector('.car-position'),
    size: panel.querySelector('input[type=range]'),
    credit: panel.querySelector('.car-credit'),
    revision: 0,
  }
})

let plate = ''
let modelName = ''
let pictures = []
let request = null
let spritePromise

function loadImage(url, remote = false) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    if (remote) image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = url
  })
}

function drawPlate(ctx, [x, y, width, height]) {
  const band = width * .106
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, height * .12)
  ctx.clip()
  ctx.fillStyle = '#fffaff'
  ctx.fillRect(x, y, width, height)
  ctx.fillStyle = '#3446a9'
  ctx.fillRect(x, y, band, height)
  ctx.fillRect(x + width - band, y, band, height)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#20143a'
  ctx.font = `800 ${height * .69}px ui-monospace, monospace`
  ctx.fillText(plate, x + width / 2, y + height / 2, width - 2 * band - 2)
  ctx.restore()
}

function draw(side) {
  if (!side.image || !plate) return
  const { canvas, image } = side
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, ...side.source, 0, 0, canvas.width, canvas.height)
  drawPlate(ctx, side.mount)
  const direction = side.name === 'front' ? 'da davanti' : 'da dietro'
  canvas.setAttribute('aria-label', `${modelName} vista ${direction}, targa ${plate}`)
  canvas.hidden = false
}

function clearSide(side) {
  side.revision++
  side.image = null
  side.canvas.hidden = true
  side.canvas.removeAttribute('tabindex')
  side.canvas.removeAttribute('aria-describedby')
  side.position.hidden = true
  side.credit.replaceChildren()
  side.photo.replaceChildren(new Option('Seleziona una foto', ''))
  side.photo.disabled = true
}

function credit(side, label, url, detail = '') {
  const link = document.createElement('a')
  link.textContent = label
  link.href = url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  side.credit.replaceChildren(link, detail)
}

async function renderReference(reference, signal) {
  spritePromise ??= loadImage(spriteUrl).catch(error => {
    spritePromise = null
    throw error
  })
  const sprite = await spritePromise
  if (signal.aborted) return
  for (const [index, side] of sides.entries()) {
    const [x, y, width, height, source] = reference[side.name]
    side.image = sprite
    side.source = [index * 512, reference.top, 512, 470]
    side.mount = [x, y, width, height]
    credit(side, 'Foto di riferimento', `${commons}/wiki/File:${source}`)
    draw(side)
  }
  status.textContent = 'Illustrazioni basate su foto del modello.'
}

function allowedWikimediaUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && ['commons.wikimedia.org', 'upload.wikimedia.org', 'thumb.wikimedia.org'].includes(url.hostname)
  } catch {
    return false
  }
}

async function findPictures(query, signal) {
  const url = new URL('/w/api.php', commons)
  const cleaned = query.replace(/["\\]/g, ' ')
  url.search = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: `intitle:"${cleaned}"`,
    gsrnamespace: '6',
    gsrlimit: '24',
    prop: 'imageinfo',
    iiprop: 'url|mime|extmetadata',
    iiurlwidth: '640',
    format: 'json',
    origin: '*',
  })
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error('Ricerca Wikimedia non disponibile')
  const data = await response.json()
  if (data.error) throw new Error(data.error.code)
  return Object.values(data.query?.pages ?? {})
    .sort((a, b) => a.index - b.index)
    .flatMap(page => {
      const info = page.imageinfo?.[0]
      if (!info || !/^image\/(?:jpeg|png|webp)$/.test(info.mime)) return []
      const imageUrl = info.thumburl ?? info.url
      if (!allowedWikimediaUrl(imageUrl) || !allowedWikimediaUrl(info.descriptionurl)) return []
      const author = new DOMParser().parseFromString(info.extmetadata?.Artist?.value ?? '', 'text/html').body.textContent.trim()
      return [{
        title: page.title.replace(/^File:/, '').replace(/\.[^.]+$/, ''),
        url: imageUrl,
        source: info.descriptionurl,
        author,
        license: info.extmetadata?.LicenseShortName?.value ?? '',
      }]
    })
}

function populatePhotos(side) {
  const keywords = side.name === 'front' ? /\b(frontal|front|avant|anteriore|vorne)\b/i
    : /\b(rear|back|arrière|posteriore|heck)\b/i
  const indexes = Array.from(pictures.keys())
  indexes.sort((a, b) => Number(keywords.test(pictures[b].title)) - Number(keywords.test(pictures[a].title)))
  for (const index of indexes) side.photo.add(new Option(pictures[index].title, index))
  side.photo.disabled = !pictures.length
  // I titoli di Commons sono utili per ordinare, ma l’utente conferma la vista.
}

function stylize(photo, width, height) {
  const image = document.createElement('canvas')
  image.width = width
  image.height = height
  const ctx = image.getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = '#f2eaff'
  ctx.fillRect(0, 0, width, height)
  const scale = Math.min(width / photo.width, height / photo.height)
  const photoWidth = photo.width * scale
  const photoHeight = photo.height * scale
  ctx.filter = 'saturate(0.82) contrast(1.13) blur(0.65px)'
  ctx.drawImage(photo, (width - photoWidth) / 2, (height - photoHeight) / 2, photoWidth, photoHeight)
  ctx.filter = 'none'
  const pixels = ctx.getImageData(0, 0, width, height)
  const colors = pixels.data
  for (let i = 0; i < colors.length; i += 4) {
    for (let channel = 0; channel < 3; channel++) {
      colors[i + channel] = Math.round(colors[i + channel] / 24) * 24
    }
  }
  ctx.putImageData(pixels, 0, 0)
  return image
}

function placePlate(side, centerX, centerY) {
  const { canvas } = side
  const width = canvas.width * Number(side.size.value) / 100
  const height = width * .21
  const clamp = (value, limit) => Math.min(limit, Math.max(0, value))
  side.mount = [
    clamp(centerX - width / 2, canvas.width - width),
    clamp(centerY - height / 2, canvas.height - height),
    width,
    height,
  ]
  draw(side)
}

async function usePhoto(side, url, info = null) {
  const revision = ++side.revision
  side.image = null
  side.canvas.hidden = true
  side.position.hidden = true
  side.credit.textContent = 'Caricamento foto…'
  try {
    const photo = await loadImage(url, Boolean(info))
    if (revision !== side.revision) return
    const { width, height } = side.canvas
    side.image = stylize(photo, width, height)
    side.source = [0, 0, width, height]
    side.canvas.tabIndex = 0
    side.canvas.setAttribute('aria-describedby', `${side.name}-position-help`)
    side.position.hidden = false
    side.size.value = 24
    placePlate(side, width / 2, height * .67)
    if (info) {
      const attribution = [info.author, info.license].filter(Boolean).join(' · ')
      credit(side, 'Foto da Wikimedia Commons', info.source, attribution ? ` · ${attribution} · adattata` : ' · adattata')
    } else {
      side.credit.textContent = 'Foto elaborata sul dispositivo.'
    }
  } catch {
    if (revision === side.revision) side.credit.textContent = 'Foto non disponibile. Prova un’altra immagine.'
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  const name = `${brand.value.trim()} ${model.value.trim()}`.replace(/\s+/g, ' ').trim()
  if (!brand.value.trim() || !model.value.trim()) return
  request?.abort()
  request = new AbortController()
  const { signal } = request
  modelName = name
  pictures = []
  views.hidden = false
  const reference = references[name.toLowerCase()]
  for (const side of sides) {
    clearSide(side)
    side.upload.value = ''
    side.controls.hidden = Boolean(reference)
  }
  status.textContent = reference ? 'Caricamento illustrazioni…' : 'Cerco le foto del modello…'
  try {
    if (reference) {
      await renderReference(reference, signal)
      return
    }
    const found = await findPictures(name, signal)
    if (signal.aborted) return
    pictures = found
    for (const side of sides) populatePhotos(side)
    status.textContent = found.length
      ? 'Scegli una foto per ogni lato, poi posiziona la targa.'
      : 'Nessuna foto trovata. Puoi usare immagini dal dispositivo.'
  } catch {
    if (signal.aborted) return
    for (const side of sides) side.controls.hidden = false
    status.textContent = 'Ricerca non disponibile. Puoi usare immagini dal dispositivo.'
  }
})

for (const side of sides) {
  side.photo.addEventListener('change', () => {
    const info = pictures[side.photo.value]
    if (info) {
      side.upload.value = ''
      usePhoto(side, info.url, info)
    }
  })
  side.upload.addEventListener('change', async () => {
    const file = side.upload.files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    side.photo.value = ''
    try {
      await usePhoto(side, url)
    } finally {
      URL.revokeObjectURL(url)
    }
  })
  side.canvas.addEventListener('click', event => {
    if (side.position.hidden) return
    const bounds = side.canvas.getBoundingClientRect()
    placePlate(side, (event.clientX - bounds.left) * side.canvas.width / bounds.width,
      (event.clientY - bounds.top) * side.canvas.height / bounds.height)
  })
  side.canvas.addEventListener('keydown', event => {
    const offsets = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }
    if (side.position.hidden || !Object.hasOwn(offsets, event.key)) return
    event.preventDefault()
    const [dx, dy] = offsets[event.key]
    const [x, y, width, height] = side.mount
    placePlate(side, x + width / 2 + dx, y + height / 2 + dy)
  })
  side.size.addEventListener('input', () => {
    const [x, y, width, height] = side.mount
    placePlate(side, x + width / 2, y + height / 2)
  })
}

export function previewCarPlate(value) {
  plate = value
  for (const side of sides) draw(side)
}
