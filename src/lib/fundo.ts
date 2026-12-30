/**
 * O fundo da home: uma planilha que vira gráfico conforme a rolagem.
 *
 * Canvas 2D, sem biblioteca e sem imagem. Os números são inventados aqui mesmo
 * (sorteio com semente fixa), nunca copiados de extrato. src/lib/rolagem.ts manda
 * o progresso da página (0 a 1) por `fundo.progresso()`:
 *   0 → 0,03   planilha: células com números (somem atrás do nome)
 *   0,03 → 0,11 cada coluna desce e empilha numa barra
 *   0,11 → 0,19 cada barra encolhe até o topo e os topos viram uma linha
 *   0,19 → 1    só a grade e a linha, bem apagadas, andando devagar com a leitura
 *
 * Barato de propósito: até 30 quadros/s no computador e 20 no celular, resolução
 * até 1,5×, menos colunas no celular, e só desenha quando algo muda. Para com a
 * aba escondida e com o movimento pausado (aí a grade parada de #fundo volta).
 * As cores vêm de src/styles/global.css (--c-fundo-*), onde scripts/contraste.mjs
 * mede o texto sobre o ponto mais claro deste desenho.
 */
const tela = document.querySelector<HTMLCanvasElement>('#planilha');
const ctx = tela?.getContext('2d') ?? null;

const raiz = document.documentElement;
const celular = window.matchMedia('(max-width: 767px), (pointer: coarse)');

/** sorteio repetível: a mesma planilha em toda visita */
function sorteio(semente: number) {
  return () => {
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const limitar = (v: number) => Math.min(1, Math.max(0, v));
const trecho = (v: number, de: number, ate: number) => limitar((v - de) / (ate - de));
const suave = (v: number) => v * v * (3 - 2 * v);
const entre = (a: number, b: number, t: number) => a + (b - a) * t;

/** a série que vira linha: sobe com tropeços, como um saldo que melhora (inventada) */
const SERIE: number[] = (() => {
  const r = sorteio(7);
  const s: number[] = [];
  let v = 0.32;
  for (let i = 0; i < 48; i++) {
    v += (r() - 0.4) * 0.16;
    v = Math.min(0.92, Math.max(0.12, v));
    s.push(v);
  }
  return s;
})();

const fmt = new Intl.NumberFormat('pt-BR');

function cor(nome: string) {
  const v = getComputedStyle(raiz).getPropertyValue(`--c-fundo-${nome}`).trim();
  return `rgb(${v})`;
}

let L = 0; // largura em px de CSS
let A = 0; // altura
let escala = 1;
let colunas = 0;
let linhas = 0;
let cw = 0; // largura da célula
let ch = 0; // altura da célula
let numeros: string[][] = [];
let cores = { grade: '', numero: '', barra: '', linha: '', destaque: '' };

function montar() {
  if (!tela || !ctx) return;
  L = window.innerWidth;
  A = window.innerHeight;
  escala = Math.min(window.devicePixelRatio || 1, 1.5);
  tela.width = Math.round(L * escala);
  tela.height = Math.round(A * escala);
  ctx.setTransform(escala, 0, 0, escala, 0, 0);

  const alvo = celular.matches ? 92 : 128;
  colunas = Math.max(4, Math.min(12, Math.round(L / alvo)));
  cw = L / colunas;
  ch = celular.matches ? 30 : 34;
  linhas = Math.ceil(A / ch);

  const r = sorteio(11);
  numeros = Array.from({ length: linhas }, () =>
    Array.from({ length: colunas }, (_, c) => fmt.format(Math.round(SERIE[c] * (2000 + r() * 9000)))),
  );
  cores = { grade: cor('grade'), numero: cor('numero'), barra: cor('barra'), linha: cor('linha'), destaque: cor('destaque') };
  pedir();
}

/** onde fica o pé do gráfico e quanto ele pode subir */
const pe = () => A - ch * 1.5;
const alturaMax = () => A * 0.55;

let alvo = 0; // progresso pedido pela rolagem
let atual = 0; // progresso desenhado (persegue o alvo, para a rolagem parecer macia)
let destaque = { l: -1, c: -1, ate: 0 };

function desenhar(agora: number) {
  if (!ctx) return;
  ctx.clearRect(0, 0, L, A);
  const p = atual;
  const empilha = suave(trecho(p, 0.03, 0.11));
  const vira = suave(trecho(p, 0.11, 0.19));
  // quanto a série já andou para a esquerda, enquanto a pessoa lê os projetos
  const anda = trecho(p, 0.19, 1) * (SERIE.length - colunas - 1);

  // 1) números (e as células que viram barras), apagados atrás do texto do centro
  if (vira < 1) {
    ctx.font = `${celular.matches ? 10 : 11}px 'JetBrains Mono Variable', ui-monospace, monospace`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let c = 0; c < colunas; c++) {
      const altura = SERIE[c] * alturaMax();
      const bloco = altura / linhas; // cada célula vira um tijolo da barra
      for (let l = 0; l < linhas; l++) {
        const x0 = c * cw;
        const y0 = l * ch;
        if (empilha < 1) {
          ctx.globalAlpha = 1 - empilha;
          ctx.fillStyle = cores.numero;
          ctx.fillText(numeros[l][c], x0 + cw - 10, y0 + ch / 2 + ch * empilha * 2);
        }
        if (empilha > 0) {
          // o tijolo sai da célula e assenta na barra da coluna
          // e, quando vira linha, a barra encolhe até o próprio topo
          const topo = pe() - altura;
          const largura = entre(cw - 2, cw * 0.42, empilha) * (1 - vira * 0.8);
          const bx = x0 + (cw - largura) / 2;
          const by = topo + (entre(y0, pe() - (linhas - l) * bloco, empilha) - topo) * (1 - vira);
          const bh = entre(ch - 2, bloco, empilha) * (1 - vira);
          ctx.globalAlpha = empilha * (1 - vira);
          ctx.fillStyle = cores.barra;
          ctx.fillRect(bx, by, largura, Math.max(0.5, bh));
        }
      }
    }
    if (destaque.ate > agora && empilha < 1) {
      ctx.globalAlpha = ((destaque.ate - agora) / 900) * (1 - empilha);
      ctx.strokeStyle = cores.destaque;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(destaque.c * cw + 1, destaque.l * ch + 1, cw - 2, ch - 2);
    }
    // atrás do nome e da frase os números somem: só a grade passa por ali
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-out';
    const g = ctx.createRadialGradient(L / 2, A * 0.48, 0, L / 2, A * 0.48, Math.max(L, A) * 0.5);
    g.addColorStop(0, '#000');
    g.addColorStop(0.55, 'rgb(0 0 0 / 0.9)');
    g.addColorStop(1, 'rgb(0 0 0 / 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, L, A);
    ctx.globalCompositeOperation = 'source-over';
  }

  // 2) a grade da planilha, sempre
  ctx.globalAlpha = 1;
  ctx.strokeStyle = cores.grade;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 1; c < colunas; c++) {
    const x = Math.round(c * cw) + 0.5;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, A);
  }
  for (let l = 1; l < linhas; l++) {
    const y = l * ch + 0.5;
    ctx.moveTo(0, y);
    ctx.lineTo(L, y);
  }
  ctx.stroke();

  // 3) a linha: nasce dos topos das barras e depois corre com a leitura
  if (vira > 0) {
    const base = Math.floor(anda);
    const resto = anda - base;
    ctx.globalAlpha = vira;
    ctx.strokeStyle = cores.linha;
    ctx.lineWidth = celular.matches ? 2 : 2.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let primeiro = true;
    for (let c = -1; c <= colunas + 1; c++) {
      const i = base + c;
      if (i < 0 || i >= SERIE.length) continue;
      // cada ponto da linha nasce no topo da barra da sua coluna
      const x = (c - resto + 0.5) * cw;
      const y = pe() - SERIE[i] * alturaMax();
      if (primeiro) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      primeiro = false;
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

let quadro = 0;
let ultimo = 0;
let rodando = false;

function ligado() {
  return !!tela && raiz.dataset.efeitos !== 'desligado' && !document.hidden;
}

function passo(agora: number) {
  quadro = 0;
  if (!ligado()) {
    rodando = false;
    return;
  }
  const intervalo = 1000 / (celular.matches ? 20 : 30);
  if (agora - ultimo < intervalo - 2) {
    quadro = requestAnimationFrame(passo);
    return;
  }
  ultimo = agora;
  atual += (alvo - atual) * 0.3;
  if (Math.abs(alvo - atual) < 0.0004) atual = alvo;
  desenhar(agora);
  if (atual !== alvo || destaque.ate > agora) quadro = requestAnimationFrame(passo);
  else rodando = false;
}

function pedir() {
  if (rodando || !ligado()) return;
  rodando = true;
  quadro = requestAnimationFrame(passo);
}

/** de tempos em tempos uma célula se recalcula, como numa planilha viva (só no começo da página) */
function recalcular() {
  if (!ligado() || atual > 0.05) return;
  const r = Math.random;
  const l = Math.floor(r() * linhas);
  const c = Math.floor(r() * colunas);
  if (!numeros[l]) return;
  numeros[l][c] = fmt.format(Math.round(SERIE[c] * (2000 + r() * 9000)));
  destaque = { l, c, ate: performance.now() + 900 };
  pedir();
}

function aplicarEstado() {
  if (!tela) return;
  const vivo = raiz.dataset.efeitos !== 'desligado';
  tela.classList.toggle('ativo', vivo);
  if (vivo) pedir();
  else if (quadro) {
    cancelAnimationFrame(quadro);
    quadro = 0;
    rodando = false;
  }
}

if (tela && ctx) {
  montar();
  aplicarEstado();
  let espera = 0;
  window.addEventListener('resize', () => {
    clearTimeout(espera);
    espera = window.setTimeout(montar, 150);
  });
  document.addEventListener('visibilitychange', () => (document.hidden ? undefined : pedir()));
  new MutationObserver(aplicarEstado).observe(raiz, { attributes: true, attributeFilter: ['data-efeitos'] });
  document.fonts.ready.then(pedir);
  window.setInterval(recalcular, 1400);
}

export const fundo = {
  /** 0 = topo da home, 1 = fim; vem de src/lib/rolagem.ts */
  progresso(p: number) {
    alvo = limitar(p);
    pedir();
  },
};
