/** Cena de abertura: o eletricista corre pela cidade e acende os prédios por onde passa. */
type G = CanvasRenderingContext2D
export const COLORS = ['#ff2e88', '#8fe02a', '#1e9bff', '#ffc21a']
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const BODY = ['....AAAAA...', '...AAAAAAA..', '..AAAAAAAAA.', '...PPPEPE...', '...PPPPPP...', 'RR..PPP.....', 'RRBBBBBB....', 'RRBBBBBBPP..', 'RR.BBBBB....', '...BBBBB....']
const LEGS = [
  ['..BB..BB....', '.BB....BB...', '.WW.....WW..'], ['...BBBB.....', '...BBB......', '....WW......'],
  ['..BBBB......', '..BB.BB.....', '.WW...W.....'], ['...BBBB.....', '....BBB.....', '.....WW.....'],
]
const INK: Record<string, string> = { A: '#ffc21a', P: '#ffd9b8', E: '#0a0a2a', B: '#1e9bff', R: '#ff2e88', W: '#ffffff' }
const dot = (g: G, c: string, x: number, y: number, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h) }

/** Desenha o eletricista com 24x26 pixels a partir do canto de cima. */
export function electrician(g: G, x: number, y: number, frame: number) {
  ;[...BODY, ...LEGS[frame % 4]].forEach((line, j) => [...line].forEach((c, i) => { if (c !== '.') dot(g, INK[c], Math.round(x) + i * 2, Math.round(y) + j * 2, 2, 2) }))
}

const H = 118, GROUND = 106, STEP = 46, LOOP = 16 * STEP
const HOLES = [150, 330, 560, 700]

export function mountCityRun(canvas: HTMLCanvasElement, solved: boolean[]): () => void {
  const g = canvas.getContext('2d')!
  const still = calm()
  const towers = solved.map((done, i) => ({ x: i * STEP, w: 26 + ((i * 7) % 12), h: 32 + ((i * 23) % 40), done, glow: done ? 1 : 0, c: COLORS[Math.floor(i / 4)] }))
  let W = 0, roll = 0, y = 0, vy = 0, stun = 0, last = 0, raf = 0, seen = true
  let sparks: { x: number; y: number; vx: number; vy: number; t: number; c: string }[] = []

  const jump = () => { if (y === 0) vy = 3.5 }
  const key = (e: KeyboardEvent) => {
    if (e.code === 'Space' && seen && scrollY < 200 && (e.target === document.body || e.target === canvas)) { e.preventDefault(); jump() }
  }
  const fit = () => {
    const scale = canvas.clientWidth < 700 ? 2 : 3
    W = Math.ceil(canvas.clientWidth / scale)
    canvas.width = W; canvas.height = H
    canvas.style.height = `${H * scale}px`
    draw(last, 0)
  }

  function draw(t: number, dt: number) {
    const k = still ? 0 : Math.min(dt / 16.7, 2), X = Math.min(92, W * 0.24)
    roll = (roll + (stun > 0 ? 0.6 : 1.7) * k) % LOOP; stun -= k
    y += vy * k; vy -= 0.2 * k; if (y <= 0) { y = 0; vy = 0 }
    g.clearRect(0, 0, W, H)
    for (let i = 0; i < 40; i++) if (Math.sin(t / 600 + i) > -0.4) dot(g, i % 4 ? '#3a3f8f' : COLORS[i % 16 >> 2], (i * 97) % W, (i * 41) % 58, i % 5 ? 1 : 2, i % 5 ? 1 : 2)
    const mx = W * 0.82
    for (let j = -13; j <= 13; j++) for (let i = -13; i <= 13; i++) if (i * i + j * j < 170 && (i + 6) ** 2 + (j + 3) ** 2 > 130) dot(g, (i * 3 + j * 5) % 7 ? '#fff3c4' : '#ffc21a', mx + i, 22 + j)

    // Telas muito largas mostram a mesma volta mais de uma vez.
    for (let lap = 0; lap * LOOP < W + LOOP; lap++) for (const p of towers) {
      const x = p.x - roll + lap * LOOP
      if (x > W || x < -50) continue
      const passed = x + p.w / 2 < X + 14
      if (lap === 0) p.glow = p.done ? 1 : passed ? Math.min(1, p.glow + 0.06 * (k || 99)) : p.glow
      const lit = p.done ? 1 : passed ? p.glow : 0, top = GROUND - p.h, edge = lit ? p.c : '#2b2f73'
      dot(g, lit ? '#1b1c55' : '#101138', x, top, p.w, p.h)
      dot(g, edge, x, top, p.w, 1); dot(g, edge, x, top, 1, p.h); dot(g, edge, x + p.w - 1, top, 1, p.h)
      let n = 0
      for (let b = top + 6; b < GROUND - 6; b += 8) for (let a = 5; a < p.w - 6; a += 7) { n++; dot(g, lit > (n % 6) / 6 && n % 4 ? (p.done ? '#ffe28a' : p.c) : '#23265f', x + a, b, 4, 4) }
      if (x < -45 && lap === 0 && !p.done) p.glow = 0
    }

    dot(g, '#1fe0e0', 0, GROUND, W, 2)
    if (!still) for (let i = 0; i < W / 44 + 1; i++) dot(g, '#ffffff', ((((i * 44 - t * 0.1) % (W + 44)) + W + 44) % (W + 44)) - 20, GROUND, 8, 2)
    for (let lap = 0; lap * LOOP < W + LOOP; lap++) for (const o of HOLES) {
      const x = o - roll + lap * LOOP
      if (x < -20 || x > W) continue
      dot(g, '#0a0a2a', x, GROUND, 16, 2); dot(g, '#ff2e88', x - 1, GROUND - 5, 2, 7); dot(g, '#ff2e88', x + 15, GROUND - 5, 2, 7)
      if (Math.random() < 0.3 * k) dot(g, '#fff', x + 2 + Math.random() * 12, GROUND - 3 + Math.random() * 5, 2, 1)
      if (y === 0 && stun < 0 && k && x > X - 2 && x < X + 14) {
        stun = 24
        for (let i = 0; i < 16; i++) sparks.push({ x: X + 12, y: GROUND - 6, vx: Math.random() * 4 - 2, vy: -Math.random() * 3, t: 1, c: COLORS[i % 4] })
      }
    }
    if (k && Math.random() < 0.5) sparks.push({ x: X, y: GROUND - 14 - y, vx: -1.5 - Math.random(), vy: Math.random() - 0.5, t: 0.7, c: '#ffc21a' })
    sparks = sparks.filter((f) => { f.x += f.vx * k; f.y += f.vy * k; f.vy += 0.08 * k; f.t -= 0.03 * k; dot(g, f.t > 0.6 ? '#fff' : f.c, f.x, f.y, 2, 2); return f.t > 0 })
    if (stun < 0 || Math.floor(t / 60) % 2) electrician(g, X, GROUND - 26 - y, y > 0 || still ? 0 : Math.floor(t / 85))
  }

  const loop = (t: number) => { const dt = Math.min(t - last, 60); last = t; draw(t, dt); raf = requestAnimationFrame(loop) }
  const ro = new ResizeObserver(fit)
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting
    cancelAnimationFrame(raf)
    if (seen && !still) raf = requestAnimationFrame(loop)
  })
  ro.observe(canvas); io.observe(canvas)
  canvas.addEventListener('pointerdown', jump); addEventListener('keydown', key)
  return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); canvas.removeEventListener('pointerdown', jump); removeEventListener('keydown', key) }
}

/** Formas soltas no fundo da abertura, que fogem do ponteiro. */
export function mountConfetti(canvas: HTMLCanvasElement): () => void {
  const g = canvas.getContext('2d')!, still = calm()
  const shapes = Array.from({ length: 30 }, (_, i) => ({ x: Math.random(), y: Math.random(), r: 6 + Math.random() * 11, a: Math.random() * 6, spin: (Math.random() - 0.5) * 0.9, up: 0.008 + Math.random() * 0.022, c: [...COLORS, '#9b4dff', '#1fe0e0'][i % 6], n: [0, 3, 4, 6, 99][i % 5], ox: 0, oy: 0 }))
  let mx = -999, my = -999, raf = 0, last = 0
  const point = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top }
  const draw = (t: number) => {
    const dt = Math.min(t - last, 60) / 1000; last = t
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    g.clearRect(0, 0, w, h); g.lineWidth = 3
    for (const f of shapes) {
      if (!still) { f.y = (f.y - f.up * dt + 1.1) % 1.1; f.a += f.spin * dt }
      const x = f.x * w + (still ? 0 : Math.sin(t / 2000 + f.x * 20) * 18), y = f.y * h, dx = x + f.ox - mx, dy = y + f.oy - my, d = Math.hypot(dx, dy)
      if (d < 130 && !still) { f.ox += (dx / (d || 1)) * 4; f.oy += (dy / (d || 1)) * 4 }
      f.ox *= 0.94; f.oy *= 0.94
      g.save(); g.translate(x + f.ox, y + f.oy); g.rotate(f.a); g.strokeStyle = g.fillStyle = f.c; g.beginPath()
      if (f.n === 0) { g.arc(0, 0, f.r * 0.35, 0, 7); g.fill() }
      else if (f.n === 99) { g.moveTo(-f.r, 0); g.lineTo(-f.r / 3, -f.r / 2); g.lineTo(f.r / 3, f.r / 2); g.lineTo(f.r, 0); g.stroke() }
      else { for (let i = 0; i < f.n; i++) { const a = (i / f.n) * 6.283; g.lineTo(Math.cos(a) * f.r * 0.8, Math.sin(a) * f.r * 0.8) } g.closePath(); g.stroke() }
      g.restore()
    }
    if (!still) raf = requestAnimationFrame(draw)
  }
  raf = requestAnimationFrame(draw); addEventListener('pointermove', point)
  return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', point) }
}
