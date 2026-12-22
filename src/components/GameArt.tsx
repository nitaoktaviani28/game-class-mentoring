import type React from 'react'
import type { GameType } from '../lib/types'

const INK = '#18181B', BRAND = '#10B981', BRAND_BG = '#D1F5E0', OK = '#2E8B57', WARN = '#D9822B', GRAPE = '#7B5BC4'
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

function Cluster() {
  return (
    <>
      {/* Control Plane box */}
      <rect x="14" y="12" width="100" height="116" rx="8" fill="#fff" stroke={BRAND} strokeWidth="2" />
      <text x="64" y="28" textAnchor="middle" fontSize="7" fontWeight="700" fill={BRAND}>Control Plane</text>
      {['api-server', 'etcd', 'scheduler', 'ctrl-mgr'].map((t, i) => (
        <g key={t}><rect x={22 + (i % 2) * 44} y={36 + Math.floor(i / 2) * 28} width="40" height="22" rx="4" fill={BRAND_BG} stroke={BRAND} strokeWidth="1.5" /><text x={42 + (i % 2) * 44} y={50 + Math.floor(i / 2) * 28} textAnchor="middle" fontSize="5.5" fill={INK}>{t}</text></g>
      ))}
      {/* Worker Node box */}
      <rect x="130" y="12" width="96" height="116" rx="8" fill="#fff" stroke={GRAPE} strokeWidth="2" />
      <text x="178" y="28" textAnchor="middle" fontSize="7" fontWeight="700" fill={GRAPE}>Worker Node</text>
      {['kubelet', 'kube-proxy', 'runtime'].map((t, i) => (
        <g key={t}><rect x={140} y={36 + i * 28} width="76" height="22" rx="4" fill="#F4F0FB" stroke={GRAPE} strokeWidth="1.5" /><text x={178} y={50 + i * 28} textAnchor="middle" fontSize="6" fill={INK}>{t}</text></g>
      ))}
      {/* Arrow connecting */}
      <path d="M114 70h16" stroke={INK} strokeWidth="2" strokeDasharray="3 3" markerEnd="url(#arr)" />
      <defs><marker id="arr" viewBox="0 0 6 6" refX="6" refY="3" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0l6 3-6 3z" fill={INK} /></marker></defs>
    </>
  )
}

function Yaml() {
  const lines = ['apiVersion: v1', 'kind: Service', 'metadata:', '  name: web']
  return (
    <>
      <rect x="30" y="14" width="180" height="112" rx="8" fill="#1e293b" />
      {lines.map((l, i) => (
        <g key={i}>
          <text x="42" y={38 + i * 22} fontSize="7" fill="#64748b" fontFamily="monospace">{i + 1}</text>
          <text x="58" y={38 + i * 22} fontSize="8" fill={l.startsWith(' ') ? '#93c5fd' : l.includes(':') && !l.startsWith(' ') ? '#fbbf24' : '#e2e8f0'} fontFamily="monospace">{l}</text>
        </g>
      ))}
      <g transform="translate(178,30)">
        <rect width="24" height="12" rx="3" fill={BRAND} /><text x="12" y="9" textAnchor="middle" fontSize="6" fill="#fff" fontWeight="700">↕</text>
      </g>
    </>
  )
}

const ART: Record<GameType, { bg: string; el: () => React.ReactElement }> = {
  memory_match: { bg: '#EEFBF4', el: Memory },
  whats_missing: { bg: '#F4F0FB', el: Missing },
  odd_one_out: { bg: '#FFF4E8', el: Odd },
  bingo: { bg: '#EEF7F1', el: Bingo },
  scenario_cards: { bg: '#F1F0EC', el: Scenario },
  cluster_builder: { bg: '#EEF4FF', el: Cluster },
  yaml_builder: { bg: '#1e293b', el: Yaml },
}

export function GameArt({ type, className = '' }: { type: GameType; className?: string }) {
  const { bg, el: Art } = ART[type]
  return (
    <svg viewBox="0 0 240 140" className={className} style={{ background: bg }} role="img" aria-label="" preserveAspectRatio="xMidYMid slice">
      <Art />
    </svg>
  )
}
