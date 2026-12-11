export function BrandMark() {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        aria-hidden="true"
        className="h-7 w-7 text-zinc-950 dark:text-zinc-50"
        viewBox="0 0 28 28"
        fill="none"
      >
        <path
          d="M4 7.5A2.5 2.5 0 0 1 6.5 5h15A2.5 2.5 0 0 1 24 7.5v3.2a3.3 3.3 0 0 0 0 6.6v3.2a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 4 20.5v-3.2a3.3 3.3 0 0 0 0-6.6V7.5Z"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <path
          d="M11 9.5v9M15 11.5h4M15 16.5h4"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="11" cy="14" r="1.75" fill="#10b981" />
      </svg>
      <span className="text-base font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
        EventPass<span className="text-emerald-500">.</span>
      </span>
    </div>
  )
}
