export function Logo({ claro = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <path d="M16 4 30 28H2z" fill="#d98a2b" />
        <path d="M16 4 22 14.5 18.5 13 16 16.5 12.5 12 10 14.5z" fill={claro ? '#1c1917' : '#fafaf9'} opacity=".9" />
      </svg>
      <span className="leading-none">
        <span className={`block font-display text-base font-bold ${claro ? 'text-stone-900' : 'text-white'}`}>Serra Alta</span>
        <span className={`block text-[10px] font-semibold tracking-[0.2em] uppercase ${claro ? 'text-stone-500' : 'text-stone-400'}`}>Gestão</span>
      </span>
    </span>
  )
}
