/* 手感：答题时的声音和震动。只在浏览器里调用。
 *
 * 这是一个学手语的地方，很多使用者听不见声音，所以每一种反馈都先做成看得见的（颜色、位移、数字跳动），
 * 声音和震动只是再加一层。声音用 Web Audio 现场合成，不带音频文件；可以在「个人」页关掉。 */

const KEY = 'handingo.sound'
export const SOUND_EVENT = 'handingo:sound'

export function soundEnabled(): boolean {
  if (typeof window === 'undefined') return false
  try { return window.localStorage.getItem(KEY) !== 'off' } catch { return true }
}

export function setSoundEnabled(on: boolean) {
  try { window.localStorage.setItem(KEY, on ? 'on' : 'off') } catch {}
  window.dispatchEvent(new Event(SOUND_EVENT))
}

let context: AudioContext | null = null

function audio(): AudioContext | null {
  if (!soundEnabled()) return null
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  try {
    context ??= new Ctor()
    if (context.state === 'suspended') void context.resume()
    return context
  } catch { return null }
}

type Voice = { type?: OscillatorType; peak?: number; glideTo?: number }

/** 一个音：很快起来，慢慢收掉。start 和 duration 的单位是秒。 */
function note(c: AudioContext, frequency: number, start: number, duration: number, { type = 'triangle', peak = 0.13, glideTo }: Voice = {}) {
  const at = c.currentTime + start
  const oscillator = c.createOscillator()
  const gain = c.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, at)
  if (glideTo) oscillator.frequency.exponentialRampToValueAtTime(glideTo, at + duration)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  oscillator.connect(gain).connect(c.destination)
  oscillator.start(at)
  oscillator.stop(at + duration + 0.03)
}

const up = (semitones: number) => 2 ** (semitones / 12)

function buzz(pattern: number | number[]) {
  if (!soundEnabled()) return
  try { navigator.vibrate?.(pattern) } catch {}
}

export const feel = {
  /** 答对：两个上行的音。连对越多，音越高。 */
  correct(combo = 1) {
    buzz(14)
    const c = audio()
    if (!c) return
    const base = 659.25 * up(Math.min(Math.max(combo, 1) - 1, 7))
    note(c, base, 0, 0.12)
    note(c, base * 1.5, 0.09, 0.24)
  },
  /** 答错：两个往下滑的低音，不刺耳。 */
  wrong() {
    buzz([28, 50, 28])
    const c = audio()
    if (!c) return
    note(c, 220, 0, 0.16, { type: 'sine', glideTo: 170, peak: 0.16 })
    note(c, 165, 0.14, 0.26, { type: 'sine', glideTo: 124, peak: 0.16 })
  },
  /** 结算时星星一颗一颗落下。 */
  star(index: number) {
    const c = audio()
    if (c) note(c, 783.99 * up(index * 4), 0, 0.16, { peak: 0.1 })
  },
  /** 通关：一串上行的和弦。 */
  finish() {
    buzz([18, 40, 18, 40, 60])
    const c = audio()
    if (!c) return
    ;[523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => note(c, frequency, i * 0.1, i === 3 ? 0.5 : 0.18))
  },
  /** 升级：比通关再高一层。 */
  levelUp() {
    buzz([20, 30, 20, 30, 20, 30, 90])
    const c = audio()
    if (!c) return
    ;[659.25, 783.99, 987.77, 1318.5, 1567.98].forEach((frequency, i) => note(c, frequency, i * 0.09, i === 4 ? 0.6 : 0.16, { peak: 0.11 }))
  },
  /** 倒计时的每一下；最后一下更高。 */
  count(last = false) {
    const c = audio()
    if (c) note(c, last ? 1046.5 : 523.25, 0, last ? 0.3 : 0.1, { type: 'square', peak: 0.05 })
  },
}
