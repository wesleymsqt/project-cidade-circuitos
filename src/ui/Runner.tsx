import { useEffect, useRef } from 'react'
import { calm, electrician } from './cityRun'

/** O eletricista atravessa a rua quando o prédio acende. */
export function Runner() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (calm()) return
    const g = ref.current!.getContext('2d')!
    let f = 0
    const id = setInterval(() => { g.clearRect(0, 0, 24, 26); electrician(g, 0, 0, f++) }, 85)
    return () => clearInterval(id)
  }, [])
  return <canvas ref={ref} className="runner" width="24" height="26" aria-hidden="true" />
}
