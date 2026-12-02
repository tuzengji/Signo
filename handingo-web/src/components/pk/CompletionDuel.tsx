'use client'
import { useEffect } from 'react'
import { feel } from '@/lib/feel'
import { Confetti } from '@/components/ui/Confetti'
import { Button } from '@/components/ui/button'
import { Mascot } from '@/components/forest/Mascot'

type Props = {
  reason: 'finished' | 'quit-a' | 'quit-b' | 'timeout' | 'interrupted'
  selfId: string
  aId: string
  bId: string
  scores: Record<string, number>
  winnerId: string | null
  onBack: () => void
  /** 房间还在的话，可以回房间再来一局 */
  onAgain?: () => void
  selfXp?: number
  settlementError?: boolean
}

export function CompletionDuel({
  reason, selfId, aId, bId, scores, winnerId, onBack, onAgain, selfXp, settlementError,
}: Props) {
  const oppId = selfId === aId ? bId : aId
  const self = scores[selfId] ?? 0
  const opp = scores[oppId] ?? 0
  const isWin = winnerId === selfId
  const isDraw = winnerId === null && (reason === 'finished' || reason === 'timeout')
  const oppQuit = (reason === 'quit-a' && selfId !== aId) || (reason === 'quit-b' && selfId !== bId)
  const selfQuit = (reason === 'quit-a' && selfId === aId) || (reason === 'quit-b' && selfId === bId)
  const title = reason === 'interrupted' ? '对局已中断' : selfQuit ? '你已退出'
    : oppQuit ? '对方退出，你获胜'
    : isDraw ? '平局'
    : isWin ? '获胜'
    : '惜败'
  const mascot = isWin || oppQuit ? 'fox' : isDraw ? 'koala' : 'squirrel'
  const won = isWin || oppQuit
  useEffect(() => { if (won) feel.finish() }, [won])
  return (
    <div className="finish" data-testid="duel-finished">
      {won && <Confetti />}
      <Mascot name={mascot} className="h-32 w-32 bob" />
      <h2 className="finish-title">{title}</h2>
      <div className="duel-final">
        <span className="num">{self}</span><span className="duel-colon">:</span><span className="num">{opp}</span>
      </div>
      {reason === 'interrupted' ? <p className="finish-note">服务重启导致对局中断，本场不计入经验。</p> : typeof selfXp !== 'number' ? (
        <p className="finish-note" role="status">{settlementError ? '经验暂未同步，请稍后在最近战绩中查看。' : '奖励结算中…'}</p>
      ) : selfXp > 0 ? (
        <p className="tag tag--leaf pop" style={{ fontSize: 15, padding: '4px 14px' }} data-testid="duel-xp-gain">+{selfXp} XP</p>
      ) : (
        <p className="finish-note">{selfQuit ? '主动弃权，本场不计入经验。' : '今日计奖场次已用完，本场 +0 XP。'}</p>
      )}
      {onAgain && <Button size="lg" onClick={onAgain} className="btn--block" data-testid="duel-again">回房间再来一局</Button>}
      <Button variant="ink" size="lg" onClick={onBack} className="btn--block">回到知识竞赛</Button>
    </div>
  )
}
