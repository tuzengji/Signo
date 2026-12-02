'use client'

import { appFetch, withBasePath } from '@/lib/basePath'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Mascot } from '@/components/forest/Mascot'
import { Riso, Scribble } from '@/components/ui/Riso'
import { errorText } from '@/lib/errorText'

/* 登录和注册都交给手语分社统一通行证（同域的 /auth/）。
 * 通行证登录以后：已经有手诺进度的直接进去；第一次来的起个昵称；
 * 接入通行证之前用用户名注册过的，可以在这里把旧进度接过来。 */

const APP_NAME = '手诺'
const PROJECT = 'signo'
const SDK_SRC = '/auth/sdk.js'

type PassportSdk = {
  openModal(options: { appName: string; project: string; theme: 'light'; prompt?: string }): Promise<{ user?: unknown } | null>
}

let sdkLoading: Promise<PassportSdk> | null = null

/** 通行证的浏览器 SDK，用到时才加载；登录框的样式由它自己带上。 */
function loadSdk(): Promise<PassportSdk> {
  sdkLoading ??= new Promise<PassportSdk>((resolve, reject) => {
    const ready = () => (window as unknown as { ShouyuAuth?: PassportSdk }).ShouyuAuth
    const loaded = ready()
    if (loaded) { resolve(loaded); return }
    const script = document.createElement('script')
    script.src = SDK_SRC
    script.async = true
    script.onload = () => {
      const sdk = ready()
      if (sdk) resolve(sdk)
      else reject(new Error('passport sdk missing'))
    }
    script.onerror = () => { script.remove(); reject(new Error('passport sdk failed')) }
    document.head.append(script)
  })
  sdkLoading.catch(() => { sdkLoading = null })
  return sdkLoading
}

type Step = 'checking' | 'guest' | 'profile' | 'entering'

export default function LoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('checking')
  const [phone, setPhone] = useState('')
  const [nickname, setNickname] = useState('')
  const [legacy, setLegacy] = useState({ username: '', password: '' })
  const [err, setErr] = useState('')
  const [legacyErr, setLegacyErr] = useState('')
  const [busy, setBusy] = useState<'' | 'passport' | 'profile' | 'legacy'>('')
  const started = useRef(false)

  const goHome = useCallback(() => {
    setStep('entering')
    router.push('/')
    router.refresh()
  }, [router])

  /** 问手诺：带着的通行证能不能直接进去。返回是否已经处理完（成功或已切到下一步）。 */
  const enter = useCallback(async (body: { nickname?: string } = {}): Promise<string | null> => {
    let res: Response
    try {
      res = await appFetch('/api/auth/passport', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
    } catch {
      return '网络没有连上，请再试一次'
    }
    const data = await res.json().catch(() => ({})) as { error?: string; needsProfile?: boolean; phoneMasked?: string }
    if (res.status === 401) { setStep('guest'); return null }
    if (!res.ok) return errorText(data.error, '登录失败，请稍后再试')
    if (data.needsProfile) {
      setPhone(data.phoneMasked ?? '')
      setStep('profile')
      return null
    }
    goHome()
    return null
  }, [goHome])

  useEffect(() => {
    if (started.current) return
    started.current = true
    void enter().then((message) => {
      if (message) { setErr(message); setStep('guest') }
    })
  }, [enter])

  // 先把登录框取回来，点按钮时不用等
  useEffect(() => {
    if (step === 'guest') void loadSdk().catch(() => {})
  }, [step])

  async function openPassport(prompt?: string) {
    if (busy) return
    setErr('')
    setBusy('passport')
    try {
      let sdk: PassportSdk
      try {
        sdk = await loadSdk()
      } catch {
        // 登录框取不回来时，改去通行证的登录页，登录完再回到这里
        const query = new URLSearchParams({ return_to: withBasePath('/login'), app: APP_NAME, project: PROJECT })
        if (prompt) query.set('prompt', prompt)
        window.location.assign(`/auth/?${query}`)
        return
      }
      const result = await sdk.openModal({ appName: APP_NAME, project: PROJECT, theme: 'light', ...(prompt ? { prompt } : {}) })
      if (!result) return
      const message = await enter()
      if (message) setErr(message)
    } finally {
      setBusy('')
    }
  }

  async function submitProfile(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    const name = nickname.trim()
    if (!name) { setErr('先起一个昵称'); return }
    if (name.length > 20) { setErr('昵称最多 20 个字'); return }
    setErr('')
    setBusy('profile')
    const message = await enter({ nickname: name })
    if (message) setErr(message)
    setBusy('')
  }

  async function submitLegacy(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    if (!legacy.username || !legacy.password) { setLegacyErr('请填写原来的用户名和密码'); return }
    setLegacyErr('')
    setBusy('legacy')
    try {
      const res = await appFetch('/api/auth/passport/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(legacy),
      })
      if (res.ok) { goHome(); return }
      const data = await res.json().catch(() => ({})) as { error?: string }
      if (res.status === 401 && data.error === 'passport required') { setStep('guest'); return }
      setLegacyErr(errorText(data.error, '没有接上，请稍后再试'))
    } catch {
      setLegacyErr('网络没有连上，请再试一次')
    } finally {
      setBusy('')
    }
  }

  if (step === 'profile') {
    return (
      <div className="auth">
        <header className="auth-head">
          <Mascot name="ant" className="h-28 w-28 bob" title="小蚂蚁欢迎你" />
          <h1 className="page-title">起个林中名字<Scribble draw /></h1>
          <p className="page-lead">
            {phone ? <>通行证 <span className="num">{phone}</span> 第一次来手诺。</> : '这个通行证第一次来手诺。'}
          </p>
        </header>

        <form onSubmit={submitProfile} className="stack rise-2" noValidate>
          <label className="field">
            <span className="field-label">同伴们会看到的昵称</span>
            <input
              className="input"
              placeholder="昵称，最多 20 个字"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={20}
              autoComplete="nickname"
              data-testid="nickname-input"
            />
          </label>

          {err && <p role="alert" className="notice notice--bad">{err}</p>}

          <Button type="submit" className="btn--block" size="lg" disabled={busy !== ''} data-testid="register-submit">
            {busy === 'profile' ? '正在为你开辟一条小径…' : '进入森林'}
          </Button>
        </form>

        <details className="fold auth-legacy rise-3">
          <summary>以前用用户名注册过手诺？</summary>
          <form onSubmit={submitLegacy} className="stack" noValidate>
            <p className="auth-note">填上原来的用户名和密码，学过的进度、好友和队伍会接到这个通行证上。以后都用通行证登录。</p>
            <label className="field">
              <span className="field-label">原来的用户名</span>
              <input
                className="input"
                value={legacy.username}
                onChange={(e) => setLegacy({ ...legacy, username: e.target.value })}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={64}
              />
            </label>
            <label className="field">
              <span className="field-label">原来的密码</span>
              <input
                type="password"
                className="input"
                value={legacy.password}
                onChange={(e) => setLegacy({ ...legacy, password: e.target.value })}
                autoComplete="current-password"
                maxLength={72}
              />
            </label>
            {legacyErr && <p role="alert" className="notice notice--bad">{legacyErr}</p>}
            <Button type="submit" variant="ink" className="btn--block" disabled={busy !== ''} data-testid="claim-submit">
              {busy === 'legacy' ? '正在接回…' : '接回旧进度'}
            </Button>
          </form>
        </details>

        <p className="auth-switch rise-3">
          不是这个手机号？
          <button type="button" className="text-link" onClick={() => openPassport('select_account')} disabled={busy !== ''}>换一个通行证</button>
        </p>
      </div>
    )
  }

  const waiting = step === 'checking' || step === 'entering'

  return (
    <div className="auth">
      <header className="auth-head">
        <Mascot name="firefly" className="h-28 w-28 bob" title="萤火虫在等你" />
        <h1 className="page-title">进入森林<Scribble draw /></h1>
        <p className="page-lead">林间的那盏小灯还亮着。</p>
      </header>

      <div className="stack rise-2">
        {err && <p role="alert" className="notice notice--bad">{err}</p>}

        {waiting ? (
          <p className="auth-wait" role="status">
            <span className="loader" aria-hidden><Riso name="leaf" size={22} /></span>
            {step === 'entering' ? '为你拨开树叶…' : '正在确认通行证…'}
          </p>
        ) : (
          <>
            <Button className="btn--block" size="lg" onClick={() => openPassport()} disabled={busy !== ''} data-testid="passport-login">
              {busy === 'passport' ? '正在打开通行证…' : '用统一通行证登录'}
            </Button>
            <p className="auth-note">
              手诺用手语分社统一通行证登录：填手机号和短信验证码就行，第一次来会自动注册。手诺只会看到打了码的手机号。
            </p>
          </>
        )}
      </div>
    </div>
  )
}
