// Tema "Ranking de temporada": alterna tons escuros (texto claro) e claros (texto escuro)
const PALETTE = ['#2f6fe0', '#f2d27a', '#1c3f8f', '#b48cff', '#4f8cff', '#e2b955', '#24427f', '#c8d2e8']
const LIGHT = new Set(['#f2d27a', '#b48cff', '#e2b955', '#c8d2e8'])
const textColor = (i: number) => (LIGHT.has(PALETTE[i % PALETTE.length]) ? '#0c1530' : '#ffffff')

interface Props {
  names: string[]
  rotation: number
  durationMs: number
  highlight?: number | null
}

function polar(angleDeg: number, r: number) {
  // 0° = topo, sentido horário
  const a = ((angleDeg - 90) * Math.PI) / 180
  return [Math.cos(a) * r, Math.sin(a) * r]
}

export default function Wheel({ names, rotation, durationMs, highlight }: Props) {
  const n = Math.max(names.length, 1)
  const step = 360 / n
  const R = 100
  const fontSize = n <= 12 ? 7 : n <= 24 ? 5.5 : n <= 40 ? 4.2 : n <= 70 ? 3.2 : 2.5
  const maxChars = n <= 24 ? 14 : n <= 60 ? 11 : 9

  return (
    <div className="wheel-wrap">
      <div className="wheel-pointer" />
      <svg
        className="wheel"
        viewBox="-104 -104 208 208"
        style={{
          transform: `rotate(${rotation}deg)`,
          transition: durationMs ? `transform ${durationMs}ms cubic-bezier(0.12, 0.8, 0.12, 1)` : 'none',
        }}
      >
        <circle r="103.5" fill="#0c1530" stroke="#c9a24a" strokeWidth="1.5" />
        <circle r="101.2" fill="none" stroke="#f2d27a" strokeWidth="1" />
        {Array.from({ length: 24 }, (_, i) => {
          const [x, y] = polar(i * 15, 102.4)
          return <circle key={'rv' + i} cx={x} cy={y} r="0.9" fill="#fff3c4" />
        })}
        {names.length === 0 && <circle r={R} fill="#18264f" />}
        {names.length === 1 && <circle r={R} fill={PALETTE[0]} />}
        {names.length > 1 &&
          names.map((name, i) => {
            const a0 = i * step
            const a1 = (i + 1) * step
            const [x0, y0] = polar(a0, R)
            const [x1, y1] = polar(a1, R)
            const large = step > 180 ? 1 : 0
            const color = PALETTE[i % PALETTE.length]
            const dim = highlight != null && highlight !== i
            return (
              <path
                key={i}
                d={`M0 0 L${x0} ${y0} A${R} ${R} 0 ${large} 1 ${x1} ${y1} Z`}
                fill={color}
                opacity={dim ? 0.35 : 1}
                stroke="#0c1530"
                strokeWidth={n > 60 ? 0.3 : 0.6}
                style={{ transition: 'opacity 300ms' }}
              />
            )
          })}
        {names.map((name, i) => {
          const mid = i * step + step / 2
          const label = name.length > maxChars ? name.slice(0, maxChars - 1) + '…' : name
          return (
            <text
              key={'t' + i}
              transform={`rotate(${mid}) translate(0 ${-R + 6}) rotate(90)`}
              fontSize={fontSize}
              fill={names.length === 1 ? textColor(0) : textColor(i)}
              fontWeight={800}
              textAnchor="start"
              dominantBaseline="central"
              opacity={highlight != null && highlight !== i ? 0.4 : 1}
            >
              {label}
            </text>
          )
        })}
        <circle r="18" fill="#0c1530" stroke="#c9a24a" strokeWidth="1.5" />
        <polygon points="0,-13 11.3,-6.5 11.3,6.5 0,13 -11.3,6.5 -11.3,-6.5" fill="#f2d27a" stroke="#c9a24a" strokeWidth="1" />
        <text fontSize="11" fill="#4a3500" fontFamily="'Russo One', sans-serif" textAnchor="middle" dominantBaseline="central">K</text>
      </svg>
    </div>
  )
}

/** Rotação final para que o ponteiro (topo) pare no meio do segmento `index`. */
export function rotationFor(index: number, count: number, current: number) {
  const step = 360 / count
  const jitter = (Math.random() - 0.5) * step * 0.6
  const target = (360 - (index * step + step / 2 + jitter) + 360) % 360
  const delta = (target - (current % 360) + 360) % 360
  return current + 360 * 6 + delta
}
