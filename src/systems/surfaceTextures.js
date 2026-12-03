import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

// Deterministic tileable detail maps used by the cutaway model. The canvas
// noise makes large architectural surfaces read as concrete, stone and wood.
export function makeSurfaceTexture(kind) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d'), bases = { concrete: '#b7b8b1', floor: '#aaa99e', wood: '#896f55', carpet: '#777b76' }
  ctx.fillStyle = bases[kind]; ctx.fillRect(0, 0, 512, 512)
  let seed = ({ concrete: 18, floor: 33, wood: 71, carpet: 94 })[kind]
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
  if (kind === 'wood') for (let i = 0; i < 95; i++) {
    const y = rand() * 512; ctx.strokeStyle = `rgba(${rand() > .5 ? '44,31,20' : '220,190,150'},${.025 + rand() * .075})`; ctx.lineWidth = .4 + rand() * 2.2
    ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(140, y - 15 + rand() * 30, 350, y - 15 + rand() * 30, 512, y); ctx.stroke()
  }
  if (kind === 'floor') {
    ctx.strokeStyle = 'rgba(65,70,65,.17)'; ctx.lineWidth = 2
    for (let x = 0; x <= 512; x += 128) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke() }
    for (let y = 0; y <= 512; y += 128) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke() }
  }
  for (let i = 0; i < 23000; i++) {
    const v = Math.floor(70 + rand() * 150), a = kind === 'carpet' ? .1 : .055, size = kind === 'carpet' ? .7 + rand() * 1.8 : .5 + rand() * 1.4
    ctx.fillStyle = `rgba(${v},${v},${Math.max(0, v - (kind === 'wood' ? 20 : 0))},${a})`; ctx.fillRect(rand() * 512, rand() * 512, size, size)
  }
  if (kind === 'concrete') for (let i = 0; i < 24; i++) {
    const x = rand() * 512, y = rand() * 512, r = 8 + rand() * 42, g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, 'rgba(80,86,80,.07)'); g.addColorStop(1, 'rgba(80,86,80,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  const texture = new CanvasTexture(canvas); texture.colorSpace = SRGBColorSpace; texture.wrapS = texture.wrapT = RepeatWrapping; texture.repeat.set(2, 2); texture.anisotropy = 4
  return texture
}
