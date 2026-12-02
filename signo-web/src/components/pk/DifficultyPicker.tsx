'use client'
import { PK_DIFFICULTIES, type PkDifficulty } from '@/lib/pk/difficulty'
import { Riso, type RisoName } from '@/components/ui/Riso'

export const DIFFICULTY_ICON: Record<PkDifficulty, RisoName> = { seedling: 'sprout', leaf: 'leaf', branch: 'twig', tree: 'tree' }

export function DifficultyPicker({ value, onChange }: { value: PkDifficulty; onChange: (value: PkDifficulty) => void }) {
  return <fieldset className="fieldset">
    <legend className="legend">选一个合适的难度</legend>
    <div className="options options--2">
      {PK_DIFFICULTIES.map((item) => <button key={item.key} type="button" aria-pressed={value === item.key}
        data-testid={`pk-difficulty-${item.key}`} onClick={() => onChange(item.key)} className="option">
        <span className="option-top"><Riso name={DIFFICULTY_ICON[item.key]} size={34} /><span className="small muted">第 <span className="num">{item.level}</span> 档</span></span>
        <span className="option-title">{item.label}</span>
        <span className="option-note">{item.description}</span>
        <span className="option-eg">{item.examples}</span>
      </button>)}
    </div>
  </fieldset>
}
