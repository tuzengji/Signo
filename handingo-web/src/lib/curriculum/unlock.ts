/* 学习路线上哪些单元开着。
 * 一开始开着前 5 个。每通关一个单元（学完所有关卡，或者通过它的综合复习考验）得一个「开放名额」，
 * 可以自己挑一个锁着的单元打开。综合复习考验不上锁，锁着的单元也可以直接去考，通过就算通关。 */

export const INITIAL_OPEN = 5

export type TrackUnit = {
  id: string
  /** 所有关卡都学完了，或者通过了综合复习考验 */
  completed: boolean
  /** 已经学过其中至少一关 */
  started: boolean
  /** 这位同学用名额挑开的 */
  chosen: boolean
}

export type TrackAccess = {
  /** 还锁着的单元 */
  locked: string[]
  /** 现在手里还有几个名额可以用 */
  credits: number
}

/** 一条线上（按顺序排好）的开放情况。
 * 开着的：前 5 个、通关了的、挑开的，以及已经学过一部分的（早先规则下留下的进度不作废）。
 * 名额：通关几个就得几个，挑开一个用掉一个；没有锁着的单元时名额没有用处，记 0。 */
export function trackAccess(track: TrackUnit[]): TrackAccess {
  const locked = track.filter((unit, index) => index >= INITIAL_OPEN && !unit.completed && !unit.started && !unit.chosen).map((unit) => unit.id)
  const earned = track.filter((unit) => unit.completed).length
  const spent = track.filter((unit) => unit.chosen).length
  return { locked, credits: Math.max(0, Math.min(locked.length, earned - spent)) }
}
