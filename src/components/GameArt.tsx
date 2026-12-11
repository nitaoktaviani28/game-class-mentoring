import type React from 'react'
import type { GameType } from '../lib/types'

const INK = '#18181B', BRAND = '#1D63ED', BRAND_BG = '#DCE8FF', OK = '#2E8B57', WARN = '#D9822B', GRAPE = '#7B5BC4'
const Mark = ({ x, y }: { x: number; y: number }) => (
  <path transform={`translate(${x} ${y})`} d="M0 6h5v5H0zm6 0h5v5H6zm6 0h5v5h-5zM6 0h5v5H6zm6 0h5v5h-5z" fill="#fff" opacity=".75" />
)

function Memory() {
  const back = (x: number, y: number) => (<g key={`${x}${y}`}><rect x={x} y={y} width="56" height="40" rx="7" fill={INK} /><Mark x={x + 19.5} y={y + 14} /></g>)
  const face = (x: number, y: number, label: string, tone: 'brand' | 'ok', kind: string) => (
    <g key={label}>
      <rect x={x} y={y} width="56" height="40" rx="7" fill={tone === 'ok' ? '#EEF7F1' : '#fff'} stroke={tone === 'ok' ? OK : BRAND} strokeWidth="2" />
      <text x={x + 28} y={y + 15} textAnchor="middle" fontSize="6" fill="#8A8A93" letterSpacing=".6">{kind}</text>
      <text x={x + 28} y={y + 28} textAnchor="middle" fontSize="10" fontWeight="600" fill={INK}>{label}</text>
    </g>
  )
  return (
    <>
      {back(26, 22)}{face(92, 22, 'Volume', 'brand', 'ISTILAH')}{back(158, 22)}
      {face(26, 76, 'Memori', 'ok', 'ARTI')}{back(92, 76)}{face(158, 76, 'Image', 'ok', 'ISTILAH')}
      <circle cx="214" cy="76" r="9" fill={OK} /><path d="M210 76l3 3 5-6" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  )
}

function Missing() {
  const xs = [10, 56, 102, 148, 194]
  return (
    <>
      {xs.map((x, i) => i === 2 ? (
        <g key={x}>
          <rect x={x} y="46" width="36" height="44" rx="7" fill="#fff" stroke={BRAND} strokeWidth="2" strokeDasharray="4 4" />
          <text x={x + 18} y="75" textAnchor="middle" fontSize="22" fontWeight="700" fill={BRAND}>?</text>
        </g>
      ) : (
        <g key={x}>
          <rect x={x} y="46" width="36" height="44" rx="7" fill="#fff" stroke={INK} strokeWidth="2" />
          <rect x={x + 8} y="60" width="20" height="3" rx="1.5" fill={INK} opacity=".7" />
          <rect x={x + 8} y="68" width="14" height="3" rx="1.5" fill={INK} opacity=".3" />
        </g>
      ))}
      <path d="M120 100v10m-5-5l5 5 5-5" stroke={BRAND} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  )
}

function Odd() {
  return (
    <>
      {[40, 96, 152].map((x) => (
        <g key={x}><circle cx={x} cy="78" r="20" fill="#fff" stroke={INK} strokeWidth="2" /><rect x={x - 8} y="72" width="16" height="12" rx="2.5" fill={BRAND_BG} stroke={BRAND} strokeWidth="1.5" /></g>
      ))}
      <g>
        <circle cx="208" cy="58" r="22" fill="#FFF4E8" stroke={WARN} strokeWidth="2.5" />
        <path d="M200 50l16 16m0-16l-16 16" stroke={WARN} strokeWidth="3" strokeLinecap="round" />
      </g>
    </>
  )
}

function Bingo() {
  const marked = new Set([0, 4, 5, 8])
  return (
    <>
      {Array.from({ length: 9 }, (_, i) => {
        const x = 63 + (i % 3) * 40, y = 13 + Math.floor(i / 3) * 40
        return (
          <g key={i}>
            <rect x={x} y={y} width="34" height="34" rx="6" fill={marked.has(i) ? BRAND : '#fff'} stroke={marked.has(i) ? BRAND : INK} strokeWidth="2" />
            {marked.has(i)
              ? <path d={`M${x + 10} ${y + 17}l5 5 9-10`} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              : <rect x={x + 9} y={y + 15} width="16" height="3" rx="1.5" fill={INK} opacity=".25" />}
          </g>
        )
      })}
    </>
  )
}

function Scenario() {
  return (
    <>
      <g transform="rotate(-8 110 72)"><rect x="58" y="22" width="110" height="94" rx="9" fill="#F4F0FB" stroke={GRAPE} strokeWidth="2" /></g>
      <g transform="rotate(4 130 72)">
        <rect x="76" y="20" width="118" height="100" rx="9" fill="#fff" stroke={INK} strokeWidth="2" />
        <rect x="88" y="32" width="60" height="4" rx="2" fill={INK} />
        <rect x="88" y="42" width="84" height="4" rx="2" fill={INK} opacity=".3" />
        <rect x="88" y="62" width="94" height="14" rx="5" fill="#fff" stroke={INK} strokeOpacity=".3" strokeWidth="1.5" />
        <rect x="88" y="82" width="94" height="14" rx="5" fill={BRAND_BG} stroke={BRAND} strokeWidth="2" />
        <circle cx="98" cy="89" r="3" fill={BRAND} />
        <rect x="88" y="102" width="94" height="10" rx="5" fill="#fff" stroke={INK} strokeOpacity=".3" strokeWidth="1.5" />
      </g>
    </>
  )
}

const ART: Record<GameType, { bg: string; el: () => React.ReactElement }> = {
  memory_match: { bg: '#EEF4FF', el: Memory },
  whats_missing: { bg: '#F4F0FB', el: Missing },
  odd_one_out: { bg: '#FFF4E8', el: Odd },
  bingo: { bg: '#EEF7F1', el: Bingo },
  scenario_cards: { bg: '#F1F0EC', el: Scenario },
}

export function GameArt({ type, className = '' }: { type: GameType; className?: string }) {
  const { bg, el: Art } = ART[type]
  return (
    <svg viewBox="0 0 240 140" className={className} style={{ background: bg }} role="img" aria-label="" preserveAspectRatio="xMidYMid slice">
      <Art />
    </svg>
  )
}
