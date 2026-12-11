import { LEVELS, LEVEL_IDS } from '../lib/levels'
import type { MemoryDifficulty } from '../lib/types'

export function LevelPicker({ value, onChange, hints }: { value: MemoryDifficulty; onChange: (v: MemoryDifficulty) => void; hints: Record<MemoryDifficulty, string> }) {
  return (
    <div>
      <div className="label mb-2">Pilih level</div>
      <div className="grid sm:grid-cols-2 gap-2" role="radiogroup" aria-label="Pilih level">
        {LEVEL_IDS.map((id) => (
          <button key={id} type="button" role="radio" aria-checked={value === id} onClick={() => onChange(id)}
            className={`rounded-lg border px-4 py-3 text-left transition-colors ${value === id ? 'border-brand-500 bg-brand-50' : 'border-line-strong bg-white hover:border-ink-mute'}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">{LEVELS[id].label}</span>
              <span className="text-xs text-ink-mute">{hints[id]}</span>
            </div>
            <div className="mt-1 text-xs text-ink-soft">{LEVELS[id].topics}</div>
          </button>
        ))}
      </div>
    </div>
  )
}
