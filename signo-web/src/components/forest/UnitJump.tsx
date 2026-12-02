'use client'

import { useEffect } from 'react'

/** 单元折叠着的时候，带着 #unit-… 进来（比如从主题章节页回到首页），要先把那个单元展开再滚过去。 */
export function UnitJump() {
  useEffect(() => {
    function reveal(smooth: boolean) {
      const id = decodeURIComponent(window.location.hash.slice(1))
      if (!id.startsWith('unit-')) return
      const unit = document.getElementById(id)
      if (!(unit instanceof HTMLDetailsElement)) return
      // 放在别的折叠块里的单元（专项词汇练习），连同外层一起展开
      for (let parent = unit.parentElement; parent; parent = parent.parentElement) {
        if (parent instanceof HTMLDetailsElement) parent.open = true
      }
      unit.open = true
      requestAnimationFrame(() => unit.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' }))
    }
    const onHash = () => reveal(true)
    reveal(false)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return null
}
