import * as THREE from 'three'

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  return [canvas, ctx]
}

function toRepeatingTexture(canvas: HTMLCanvasElement, rx: number, ry: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(rx, ry)
  return tex
}

export function createWoodPlankTexture(repeatX = 8, repeatY = 5): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512)
  ctx.fillStyle = '#d9a46c'
  ctx.fillRect(0, 0, 512, 512)

  const plankH = 64
  const tones = ['#dba76e', '#cf965c', '#e2b27c', '#c88d53', '#d69f66', '#deb07a', '#cb9258', '#d9a36a']

  for (let row = 0; row < 8; row++) {
    const y = row * plankH
    ctx.fillStyle = tones[row % tones.length]
    ctx.fillRect(0, y, 512, plankH)

    // Subtle wood grain streaks
    ctx.strokeStyle = 'rgba(110, 62, 24, 0.14)'
    ctx.lineWidth = 1.5
    for (let g = 0; g < 10; g++) {
      const gy = y + 5 + g * 6
      ctx.beginPath()
      ctx.moveTo(0, gy)
      ctx.bezierCurveTo(170, gy + ((row + g) % 3) - 1, 340, gy - ((row + g) % 2), 512, gy)
      ctx.stroke()
    }

    // Horizontal plank seam
    ctx.fillStyle = 'rgba(92, 50, 18, 0.38)'
    ctx.fillRect(0, y, 512, 2)

    // Staggered vertical joints
    const offset = (row % 2) * 128 + 64
    for (let x = offset; x < 512; x += 256) {
      ctx.fillRect(x, y, 2, plankH)
    }
  }

  return toRepeatingTexture(canvas, repeatX, repeatY)
}

export function createGrassTexture(repeatX = 10, repeatY = 3): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256)
  ctx.fillStyle = '#79c96b'
  ctx.fillRect(0, 0, 256, 256)

  // Soft clover/meadow patches
  for (let i = 0; i < 48; i++) {
    const x = (i * 53) % 256
    const y = (i * 97) % 256
    ctx.fillStyle = i % 2 === 0 ? 'rgba(94, 179, 82, 0.45)' : 'rgba(154, 224, 126, 0.4)'
    ctx.beginPath()
    ctx.arc(x, y, 10 + (i % 14), 0, Math.PI * 2)
    ctx.fill()
  }

  // Tiny grass blades
  ctx.strokeStyle = 'rgba(46, 125, 50, 0.45)'
  ctx.lineWidth = 2
  for (let i = 0; i < 90; i++) {
    const x = (i * 37 + 11) % 256
    const y = (i * 71 + 19) % 256
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + ((i % 3) - 1) * 3, y - 7)
    ctx.stroke()
  }

  return toRepeatingTexture(canvas, repeatX, repeatY)
}

export function createWallPlasterTexture(repeatX = 6, repeatY = 1): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256)
  ctx.fillStyle = '#fbf4e6'
  ctx.fillRect(0, 0, 256, 256)

  // Subtle wainscoting panel lines
  ctx.fillStyle = '#efe3cc'
  ctx.fillRect(0, 175, 256, 81)
  ctx.fillStyle = '#d6c2a1'
  ctx.fillRect(0, 172, 256, 5)

  // Gentle plaster speckles
  for (let i = 0; i < 160; i++) {
    const x = (i * 43) % 256
    const y = (i * 67) % 170
    ctx.fillStyle = i % 2 === 0 ? 'rgba(180, 155, 120, 0.08)' : 'rgba(255, 255, 255, 0.25)'
    ctx.fillRect(x, y, 3, 3)
  }

  return toRepeatingTexture(canvas, repeatX, repeatY)
}

export function createStoneTileTexture(repeatX = 4, repeatY = 2): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256)
  ctx.fillStyle = '#cbd5e1'
  ctx.fillRect(0, 0, 256, 256)

  const tile = 64
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#e2e8f0' : '#d8e0ea'
      ctx.fillRect(c * tile + 2, r * tile + 2, tile - 4, tile - 4)
    }
  }

  return toRepeatingTexture(canvas, repeatX, repeatY)
}

export function createFabricRugTexture(baseHex: string, accentHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256)
  ctx.fillStyle = baseHex
  ctx.fillRect(0, 0, 256, 256)

  // Woven weave pattern
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)'
  ctx.lineWidth = 2
  for (let i = 0; i < 256; i += 8) {
    ctx.beginPath()
    ctx.moveTo(0, i)
    ctx.lineTo(256, i)
    ctx.stroke()
  }

  // Border frame
  ctx.strokeStyle = accentHex
  ctx.lineWidth = 14
  ctx.strokeRect(16, 16, 224, 224)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createLogoRugTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512)
  ctx.clearRect(0, 0, 512, 512)

  // Warm charcoal circular rug matching reference image
  ctx.fillStyle = '#2d2622'
  ctx.beginPath()
  ctx.arc(256, 256, 246, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = '#facc15'
  ctx.lineWidth = 10
  ctx.beginPath()
  ctx.arc(256, 256, 228, 0, Math.PI * 2)
  ctx.stroke()

  // Cute golden duck silhouette
  ctx.fillStyle = '#facc15'
  ctx.beginPath()
  ctx.arc(252, 188, 54, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(246, 256, 74, 46, 0, 0, Math.PI * 2)
  ctx.fill()
  // Bill
  ctx.fillStyle = '#fb923c'
  ctx.beginPath()
  ctx.ellipse(308, 194, 26, 14, 0.1, 0, Math.PI * 2)
  ctx.fill()
  // Eye
  ctx.fillStyle = '#1e1b18'
  ctx.beginPath()
  ctx.arc(274, 178, 7, 0, Math.PI * 2)
  ctx.fill()

  // Brand wordmark
  ctx.fillStyle = '#fef9c3'
  ctx.font = 'bold 54px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('producktive.', 256, 355)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createWhiteboardTexture(title: string, items: string[]): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 320)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, 512, 320)

  ctx.strokeStyle = '#cbd5e1'
  ctx.lineWidth = 12
  ctx.strokeRect(6, 6, 500, 308)

  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 34px sans-serif'
  ctx.fillText(title, 34, 62)

  ctx.strokeStyle = '#f59e0b'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(34, 78)
  ctx.lineTo(250, 78)
  ctx.stroke()

  ctx.font = 'bold 26px monospace'
  items.forEach((item, idx) => {
    ctx.fillStyle = '#16a34a'
    ctx.fillText('☑', 34, 128 + idx * 48)
    ctx.fillStyle = '#334155'
    ctx.fillText(item, 72, 128 + idx * 48)
  })

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createNeonSignTexture(lines: string[], bg = '#1e1b4b', glow = '#c084fc'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 512, 256)

  ctx.strokeStyle = glow
  ctx.lineWidth = 8
  ctx.strokeRect(12, 12, 488, 232)

  ctx.fillStyle = '#f5d0fe'
  ctx.shadowColor = glow
  ctx.shadowBlur = 18
  ctx.font = 'bold 48px monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const startY = 128 - ((lines.length - 1) * 56) / 2
  lines.forEach((line, idx) => {
    ctx.fillText(line, 256, startY + idx * 56)
  })

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createScreenTexture(accentHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 160)
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, 256, 160)

  // Window bar
  ctx.fillStyle = '#1e293b'
  ctx.fillRect(0, 0, 256, 22)
  ctx.fillStyle = '#fb7185'
  ctx.beginPath()
  ctx.arc(14, 11, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#facc15'
  ctx.beginPath()
  ctx.arc(28, 11, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#4ade80'
  ctx.beginPath()
  ctx.arc(42, 11, 4, 0, Math.PI * 2)
  ctx.fill()

  // Code lines
  const widths = [120, 180, 95, 160, 140, 190, 80]
  widths.forEach((w, i) => {
    ctx.fillStyle = i % 3 === 0 ? accentHex : i % 2 === 0 ? '#94a3b8' : '#38bdf8'
    ctx.fillRect(16 + (i % 2) * 14, 34 + i * 16, w, 7)
  })

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createZoneSignSprite(label: string, accentBg = '#fde047'): THREE.Sprite {
  const [canvas, ctx] = makeCanvas(384, 96)
  ctx.clearRect(0, 0, 384, 96)

  // Neo-brutalist pill sign
  ctx.fillStyle = '#111827'
  ctx.beginPath()
  ctx.roundRect(12, 14, 364, 72, 18)
  ctx.fill()

  ctx.fillStyle = accentBg
  ctx.beginPath()
  ctx.roundRect(6, 8, 364, 72, 18)
  ctx.fill()
  ctx.strokeStyle = '#111827'
  ctx.lineWidth = 5
  ctx.stroke()

  ctx.fillStyle = '#111827'
  ctx.font = 'bold 30px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, 188, 45)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true })
  const sprite = new THREE.Sprite(mat)
  sprite.scale.set(3.4, 0.85, 1)
  return sprite
}
