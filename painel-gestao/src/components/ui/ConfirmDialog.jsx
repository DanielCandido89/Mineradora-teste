import { Button } from './Button'
import { Modal } from './Modal'

export function ConfirmDialog({ aberto, onFechar, onConfirmar, titulo = 'Tem certeza?', mensagem, textoConfirmar = 'Excluir', carregando }) {
  return (
    <Modal
      aberto={aberto}
      onFechar={onFechar}
      titulo={titulo}
      largura="max-w-md"
      rodape={
        <>
          <Button variante="secundario" onClick={onFechar}>Cancelar</Button>
          <Button variante="perigo" onClick={onConfirmar} carregando={carregando}>{textoConfirmar}</Button>
        </>
      }
    >
      <p className="text-sm text-stone-600">{mensagem}</p>
    </Modal>
  )
}
