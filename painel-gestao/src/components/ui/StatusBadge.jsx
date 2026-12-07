import { Badge } from './Badge'

/** Badge a partir de um mapa de status (ver lib/status.js) */
export function StatusBadge({ mapa, valor }) {
  const s = mapa[valor]
  if (!s) return <Badge>{valor}</Badge>
  return (
    <Badge tom={s.tom} icone={s.icone}>
      {s.rotulo}
    </Badge>
  )
}
