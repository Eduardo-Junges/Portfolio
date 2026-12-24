/**
 * O que cada projeto mostra na home: poucas telas com uma frase cada e, ao lado,
 * o resumo. O texto completo continua em src/content/projetos (página do projeto).
 * Projeto sem entrada aqui mostra só título, resumo e link.
 */
export interface Passo {
  titulo: string;
  texto: string;
  /** arquivo em /telas, com 1360px de largura (dados fictícios) */
  tela?: { arquivo: string; altura: number; alt: string };
  /** recorte da tela que salta para a frente, em px da imagem */
  lupa?: { x: number; y: number; w: number; h: number };
  /** quanto de rolagem o passo ocupa (1 = padrão) */
  peso?: number;
}

export interface Viagem {
  passos: Passo[];
  /** ilustração própria, para projeto sem telas */
  ilustracao?: 'ranking' | 'cobranca';
  frase: string;
  cartoes: { destaque: string; texto: string }[];
}

export const VIAGEM: Record<string, Viagem> = {
  'nexus-pj': {
    passos: [
      {
        titulo: 'Quanto tem de verdade agora',
        texto: 'Todos os bancos num lugar só, e o caixa fecha contra o extrato.',
        tela: { arquivo: 'pj-index', altura: 1100, alt: 'Dashboard do Nexus & PJ com saldo, entradas, saídas e painéis' },
        lupa: { x: 1068, y: 92, w: 260, h: 168 },
      },
      {
        titulo: 'Cada loja com o seu resultado',
        texto: 'O rateio é calculado na hora. Lançamento sem regra vira “Sem loja”, nunca chute.',
        tela: { arquivo: 'pj-lojas-painel', altura: 850, alt: 'Painel de lojas com ranking, receita, despesa e participação' },
        lupa: { x: 798, y: 434, w: 528, h: 362 },
      },
      {
        titulo: 'As próximas 13 semanas',
        texto: 'O saldo previsto, já com as contas a pagar e a receber. É estimativa, não promessa.',
        tela: { arquivo: 'pj-projecao', altura: 850, alt: 'Projeção do saldo semana a semana' },
        lupa: { x: 794, y: 134, w: 268, h: 120 },
      },
      {
        titulo: 'Pergunte ao caixa',
        texto: 'A IA local só escolhe a ferramenta. Quem calcula é sempre o código testado.',
        tela: { arquivo: 'pj-assistente', altura: 850, alt: 'Assistente respondendo perguntas sobre o caixa' },
        lupa: { x: 534, y: 268, w: 504, h: 82 },
      },
    ],
    frase: 'Extrato é a única fonte que já é o que aconteceu.',
    cartoes: [
      { destaque: 'Só com “sim”', texto: 'A IA propõe, a pessoa confirma. Nada muda sem isso.' },
      { destaque: 'Mês travado', texto: 'Mês fechado não muda: nem por tela, nem por IA, nem por importação.' },
      { destaque: 'Virou produto', texto: 'Nome, cor e logo saíram do código. Cada instalação usa a sua marca.' },
    ],
  },
  'nexus-analytics': {
    passos: [
      {
        titulo: 'Os extratos chegam sozinhos',
        texto: 'Contas, cartões e investimentos lado a lado, e um card para cada painel.',
        tela: { arquivo: 'an-dashboard', altura: 850, alt: 'Dashboard do Nexus Analytics com contas, cartões, investimentos, alertas e os cards dos painéis' },
        lupa: { x: 513, y: 77, w: 413, h: 133 },
      },
      {
        titulo: 'Visão geral: como está o mês',
        texto: 'Saldo, economia, reserva e o calendário de gasto, sem refazer planilha.',
        tela: { arquivo: 'an-visao', altura: 909, alt: 'Painel Visão geral' },
        lupa: { x: 669, y: 687, w: 326, h: 192 },
        peso: 0.8,
      },
      {
        titulo: 'Despesas: pra onde foi',
        texto: 'Conta e cartão somados, por categoria e subcategoria, contra a mediana.',
        tela: { arquivo: 'an-despesas', altura: 861, alt: 'Painel Despesas' },
        lupa: { x: 101, y: 127, w: 324, h: 174 },
        peso: 0.8,
      },
      {
        titulo: 'Cartões: antes da fatura fechar',
        texto: 'Fatura contra a média e o limite, parcelas e dias até o vencimento.',
        tela: { arquivo: 'an-cartoes', altura: 944, alt: 'Painel Cartões de crédito' },
        lupa: { x: 101, y: 473, w: 330, h: 182 },
        peso: 0.8,
      },
      {
        titulo: 'Investimentos: quanto já rende',
        texto: 'Aportes por mês, alocação por tipo e o aportado contra o rendimento.',
        tela: { arquivo: 'an-investimentos', altura: 922, alt: 'Painel Investimentos' },
        lupa: { x: 101, y: 127, w: 580, h: 90 },
        peso: 0.8,
      },
      {
        titulo: 'Projeções: o que vem pela frente',
        texto: 'Seis meses de saldo e as próximas 13 semanas de caixa. É estimativa, não promessa.',
        tela: { arquivo: 'an-projecoes', altura: 1445, alt: 'Painel Projeções' },
        lupa: { x: 718, y: 127, w: 320, h: 90 },
      },
    ],
    frase: 'Nada sai do meu computador sem eu pedir.',
    cartoes: [
      { destaque: 'Avisa a falta', texto: 'Se faltar extrato no meio do mês, ele diz quais dias, em vez de errar o total.' },
      { destaque: '31 cálculos', texto: 'A IA só traduz a pergunta. O número sai do código, nunca do modelo.' },
      { destaque: '3.000+', texto: 'verificações automáticas rodando a cada mudança.' },
    ],
  },
  'painel-eficiencia-cartao': {
    ilustracao: 'ranking',
    passos: [
      { titulo: 'Uma planilha por loja, sem padrão', texto: 'Pra ver a rede inteira, alguém teria que abrir uma por uma.' },
      { titulo: 'O primeiro rascunho premiava volume', texto: 'Quem liberava mais cartão ficava no topo, não quem liberava melhor.' },
      { titulo: 'Troquei o critério pra eficiência', texto: 'E o ranking virou, antes de eu mostrar pra qualquer pessoa.' },
    ],
    frase: 'O ranking aponta quem faz bem, não pressiona por volume.',
    cartoes: [
      { destaque: '< 1 semana', texto: 'pra entregar, em par com o Claude Code.' },
      { destaque: 'Sozinho', texto: 'Atualiza com as planilhas que chegam por e-mail.' },
      { destaque: 'Na loja', texto: 'Abre na tela ou no celular, sem dado saindo da empresa.' },
    ],
  },
  'remodelamento-contas-a-receber': {
    ilustracao: 'cobranca',
    passos: [
      { titulo: 'A conta que mudou a conversa', texto: 'Uma venda não recebida custava mais que o próprio produto.' },
      { titulo: 'Uma régua só, do 5º ao 360º dia', texto: 'Cada loja cobrava do seu jeito. Virou um fluxo único, com etapas automáticas.', peso: 2 },
      { titulo: 'O risco saiu da empresa', texto: 'Um parceiro especializado assume risco, inadimplência e cobrança.' },
    ],
    frase: 'De “como cobramos melhor” pra “por que somos nós carregando esse risco”.',
    cartoes: [
      { destaque: '20+ anos', texto: 'de atraso em dívidas que recuperei com o Serasa Limpa Nome.' },
      { destaque: '8º mês', texto: 'do novo modelo, com adesão acima do previsto.' },
      { destaque: 'Um critério', texto: 'de crédito em toda a rede, fora do caixa da loja.' },
    ],
  },
};
