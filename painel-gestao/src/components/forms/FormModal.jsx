import { useEffect, useId, useState } from 'react'
import clsx from 'clsx'
import { toast } from 'sonner'
import { Button } from '../ui/Button'
import { Campo, Select } from '../ui/Campos'
import { Modal } from '../ui/Modal'

/**
 * Formulário em modal, montado a partir de uma lista de campos.
 *
 * Cada campo: {
 *   nome, rotulo, tipo: 'text' | 'email' | 'number' | 'date' | 'select' | 'textarea' | 'checkbox',
 *   opcoes?: lista ou (valores) => lista   (para select)
 *   numerico?: true                        (select cujo valor é um id numérico)
 *   obrigatorio?, largo? (ocupa as 2 colunas), dependeDe? (limpa quando outro campo muda),
 *   placeholder?, passo?, min?, ajuda?, vazio? (texto da opção vazia do select)
 * }
 */
export function FormModal({ aberto, onFechar, titulo, descricao, campos, inicial, onSalvar, textoSalvar = 'Salvar' }) {
  const idBase = useId()
  const [valores, setValores] = useState({})
  const [erros, setErros] = useState({})
  const [salvando, setSalvando] = useState(false)

  // Preenche o formulário sempre que abrir (novo ou edição)
  useEffect(() => {
    if (!aberto) return
    const iniciais = {}
    for (const c of campos) {
      const v = inicial?.[c.nome] ?? c.padrao
      iniciais[c.nome] = c.tipo === 'checkbox' ? Boolean(v) : v === null || v === undefined ? '' : String(v)
    }
    setValores(iniciais)
    setErros({})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, inicial])

  const alterar = (nome, valor) => {
    setValores((atual) => {
      const novo = { ...atual, [nome]: valor }
      for (const c of campos) if (c.dependeDe === nome) novo[c.nome] = ''
      return novo
    })
    setErros((e) => ({ ...e, [nome]: undefined }))
  }

  // Converte os textos do formulário para o formato que a API espera
  const converter = () => {
    const dados = {}
    for (const c of campos) {
      const v = valores[c.nome]
      if (c.tipo === 'checkbox') dados[c.nome] = Boolean(v)
      else if (c.tipo === 'number' || c.numerico) dados[c.nome] = v === '' ? null : Number(v)
      else if (c.tipo === 'date') dados[c.nome] = v || null
      else dados[c.nome] = v
    }
    return dados
  }

  const enviar = async (e) => {
    e.preventDefault()
    // Validação rápida no navegador; a validação completa é feita pela API
    const faltando = {}
    for (const c of campos) {
      if (c.obrigatorio && c.tipo !== 'checkbox' && String(valores[c.nome] ?? '').trim() === '') faltando[c.nome] = 'Campo obrigatório'
    }
    if (Object.keys(faltando).length) return setErros(faltando)

    setSalvando(true)
    try {
      await onSalvar(converter())
      onFechar()
    } catch (erro) {
      if (erro.detalhes && typeof erro.detalhes === 'object') {
        setErros(Object.fromEntries(Object.entries(erro.detalhes).map(([k, msgs]) => [k, [].concat(msgs)[0]])))
      }
      toast.error(erro.message)
    } finally {
      setSalvando(false)
    }
  }

  const formId = `${idBase}-form`

  return (
    <Modal
      aberto={aberto}
      onFechar={onFechar}
      titulo={titulo}
      descricao={descricao}
      largura="max-w-2xl"
      rodape={
        <>
          <Button variante="secundario" onClick={onFechar}>Cancelar</Button>
          <Button type="submit" form={formId} carregando={salvando}>{textoSalvar}</Button>
        </>
      }
    >
      <form id={formId} onSubmit={enviar} noValidate className="grid gap-4 sm:grid-cols-2">
        {campos.map((c) => {
          const id = `${idBase}-${c.nome}`
          const erro = erros[c.nome]
          const comuns = {
            id,
            name: c.nome,
            'aria-invalid': Boolean(erro),
            className: clsx('input', erro && 'input-erro'),
          }

          if (c.tipo === 'checkbox') {
            return (
              <label key={c.nome} className="flex items-center gap-2 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  className="size-4 accent-ocre-500"
                  checked={Boolean(valores[c.nome])}
                  onChange={(e) => alterar(c.nome, e.target.checked)}
                />
                {c.rotulo}
              </label>
            )
          }

          let controle
          if (c.tipo === 'select') {
            const opcoes = typeof c.opcoes === 'function' ? c.opcoes(valores) : c.opcoes
            controle = (
              <Select {...comuns} opcoes={opcoes} vazio={c.vazio ?? 'Selecione...'} value={valores[c.nome] ?? ''} onChange={(e) => alterar(c.nome, e.target.value)} />
            )
          } else if (c.tipo === 'textarea') {
            controle = <textarea {...comuns} rows={c.linhas ?? 4} placeholder={c.placeholder} value={valores[c.nome] ?? ''} onChange={(e) => alterar(c.nome, e.target.value)} />
          } else {
            controle = (
              <input
                {...comuns}
                type={c.tipo ?? 'text'}
                step={c.passo}
                min={c.min}
                placeholder={c.placeholder}
                value={valores[c.nome] ?? ''}
                onChange={(e) => alterar(c.nome, e.target.value)}
              />
            )
          }

          return (
            <Campo
              key={c.nome}
              rotulo={`${c.rotulo}${c.obrigatorio ? ' *' : ''}`}
              htmlFor={id}
              erro={erro}
              ajuda={c.ajuda}
              className={clsx(c.largo && 'sm:col-span-2')}
            >
              {controle}
            </Campo>
          )
        })}
      </form>
    </Modal>
  )
}
