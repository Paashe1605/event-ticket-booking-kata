import { AuthPanel } from './components/AuthPanel'
import { Navbar } from './components/Navbar'
import { AuthProvider, useAuth } from './context/AuthContext'
import { I18nProvider, useI18n } from './context/I18nContext'
import { ThemeProvider } from './context/ThemeContext'

function AppShell() {
  const { user, isLoading } = useAuth()
  const { t } = useI18n()

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="h-48 animate-pulse rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900" />
        <p className="mt-4 text-center font-mono text-xs text-zinc-500">{t.restoringSession}</p>
      </div>
    )
  }

  if (!user) {
    return <AuthPanel />
  }

  return (
    <main className="animate-fade-in mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <div>
            <h1 className="text-lg font-bold text-zinc-950 dark:text-zinc-50">{t.navEvents}</h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{t.shellReady}</p>
          </div>
          <nav className="flex items-center gap-2 font-mono text-xs">
            <span className="rounded-lg bg-zinc-950 px-3 py-1.5 text-white dark:bg-zinc-100 dark:text-zinc-950">
              {t.navEvents}
            </span>
            <span className="rounded-lg border border-zinc-200 px-3 py-1.5 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
              {t.navBookings}
            </span>
            {user.role === 'ADMIN' && (
              <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-emerald-700 dark:text-emerald-300">
                {t.navAdmin}
              </span>
            )}
          </nav>
        </div>
      </div>
    </main>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider>
          <div className="min-h-screen bg-zinc-50 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
            <Navbar />
            <AppShell />
          </div>
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  )
}
