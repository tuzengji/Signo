import * as React from 'react'
import { cn } from '@/lib/utils'

/* 按钮是一块有厚度的积木：上面是颜色面，下面露出一道深色的边，按下去沉到底（样式见 globals.css 的 .btn）。
 * primary 金色，是「去做」；good 绿色，用在答对之后；heart 红色，用在答错之后；ink 是白色的次要按钮。 */
type Variant = 'primary' | 'secondary' | 'ghost' | 'ink' | 'heart' | 'danger' | 'good'
type Size = 'md' | 'lg' | 'sm'

const variants: Record<Variant, string> = {
  primary: 'btn--primary',
  secondary: 'btn--warm',
  ghost: 'btn--quiet',
  ink: '',
  heart: 'btn--heart',
  danger: 'btn--danger',
  good: 'btn--good',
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
