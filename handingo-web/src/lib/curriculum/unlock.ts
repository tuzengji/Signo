/* 森林之路是一条线：前面的单元都通关了，才开下一个。
 * 「通关」是学完这个单元的所有关卡，或者通过它的综合复习考验。 */

export type TrackUnit = {
  id: string
  /** 所有关卡都学完了，或者通过了综合复习考验 */
  completed: boolean
  /** 已经学过其中至少一关 */
  started: boolean
}

/** 一条线上（按顺序排好）还锁着的单元。
 * 第一个没通关的单元是「正在学的」，它后面的都锁着；
 * 例外是已经学过一部分的单元保持开着，这条规则上线之前的进度不作废。 */
export function lockedUnitIds(track: TrackUnit[]): string[] {
  const current = track.findIndex((unit) => !unit.completed)
  if (current === -1) return []
  return track.filter((unit, index) => index > current && !unit.completed && !unit.started).map((unit) => unit.id)
}
