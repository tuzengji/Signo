import * as React from 'react'
import { cn } from '@/lib/utils'

/* 按钮是两层：纸面一层，颜色一层；颜色从右下露出一点，按下时两层对齐（样式见 globals.css 的 .btn）。 */
type Variant = 'primary' | 'secondary' | 'ghost' | 'ink' | 'heart' | 'danger'
type Size = 'md' | 'lg' | 'sm'

const variants: Record<Variant, string> = {
  primary: 'btn--primary',
  secondary: 'btn--warm',
  ghost: 'btn--quiet',
  ink: '',
  heart: 'btn--heart',
  danger: 'btn--danger',
}
const sizes: Record<Size, string> = { sm: 'btn--sm', md: '', lg: 'btn--lg' }

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cn('btn', variants[variant], sizes[size], className)
}

type ButtonProps = {
  variant?: Variant
  size?: Size
} & React.ButtonHTMLAttributes<HTMLButtonElement>

export function Button({ variant = 'primary', size = 'md', className, children, ...rest }: ButtonProps) {
  return (
    <button {...rest} className={buttonClass(variant, size, className)}>
      {children}
    </button>
  )
}
