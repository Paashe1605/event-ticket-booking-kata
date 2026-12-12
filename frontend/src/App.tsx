import { useState } from 'react'

import { AdminPanel } from './components/AdminPanel'
import { AmbientBackdrop } from './components/AmbientBackdrop'
import { AuthPanel } from './components/AuthPanel'
import { EventFormModal } from './components/EventFormModal'
import { EventsDashboard } from './components/EventsDashboard'
import { LocaleSuggestionBanner } from './components/LocaleSuggestionBanner'
import { MyBookingsPanel } from './components/MyBookingsPanel'
import { Navbar } from './components/Navbar'
import { TixieWidget } from './components/TixieWidget'
import { AuthProvider, useAuth } from './context/AuthContext'
import { CurrencyProvider } from './context/CurrencyContext'
import { I18nProvider, useI18n } from './context/I18nContext'
import { ThemeProvider } from './context/ThemeContext'
import type { EventPayload, User } from './types'

type WorkspaceTab = 'events' | 'bookings' | 'admin'

function AuthenticatedWorkspace({ user }: { user: User }) {
  const { t } = useI18n()
  const isAdmin = user.role === 'ADMIN'
  const [tab, setTab] = useState<WorkspaceTab>(isAdmin ? 'admin' : 'events')
  const [refreshKey, setRefreshKey] = useState(0)
  const [draftEvent, setDraftEvent] = useState<Partial<EventPayload> | null>(null)

  const tabs: { id: WorkspaceTab; label: string }[] = isAdmin
    ? [
        { id: 'admin', label: t.tabAdmin },
        { id: 'events', label: t.tabEvents },
        { id: 'bookings', label: t.tabBookings },
      ]
    : [
        { id: 'events', label: t.tabEvents },
        { id: 'bookings', label: t.tabBookings },
      ]

  return (
    <main className="animate-fade-in mx-auto max-w-6xl space-y-6 px-3 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50">
          {tabs.find((item) => item.id === tab)?.label}
        </h1>
        <nav
          role="tablist"
          className="flex w-full items-center gap-1 overflow-x-auto rounded-xl border border-zinc-200 bg-white p-1 font-mono text-xs sm:w-auto dark:border-zinc-800 dark:bg-zinc-900"
        >
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 font-semibold transition-colors sm:flex-initial ${
                tab === item.id
                  ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'events' && <EventsDashboard key={`events-${refreshKey}`} />}
      {tab === 'bookings' && <MyBookingsPanel key={`bookings-${refreshKey}`} />}
      {tab === 'admin' && isAdmin && <AdminPanel key={`admin-${refreshKey}`} />}

      <TixieWidget
        userRole={user.role}
        onBookingConfirmed={() => setRefreshKey((k) => k + 1)}
        onPrefillEvent={(draft) => {
          if (isAdmin) {
            setTab('admin')
            setDraftEvent(draft)
          }
        }}
        onNavigate={(nextTab) => setTab(nextTab)}
      />

      {draftEvent && isAdmin && (
        <EventFormModal
          initialEvent={null}
          initialDraft={draftEvent}
          onClose={() => setDraftEvent(null)}
          onSaved={() => {
            setDraftEvent(null)
            setRefreshKey((k) => k + 1)
          }}
        />
      )}
    </main>
  )
}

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

  return user ? <AuthenticatedWorkspace key={user.id} user={user} /> : <AuthPanel />
}

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <CurrencyProvider>
          <AuthProvider>
            <div className="relative min-h-screen text-zinc-950 dark:text-zinc-50">
              <AmbientBackdrop />
              <Navbar />
              <LocaleSuggestionBanner />
              <AppShell />
            </div>
          </AuthProvider>
        </CurrencyProvider>
      </I18nProvider>
    </ThemeProvider>
  )
}
