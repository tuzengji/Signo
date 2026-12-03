'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Riso } from '@/components/ui/Riso'
import { cn } from '@/lib/utils'

export type SelectOption = { value: string; label: string; note?: string }

/* 下拉选择。不用系统原生的 <select>（它的候选菜单是系统的灰色样式，和页面不搭），
 * 自己画一块按钮和一张候选卡片。放在表单里时靠一个隐藏的 input 提交值。
 * 键盘：上下键移动，回车或空格选中，Esc 收起，Home、End 跳到头尾。 */
export function Select({ name, options, defaultValue = '', labelledBy, label, onChange, submitOnChange = false, testId, className }: {
  name?: string
  options: SelectOption[]
  defaultValue?: string
  /** 字段标题那个元素的 id */
  labelledBy?: string
  /** 没有看得见的标题时，读屏用的名字 */
  label?: string
  /** 选完就提交所在的表单（筛选用，省一次点按） */
  submitOnChange?: boolean
  onChange?: (value: string) => void
  testId?: string
  className?: string
}) {
  const id = useId()
  const [value, setValue] = useState(defaultValue)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [up, setUp] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const hidden = useRef<HTMLInputElement>(null)
  const picked = Math.max(0, options.findIndex((option) => option.value === value))

  function show() {
    const box = root.current?.getBoundingClientRect()
    if (box) {
      const want = Math.min(340, options.length * 46 + 16)
      setUp(window.innerHeight - box.bottom < want + 12 && box.top > window.innerHeight - box.bottom)
    }
    setActive(picked)
    setOpen(true)
  }

  function choose(index: number) {
    const option = options[index]
    if (!option) return
    setValue(option.value)
    setOpen(false)
    if (option.value === value) return
    onChange?.(option.value)
    if (submitOnChange && hidden.current) {
      // 这一下就要提交：不等重新渲染，先把值写进隐藏的 input
      hidden.current.value = option.value
      hidden.current.form?.requestSubmit()
    }
  }

  // 点到别处就收起
  useEffect(() => {
    if (!open) return
    const away = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  // 当前这一项始终在卡片里看得见
  useEffect(() => {
    if (open) list.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Tab') { setOpen(false); return }
    if (event.key === 'Escape') {
      if (open) { event.preventDefault(); event.stopPropagation(); setOpen(false) }
      return
    }
    const move = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    if (move) {
      event.preventDefault()
      if (!open) show()
      else setActive((index) => Math.max(0, Math.min(options.length - 1, index + move)))
    } else if (event.key === 'Home' || event.key === 'End') {
      if (!open) return
      event.preventDefault()
      setActive(event.key === 'Home' ? 0 : options.length - 1)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (open) choose(active)
      else show()
    }
  }

  return (
    <div ref={root} className={cn('pick', open && 'is-open', up && 'is-up', className)}>
      {name && <input ref={hidden} type="hidden" name={name} value={value} />}
      <button
        type="button"
        id={`${id}-button`}
        className="select pick-button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-labelledby={labelledBy ? `${labelledBy} ${id}-button` : undefined}
        aria-label={!labelledBy && label ? `${label}：${options[picked]?.label ?? ''}` : undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        data-testid={testId}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
      >
        <span className="pick-value">{options[picked]?.label}</span>
        <Riso name="chevronDown" size={18} plain className="pick-caret" />
      </button>
      {open && (
        <ul ref={list} id={`${id}-list`} role="listbox" aria-labelledby={labelledBy} aria-label={labelledBy ? undefined : label} className="pick-menu">
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === picked}
              data-active={index === active}
              className="pick-option"
              onPointerMove={() => setActive(index)}
              // 在按下时就拦住，免得按钮失去焦点
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
            >
              <span className="pick-label">{option.label}</span>
              {option.note && <span className="pick-note num">{option.note}</span>}
              {index === picked && <Riso name="check" size={18} plain className="pick-check" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
