import {
  AlarmClock, Archive, CircleCheck, CircleDot, CircleMinus, CirclePause, CircleX, MessagesSquare, Plane, Search, Stethoscope, Wrench,
} from 'lucide-react'
import { STATUS_CANDIDATURA, STATUS_DENUNCIA, STATUS_EQUIPAMENTO, STATUS_FUNCIONARIO } from '@serra-alta/shared'

// Mapeia cada status para { rótulo, tom do Badge, ícone }

export const statusFuncionario = {
  ativo: { rotulo: STATUS_FUNCIONARIO.ativo, tom: 'bom', icone: CircleCheck },
  ferias: { rotulo: STATUS_FUNCIONARIO.ferias, tom: 'info', icone: Plane },
  afastado: { rotulo: STATUS_FUNCIONARIO.afastado, tom: 'atencao', icone: Stethoscope },
  desligado: { rotulo: STATUS_FUNCIONARIO.desligado, tom: 'neutro', icone: CircleMinus },
}

export const statusEquipamento = {
  operando: { rotulo: STATUS_EQUIPAMENTO.operando, tom: 'bom', icone: CircleCheck },
  manutencao: { rotulo: STATUS_EQUIPAMENTO.manutencao, tom: 'atencao', icone: Wrench },
  parado: { rotulo: STATUS_EQUIPAMENTO.parado, tom: 'critico', icone: CircleX },
}

export const statusDenuncia = {
  recebida: { rotulo: STATUS_DENUNCIA.recebida, tom: 'serio', icone: CircleDot },
  em_analise: { rotulo: STATUS_DENUNCIA.em_analise, tom: 'atencao', icone: Search },
  concluida: { rotulo: STATUS_DENUNCIA.concluida, tom: 'bom', icone: CircleCheck },
  arquivada: { rotulo: STATUS_DENUNCIA.arquivada, tom: 'neutro', icone: Archive },
}

export const statusCandidatura = {
  enviada: { rotulo: STATUS_CANDIDATURA.enviada, tom: 'info', icone: CircleDot },
  em_analise: { rotulo: STATUS_CANDIDATURA.em_analise, tom: 'atencao', icone: Search },
  entrevista: { rotulo: STATUS_CANDIDATURA.entrevista, tom: 'marca', icone: MessagesSquare },
  aprovada: { rotulo: STATUS_CANDIDATURA.aprovada, tom: 'bom', icone: CircleCheck },
  nao_selecionada: { rotulo: STATUS_CANDIDATURA.nao_selecionada, tom: 'neutro', icone: CircleX },
}

export const situacaoManutencao = {
  atrasada: { rotulo: 'Atrasada', tom: 'critico', icone: AlarmClock },
  proxima: { rotulo: 'Em breve', tom: 'atencao', icone: CirclePause },
  em_dia: { rotulo: 'Em dia', tom: 'bom', icone: CircleCheck },
  sem_plano: { rotulo: 'Sem plano', tom: 'neutro', icone: CircleMinus },
}
