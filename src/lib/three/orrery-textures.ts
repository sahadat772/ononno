import * as THREE from 'three'

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  return [canvas, ctx]
}

function finalizeColorTexture(canvas: HTMLCanvasElement, anisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = anisotropy
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.needsUpdate = true
  return tex
}

function finalizeLinearTexture(canvas: HTMLCanvasElement, anisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.NoColorSpace
  tex.anisotropy = anisotropy
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

export function createDialTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 1024)
  const cx = 512
  const cy = 512

  const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 512)
  bg.addColorStop(0, '#0f3d32')
  bg.addColorStop(0.75, '#0a2923')
  bg.addColorStop(1, '#071b17')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1024, 1024)

  // Concentric brass inlay rings
  const ringRadii = [472, 438, 360, 260, 160]
  ringRadii.forEach((r, idx) => {
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(222, 184, 112, 0.92)' : 'rgba(180, 146, 86, 0.45)'
    ctx.lineWidth = idx === 0 ? 5 : 2
    ctx.stroke()
  })

  // Degree tick marks
  for (let i = 0; i < 180; i += 1) {
    const angle = (i * Math.PI) / 90
    const isMajor = i % 15 === 0
    const isMid = i % 5 === 0
    const rOuter = 468
    const rInner = isMajor ? 426 : isMid ? 444 : 454
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(angle) * rInner, cy + Math.sin(angle) * rInner)
    ctx.lineTo(cx + Math.cos(angle) * rOuter, cy + Math.sin(angle) * rOuter)
    ctx.strokeStyle = isMajor ? '#f3d89b' : 'rgba(214, 180, 112, 0.58)'
    ctx.lineWidth = isMajor ? 4 : isMid ? 2 : 1
    ctx.stroke()
  }

  // Compass rose diagonals
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * 162, cy + Math.sin(a) * 162)
    ctx.lineTo(cx + Math.cos(a) * 358, cy + Math.sin(a) * 358)
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(232, 198, 128, 0.5)' : 'rgba(180, 146, 86, 0.25)'
    ctx.lineWidth = i % 2 === 0 ? 2 : 1
    ctx.stroke()
  }

  // Cardinal labels
  ctx.fillStyle = '#f6dfb0'
  ctx.font = 'bold 34px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const cardinals: Array<[string, number]> = [
    ['উ', -Math.PI / 2],
    ['পূ', 0],
    ['দ', Math.PI / 2],
    ['প', Math.PI],
  ]
  for (const [label, angle] of cardinals) {
    ctx.fillText(label, cx + Math.cos(angle) * 398, cy + Math.sin(angle) * 398)
  }

  const tex = finalizeColorTexture(canvas, anisotropy)
  tex.wrapS = THREE.ClampToEdgeWrapping
  return tex
}

export function createWoodTextures(anisotropy: number): {
  map: THREE.CanvasTexture
  bumpMap: THREE.CanvasTexture
} {
  const [albedoC, aCtx] = makeCanvas(512, 512)
  const [bumpC, bCtx] = makeCanvas(512, 512)
  const rand = seededRand(42)

  aCtx.fillStyle = '#4a3122'
  aCtx.fillRect(0, 0, 512, 512)
  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, 512, 512)

  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.045) * 8 + (rand() - 0.5) * 6
    const shade = Math.floor(54 + wave + Math.sin(y * 0.14) * 10)
    aCtx.fillStyle = `rgb(${shade + 22}, ${Math.max(20, shade - 4)}, ${Math.max(12, shade - 18)})`
    aCtx.fillRect(0, y, 512, 2)
    const bVal = Math.max(40, Math.min(220, Math.floor(128 + wave * 3)))
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`
    bCtx.fillRect(0, y, 512, 2)
  }

  return {
    map: finalizeColorTexture(albedoC, anisotropy),
    bumpMap: finalizeLinearTexture(bumpC, anisotropy),
  }
}

export function createBrushedMetalBump(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256)
  const rand = seededRand(101)
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, 256, 256)
  for (let y = 0; y < 256; y += 1) {
    const v = Math.floor(110 + rand() * 36)
    ctx.fillStyle = `rgb(${v},${v},${v})`
    ctx.fillRect(0, y, 256, 1)
  }
  return finalizeLinearTexture(canvas, anisotropy)
}

export function createSunTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256)
  const rand = seededRand(77)

  const grad = ctx.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, '#ffd46e')
  grad.addColorStop(0.5, '#ff982b')
  grad.addColorStop(1, '#e86819')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 256)

  for (let i = 0; i < 420; i += 1) {
    const x = rand() * 512
    const y = rand() * 256
    const r = 4 + rand() * 20
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    if (rand() > 0.35) {
      g.addColorStop(0, 'rgba(255, 246, 194, 0.55)')
      g.addColorStop(1, 'rgba(255, 160, 40, 0)')
    } else {
      g.addColorStop(0, 'rgba(186, 62, 12, 0.38)')
      g.addColorStop(1, 'rgba(186, 62, 12, 0)')
    }
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  return finalizeColorTexture(canvas, anisotropy)
}

export function createEarthTextures(anisotropy: number): {
  map: THREE.CanvasTexture
  clouds: THREE.CanvasTexture
} {
  const [canvas, ctx] = makeCanvas(512, 256)
  const rand = seededRand(12)

  // Ocean gradient
  const ocean = ctx.createLinearGradient(0, 0, 0, 256)
  ocean.addColorStop(0, '#dceef5')
  ocean.addColorStop(0.11, '#1d6f8a')
  ocean.addColorStop(0.5, '#0e5274')
  ocean.addColorStop(0.89, '#1d6f8a')
  ocean.addColorStop(1, '#dceef5')
  ctx.fillStyle = ocean
  ctx.fillRect(0, 0, 512, 256)

  // Stylized landmass clusters
  const continents = [
    { x: 110, y: 85, rx: 48, ry: 34, c: '#2f8254' },
    { x: 145, y: 155, rx: 28, ry: 38, c: '#2b7748' },
    { x: 255, y: 88, rx: 52, ry: 28, c: '#388856' },
    { x: 268, y: 145, rx: 32, ry: 40, c: '#9f9460' },
    { x: 350, y: 95, rx: 68, ry: 34, c: '#357c51' },
    { x: 412, y: 175, rx: 28, ry: 20, c: '#b38b59' },
  ]
  for (const land of continents) {
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = i % 3 === 0 ? '#4d9663' : land.c
      ctx.beginPath()
      ctx.ellipse(
        land.x + (rand() - 0.5) * land.rx * 0.9,
        land.y + (rand() - 0.5) * land.ry * 0.8,
        land.rx * (0.4 + rand() * 0.45),
        land.ry * (0.35 + rand() * 0.45),
        rand() * Math.PI,
        0,
        Math.PI * 2,
      )
      ctx.fill()
    }
  }

  // Cloud layer
  const [cloudC, cCtx] = makeCanvas(512, 256)
  cCtx.clearRect(0, 0, 512, 256)
  for (let i = 0; i < 85; i += 1) {
    const x = rand() * 512
    const y = 20 + rand() * 216
    const w = 18 + rand() * 56
    const h = 6 + rand() * 14
    const g = cCtx.createRadialGradient(x, y, 2, x, y, w * 0.6)
    g.addColorStop(0, 'rgba(255,255,255,0.62)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    cCtx.fillStyle = g
    cCtx.beginPath()
    cCtx.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    cCtx.fill()
  }

  return {
    map: finalizeColorTexture(canvas, anisotropy),
    clouds: finalizeColorTexture(cloudC, anisotropy),
  }
}

export function createJupiterTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256)
  const palette = ['#d8c4a6', '#b88862', '#e7dac5', '#a96f4d', '#cfc0a9', '#c29064']
  for (let y = 0; y < 256; y += 1) {
    const bandIdx = Math.floor((y / 256) * 14) % palette.length
    ctx.fillStyle = palette[bandIdx]
    ctx.fillRect(0, y, 512, 1)
    if (y % 4 === 0) {
      ctx.fillStyle = `rgba(255,245,230,${0.08 + Math.sin(y * 0.17) * 0.05})`
      ctx.fillRect(0, y, 512, 2)
    }
  }
  // Great Red Spot
  ctx.fillStyle = '#a85136'
  ctx.beginPath()
  ctx.ellipse(310, 162, 34, 16, -0.05, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#e6c5a3'
  ctx.lineWidth = 3
  ctx.stroke()

  return finalizeColorTexture(canvas, anisotropy)
}

export function createSaturnTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256)
  const palette = ['#dfd0ad', '#c8b282', '#ebe0c6', '#b79f72', '#d7c39a']
  for (let y = 0; y < 256; y += 2) {
    ctx.fillStyle = palette[Math.floor((y / 256) * 18) % palette.length]
    ctx.fillRect(0, y, 512, 2)
  }
  return finalizeColorTexture(canvas, anisotropy)
}

export function createSaturnRingTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 32)
  for (let x = 0; x < 512; x += 1) {
    const t = x / 512
    let alpha = 0
    if (t > 0.08 && t < 0.96) {
      alpha = 0.78 - Math.abs(t - 0.5) * 0.55
      if (t > 0.58 && t < 0.66) alpha = 0.06 // Cassini Division
      if (t > 0.84 && t < 0.87) alpha = 0.18
      alpha *= 0.75 + Math.sin(x * 0.42) * 0.25
    }
    const r = Math.floor(210 + Math.sin(x * 0.13) * 18)
    const g = Math.floor(190 + Math.sin(x * 0.13) * 15)
    const b = Math.floor(148 + Math.sin(x * 0.13) * 12)
    ctx.fillStyle = `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`
    ctx.fillRect(x, 0, 1, 32)
  }
  const tex = finalizeColorTexture(canvas, anisotropy)
  tex.wrapS = THREE.ClampToEdgeWrapping
  return tex
}

export function createRockyPlanetTexture(
  baseHex: string,
  accentHex: string,
  seed: number,
  anisotropy: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 128)
  const rand = seededRand(seed)
  ctx.fillStyle = baseHex
  ctx.fillRect(0, 0, 256, 128)
  for (let i = 0; i < 120; i += 1) {
    const x = rand() * 256
    const y = rand() * 128
    const r = 2 + rand() * 14
    ctx.fillStyle = accentHex
    ctx.globalAlpha = 0.12 + rand() * 0.22
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  return finalizeColorTexture(canvas, anisotropy)
}

export function createRadialShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256)
  const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 124)
  g.addColorStop(0, 'rgba(6, 18, 15, 0.56)')
  g.addColorStop(0.55, 'rgba(6, 18, 15, 0.22)')
  g.addColorStop(1, 'rgba(6, 18, 15, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}
