// Fotos do site. Importar pelo Vite gera nomes com hash (cache eficiente) e
// avisa no build se algum arquivo sumir. Os originais em JPG ficam em /imagens-originais.
import frota from '../assets/imagens/frota-operacao.webp'
import mina from '../assets/imagens/mina-ceu-aberto.webp'
import minerios from '../assets/imagens/minerios.webp'
import seguranca from '../assets/imagens/seguranca-equipe.webp'
import sustentabilidade from '../assets/imagens/sustentabilidade.webp'

export const IMAGENS = {
  hero: {
    src: mina,
    alt: 'Vista aérea de uma mina a céu aberto em bancadas, cercada de floresta, ao pôr do sol',
    largura: 1376,
    altura: 768,
  },
  frota: {
    src: frota,
    alt: 'Escavadeira carregando caminhões fora de estrada na frente de lavra, ao entardecer',
    largura: 1376,
    altura: 768,
  },
  minerios: {
    src: minerios,
    alt: 'Amostras de minério de ferro, escuro e metálico, e de minério de cobre, dourado, sobre uma rocha',
    largura: 1200,
    altura: 896,
  },
  seguranca: {
    src: seguranca,
    posicao: 'center 22%', // mantém os rostos no recorte largo do topo da página
    alt: 'Três profissionais com capacete, óculos e colete refletivo consultando mapas e um tablet na borda de uma mina a céu aberto',
    largura: 1200,
    altura: 896,
  },
  sustentabilidade: {
    src: sustentabilidade,
    alt: 'Tanques de tratamento e reuso de água ao lado da planta de beneficiamento, entre morros com vegetação',
    largura: 1200,
    altura: 896,
  },
}
