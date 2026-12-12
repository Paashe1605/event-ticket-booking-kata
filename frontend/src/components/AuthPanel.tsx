import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'

import { ApiClientError } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import { AuthHero } from './AuthHero'

type AuthMode = 'login' | 'register'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function AuthPanel() {
  const { login, register } = useAuth()
  const { t } = useI18n()
  const [mode, setMode] = useState<AuthMode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const switchMode = (next: AuthMode) => {
    setMode(next)
    setError(null)
  }

  const validate = (): string | null => {
    if (mode === 'register' && !name.trim()) return t.errNameRequired
    if (!EMAIL_RE.test(email.trim())) return t.errInvalidEmail
    if (mode === 'register' && password.length < 8) return t.errPasswordShort
    if (mode === 'login' && !password) return t.errPasswordRequired
    return null
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      if (mode === 'login') {
        await login(email.trim(), password)
      } else {
        await register(name.trim(), email.trim(), password)
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unexpected error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-8 lg:py-14">
      <div
        data-testid="mobile-hero-strip"
        className="mx-auto w-full max-w-md rounded-2xl border border-zinc-200 bg-white/90 px-4 py-3 lg:hidden dark:border-zinc-800 dark:bg-zinc-900/90"
      >
        <span className="inline-block rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-emerald-700 dark:text-emerald-300">
          {t.heroBadge}
        </span>
        <p className="mt-1.5 text-sm font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          {t.heroTitle}
        </p>
      </div>
      <AuthHero />
      <div className="animate-fade-in mx-auto w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-8 lg:col-span-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div role="tablist" className="grid grid-cols-2 rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-950">
          {(['login', 'register'] as const).map((tab) => (
            <button key={tab} type="button" role="tab" aria-selected={mode === tab} onClick={() => switchMode(tab)} className={`rounded-lg py-2 text-xs font-semibold transition-colors ${mode === tab ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-zinc-50' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'}`}>
              {tab === 'login' ? t.signIn : t.createAccount}
            </button>
          ))}
        </div>

        <h1 className="mt-6 text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          {mode === 'login' ? t.signIn : t.createAccount}
        </h1>
        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t.fullName}</label>
              <input id="auth-name" type="text" value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50" />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t.email}</label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t.password}</label>
            <div className="relative mt-1.5">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-white py-2.5 pr-10 pl-3.5 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
              />
              <button
                type="button"
                aria-label={showPassword ? t.hidePassword : t.showPassword}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-2.5 flex items-center text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-emerald-500 active:scale-[0.98] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{mode === 'login' ? t.signIn : t.createAccount}</span>
          </button>
        </form>
      </div>
    </section>
  )
}
