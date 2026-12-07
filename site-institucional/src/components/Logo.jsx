export function Logo({ escuro = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-9 shrink-0" aria-hidden>
        <path d="M16 4 30 28H2z" fill="#d98a2b" />
        <path d="M16 4 22 14.5 18.5 13 16 16.5 12.5 12 10 14.5z" fill={escuro ? '#1c1a17' : '#faf7f1'} opacity=".92" />
      </svg>
      <span className="leading-none">
        <span className={`block font-display text-lg font-extrabold tracking-tight ${escuro ? 'text-pedra-900' : 'text-white'}`}>Serra Alta</span>
        <span className={`block text-[10px] font-semibold tracking-[0.3em] uppercase ${escuro ? 'text-stone-500' : 'text-stone-400'}`}>Mineração</span>
      </span>
    </span>
  )
}
