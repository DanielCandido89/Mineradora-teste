/**
 * Título e descrição da página. No React 19, <title> e <meta> são
 * movidos automaticamente para o <head>.
 */
export function Seo({ titulo, descricao }) {
  const completo = titulo ? `${titulo} | Serra Alta Mineração` : 'Serra Alta Mineração'
  return (
    <>
      <title>{completo}</title>
      {descricao && <meta name="description" content={descricao} />}
      <meta property="og:title" content={completo} />
    </>
  )
}
