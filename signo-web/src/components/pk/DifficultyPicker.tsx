'use client'
import { PK_DIFFICULTIES, type PkDifficulty } from '@/lib/pk/difficulty'
import { cn } from '@/lib/utils'

export function DifficultyPicker({ value, onChange }: { value: PkDifficulty; onChange: (value: PkDifficulty) => void }) {
  return <fieldset>
    <legend className="mb-3 text-[15px] font-medium text-ink">选一个合适的难度</legend>
    <div className="grid grid-cols-2 gap-3">
      {PK_DIFFICULTIES.map((item) => <button key={item.key} type="button" aria-pressed={value === item.key}
        data-testid={`pk-difficulty-${item.key}`} onClick={() => onChange(item.key)}
        className={cn('rounded-2xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-moss', value === item.key ? 'border-moss bg-moss/10 ring-1 ring-moss/25' : 'border-bark/15 bg-cream hover:border-moss/50')}>
        <span className="flex items-center justify-between"><span className="text-2xl" aria-hidden>{item.icon}</span><span className="text-[10px] text-bark/55">第 {item.level} 档</span></span>
        <span className="mt-2 block text-[17px] font-medium text-ink">{item.label}</span>
        <span className="mt-1 block text-[12px] leading-relaxed text-bark/70">{item.description}</span>
        <span className="mt-2 block text-[11px] text-moss">{item.examples}</span>
      </button>)}
    </div>
  </fieldset>
}
