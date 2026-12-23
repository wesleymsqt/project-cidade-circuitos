import { calm } from './cityRun'

/** Miniaturas animadas das fases, em 96x64. Cada uma encena a situação da fase. */
type G = CanvasRenderingContext2D
type Scene = (r: (c: string, x: number, y: number, w: number, h: number) => void, t: number, text: (s: string, x: number, y: number, size: number, c: string) => void) => void
const P = '#ff2e88', V = '#8fe02a', B = '#1e9bff', Y = '#ffc21a', C = '#1fe0e0', N = '#0a0a2a', W = '#ffffff'
/** Percorre combinações de chaves ao longo do tempo. */
const bits = (t: number, n: number, speed = 0.9) => { const v = Math.floor(t * speed) % 2 ** n; return Array.from({ length: n }, (_, i) => (v >> (n - 1 - i)) & 1) }
type R = Parameters<Scene>[0]
const bulb = (r: R, x: number, y: number, on: unknown) => { r(on ? Y : '#454b74', x, y, 10, 9); r(on ? '#fff3c4' : '#5a608c', x + 2, y + 2, 3, 3); r('#8a8fb8', x + 3, y + 9, 4, 3) }
const toggle = (r: R, x: number, y: number, on: unknown) => { r(W, x, y, 9, 14); r(N, x + 2, y + 2, 5, 10); r(on ? Y : '#6d73a8', x + 2, on ? y + 2 : y + 7, 5, 5) }

export const SCENES: Record<string, Scene> = {
  portaria: (r, t) => { const [a] = bits(t, 1); r(a ? '#5c1440' : '#24103a', 0, 0, 96, 64); r('#7c1f57', 26, 14, 44, 50); r(N, 40, 32, 16, 32); r(a ? Y : '#3b2050', 42, 34, 12, 30); bulb(r, 43, 18, a); toggle(r, 78, 38, a) },
  poste: (r, t) => { const s = (Math.sin(t * 0.8) + 1) / 2, day = s > 0.45; r(day ? '#1f6fb5' : '#120f3d', 0, 0, 96, 64); r(Y, 16, 52 - s * 44, 14, 14); r('#0c3b22', 0, 56, 96, 8); r('#8a8fb8', 64, 18, 3, 40); r('#8a8fb8', 54, 16, 13, 3); if (!day) { r('#4a4030', 44, 24, 19, 32); r('#8a7434', 48, 24, 11, 32) } r(day ? '#454b74' : Y, 52, 19, 10, 5) },
  cofre: (r, t) => { const [a, b] = bits(t, 2), o = a && b; r('#3b2a06', 0, 0, 96, 64); r('#8a8fb8', 20, 8, 56, 48); r(o ? Y : '#4a4f7d', 25, 13, 46, 38); ;[a, b].forEach((v, i) => { r(N, 32 + i * 20, 26, 12, 12); r(v ? V : P, v ? 37 + i * 20 : 34 + i * 20, v ? 28 : 31, v ? 2 : 8, v ? 8 : 2) }) },
  campainha: (r, t) => { const [a, b] = bits(t, 2); r('#0b3a20', 0, 0, 96, 64); r(a || b ? '#4a7d1c' : '#1d5230', 24, 18, 48, 46); r(P, 20, 12, 56, 6); ;[a, b].forEach((v, i) => { const x = i ? 58 : 28; r(N, x, 40, 10, 24); r(v ? Y : '#6d73a8', x + 3, 34, 4, 4); if (v) for (let k = 0; k < 3; k++) r(Y, i ? 78 + k * 5 : 14 - k * 5, 34 - k * 2, 2, 5 + k * 4) }); bulb(r, 43, 22, a || b) },
  elevador: (r, t) => { r('#1b1250', 0, 0, 96, 64); r('#30207c', 28, 4, 40, 60); for (let i = 0; i < 4; i++) { r('#4a35ad', 28, 4 + i * 15, 40, 1); r(Y, 32, 9 + i * 15, 5, 6); r(Y, 59, 9 + i * 15, 5, 6) } const y = 27 + Math.sin(t * 1.1) * 22; r('#0a0626', 42, 4, 12, 60); r(V, 47, 4, 2, y); r(V, 43, y, 10, 13); r('#0a0626', 46, y + 4, 4, 9) },
  chuveiros: (r, t) => { const s = bits(t, 2), on = !(s[0] && s[1]); r(on ? '#0f4a6e' : '#0b1238', 0, 0, 96, 64); s.forEach((v, i) => { const x = 12 + i * 54; r(W, x, 12, 18, 4); r(W, x + 8, 4, 2, 8); if (v) for (let k = 0; k < 9; k++) r(C, x + 1 + (k % 3) * 7, 18 + ((t * 40 + k * 13) % 42), 2, 5) }); bulb(r, 43, 8, on) },
  vigia: (r, t) => { const s = bits(t, 2), ok = !s[0] && !s[1]; r(ok ? '#3a2c5e' : '#1a0d2e', 0, 0, 96, 64); s.forEach((v, i) => { r('#8a8fb8', 8 + i * 70, 20, 10, 10); r(v && t * 6 % 2 > 1 ? W : v ? P : '#3f2030', 10 + i * 70, 22, 6, 6) }); r('#ffd9b8', 40, 30, 14, 12); r(B, 38, 26, 18, 5); r(B, 36, 42, 22, 22); if (ok) { r(N, 43, 36, 3, 1); r(N, 49, 36, 3, 1); const z = (t * 8) % 14; r(W, 58 + z / 2, 24 - z, 5, 1); r(W, 60 + z / 2, 26 - z, 2, 1); r(W, 58 + z / 2, 28 - z, 5, 1) } else { r(N, 43, 34, 3, 4); r(N, 49, 34, 3, 4) } },
  farmacia: (r, t) => { const [a, b, c] = bits(t, 3), on = (a || b) && c, f = on && t * 6 % 2 > 1; r(f ? '#7a1030' : '#0c3a2c', 0, 0, 96, 64); r('#dfeef0', 14, 24, 68, 40); r(V, 45, 3, 6, 18); r(V, 39, 9, 18, 6); r(a ? N : B, 22, 38, 14, 26); r(b ? N : B, 52, 34, 22, 14); r(c ? P : '#8a8fb8', 78, 14, 8, 8) },
  escada: (r, t) => { const [on] = bits(t, 1); r(on ? '#1c3f8f' : '#0b1238', 0, 0, 96, 64); for (let i = 0; i < 8; i++) r(on ? '#58b8ff' : '#25408a', 8 + i * 10, 56 - i * 6, 90 - i * 10, 8 + i * 6); bulb(r, 43, 4, on); const s = Math.floor((t * 1.6) % 8); r(P, 11 + s * 10, 46 - s * 6, 5, 10) },
  gemeos: (r, t) => { const s = bits(t, 2), on = s[0] === s[1]; r('#14285c', 0, 0, 96, 64); s.forEach((v, i) => { const x = 8 + i * 52; r(i ? B : P, x, 26, 28, 38); r(i ? '#0f5590' : '#8f1450', x - 3, 21, 34, 5); r(v ? Y : N, x + 8, 34, 12, 12); if (v) { r('#5a3216', x + 12, 38, 4, 3); r('#5a3216', x + 10, 41, 8, 5) } }); bulb(r, 43, 10, on); if (on) { r(Y, 42, 44, 12, 3); r(Y, 42, 50, 12, 3) } },
  votacao: (r, t) => { const s = bits(t, 3), n = s[0] + s[1] + s[2]; r('#04304a', 0, 0, 96, 64); s.forEach((v, i) => { r(v ? V : '#ff4566', 14 + i * 25, 14, 18, 18); r('#04304a', 18 + i * 25, v ? 22 : 18, 10, 4) }); r('#0c5b80', 14, 44, 68, 8); r(n > 1 ? V : '#ff4566', 14, 44, (68 * n) / 3, 8) },
  radio: (r, t) => { r('#2a0b45', 0, 0, 96, 64); r(P, 22, 24, 52, 30); r('#5c0f4c', 28, 30, 18, 18); r(Y, 32, 34, 10, 10); for (let i = 0; i < 5; i++) { const h = 3 + Math.abs(Math.sin(t * 4 + i * 1.3)) * 14; r(C, 51 + i * 4, 48 - h, 3, h) } for (let i = 0; i < 3; i++) { const q = (t * 12 + i * 9) % 27, c = `rgba(255,194,26,${1 - q / 27})`; r(c, 47 - q, 17 - q / 2, 2, 2); r(c, 47 + q, 17 - q / 2, 2, 2) } },
  'meio-somador': (r, t, x) => { const [a, b] = bits(t, 2); r('#4a2405', 0, 0, 96, 64); x(`${a}+${b}`, 48, 30, 24, W); x((a + b).toString(2).padStart(2, '0'), 48, 56, 24, Y) },
  somador: (r, t) => { const s = bits(t, 3); r('#4d1540', 0, 0, 96, 64); s.forEach((v, i) => r(v ? [P, Y, C][i] : '#7a3568', 12 + i * 26, 8, 20, 14)); let n = 0; s.forEach((v, i) => { if (v) r([P, Y, C][i], 38, 52 - n++ * 9, 20, 8) }); r(W, 30, 60, 36, 2) },
  'dois-digitos': (r, t, x) => { const n = Math.floor(t * 2) % 7; r('#3b1a02', 0, 0, 96, 64); x(String(n), 48, 34, 32, Y); for (let i = 0; i < 3; i++) r((n >> (2 - i)) & 1 ? '#ffe45c' : '#6b3a10', 26 + i * 16, 44, 12, 12) },
  central: (r, t) => { r('#071f3d', 0, 0, 96, 64); for (let i = 0; i < 5; i++) { const y = 10 + i * 10, q = (t * 30 + i * 17) % 30; r('#14507f', 0, y, 96, 2); r('#14507f', 24 + i * 11, 0, 2, 64); r(C, q, y, 5, 2); r(Y, 66 + q, y, 5, 2) } r('#2a2f7a', 28, 12, 40, 40); r(N, 32, 16, 32, 32); const k = Math.floor(t * 2) % 4; for (let i = 0; i < 4; i++) r(i === k ? [P, V, B, Y][i] : '#30357d', 35 + (i % 2) * 14, 19 + (i >> 1) * 14, 12, 12) },
}

export function mountScenes(root: HTMLElement): () => void {
  const still = calm()
  const all = [...root.querySelectorAll<HTMLCanvasElement>('canvas[data-scene]')].map((c, i) => ({ c, g: c.getContext('2d')! as G, id: c.dataset.scene!, seen: false, shift: i * 0.37 }))
  const paint = (s: (typeof all)[number], t: number) => SCENES[s.id]?.(
    (c, x, y, w, h) => { s.g.fillStyle = c; s.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }, t,
    (txt, x, y, size, c) => { s.g.font = `700 ${size}px Silkscreen`; s.g.textAlign = 'center'; s.g.fillStyle = c; s.g.fillText(txt, x, y) })
  if (still) { all.forEach((s) => paint(s, 3)); void document.fonts.load('700 24px Silkscreen').then(() => all.forEach((s) => paint(s, 3))); return () => {} }
  const io = new IntersectionObserver((es) => es.forEach((e) => { all.find((s) => s.c === e.target)!.seen = e.isIntersecting }))
  all.forEach((s) => io.observe(s.c))
  let raf = 0, last = 0
  const loop = (t: number) => {
    if (t - last > 40) { last = t; for (const s of all) if (s.seen) paint(s, t / 1000 + s.shift) }
    raf = requestAnimationFrame(loop)
  }
  raf = requestAnimationFrame(loop)
  return () => { cancelAnimationFrame(raf); io.disconnect() }
}
