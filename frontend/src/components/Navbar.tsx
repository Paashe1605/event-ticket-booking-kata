import { useState } from 'react'
import { LogOut, Menu, Moon, Sun, X } from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import { useTheme } from '../context/ThemeContext'
import { BrandMark } from './BrandMark'
import { CurrencySelector } from './CurrencySelector'
import { LanguageDropdown } from './LanguageDropdown'

export function Navbar() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { t } = useI18n()
  const [menuOpen, setMenuOpen] = useState(false)

  const roleBadge = user && (
    <span
      className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide ${
        user.role === 'ADMIN'
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
          : 'border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
      }`}
    >
      {user.role}
    </span>
  )

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/85 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/85">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
        <BrandMark />

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <div className={user ? 'hidden items-center gap-2 md:flex' : 'flex items-center gap-1.5 sm:gap-2'}>
            <CurrencySelector />
            <LanguageDropdown />
          </div>

          <button
            type="button"
            aria-label={t.toggleTheme}
            onClick={toggleTheme}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {user && (
            <>
              <div className="hidden items-center gap-2 border-l border-zinc-200 pl-3 md:flex dark:border-zinc-800">
                <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{user.name}</span>
                {roleBadge}
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{t.logout}</span>
                </button>
              </div>
              <button
                type="button"
                aria-label="Toggle navigation menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((v) => !v)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 md:hidden dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </>
          )}
        </div>
      </div>

      {user && menuOpen && (
        <div
          data-testid="mobile-nav-drawer"
          className="animate-fade-in space-y-3 border-t border-zinc-200 bg-white px-4 py-3 md:hidden dark:border-zinc-800 dark:bg-zinc-950"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">{user.name}</span>
            {roleBadge}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CurrencySelector />
            <LanguageDropdown />
          </div>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false)
              logout()
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-900"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t.logout}</span>
          </button>
        </div>
      )}
    </header>
  )
}
