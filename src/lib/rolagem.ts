/**
 * A rolagem da home: traduz a posição da página nas variáveis CSS de cada
 * projeto (src/styles/home.css desenha com elas). O CSS decide se o modo com
 * rolagem vale (movimento ligado, tela alta o bastante); aqui só se pergunta se
 * o palco ficou `sticky`.
 *
 * Ao pausar ou retomar o movimento a altura da página muda inteira: quem estava
 * lendo um projeto volta para o mesmo projeto, não para o mesmo pixel.
 */
import { fundo } from './fundo';

const $ = <T extends HTMLElement>(s: string, em: ParentNode = document) => em.querySelector<T>(s)!;
const $$ = (s: string, em: ParentNode) => Array.from(em.querySelectorAll<HTMLElement>(s));
const limitar = (v: number) => Math.min(1, Math.max(0, v));
const trecho = (y: number, de: number, ate: number) => limitar((y - de) / (ate - de));
const suave = (v: number) => v * v * (3 - 2 * v);

const raiz = document.documentElement;
const abertura = $('.abertura');
const palco = $('.palco', abertura);
const nome = $('.nome');
const convite = $('.convite');
const final = $('.final');

/** duração de cada trecho do projeto, em alturas de tela, na ordem em que acontecem */
const SURGE = [0.05, 0.75]; // sobe de baixo; o primeiro começa antes, enquanto o nome sai
const SURGE_PRIMEIRO = -1;
const PASSO = 0.65; // cada tela (vezes o peso dela)
const TROCA = 0.3; // fração do passo gasta trocando de tela; o resto é pausa
const LADO = 0.9; // corre até o resumo
const PAUSA = 0.5; // resumo parado
const SAI = 0.7; // resumo sai

// o menu fixo (src/components/ui/Menu.astro), achado pelo endereço e não pela ordem:
// assim "Sobre" nunca vira um atalho para projeto
const linkProjetos = document.querySelector<HTMLAnchorElement>('.menu a[href="/#projetos"]');
const linkContato = document.querySelector<HTMLAnchorElement>('.menu a[href="/#contato"]');

const projetos = $$('.projeto', document).map((el, n) => {
  const legendas = $$('.legenda', el);
  // onde cada passo começa e acaba, em alturas de tela
  let soma = SURGE[1];
  const passos = legendas.map((l) => ({ de: soma, ate: (soma += Number(l.dataset.peso) * PASSO) }));
  return {
    el,
    pista: $('.pista', el),
    legendas,
    telas: $$('.tela', el),
    lupas: $$('.lupa', el),
    carregou: false,
    acende: $$('[data-acende]', el),
    passos,
    surge: n ? SURGE[0] : SURGE_PRIMEIRO,
    lado: Math.max(soma, SURGE[1] + 0.3),
    topo: 0,
  };
});

let imersivo = false;
let alt = 1;
let larg = 1;
let topoFinal = 0;
/** onde a pessoa está: -1 abertura, 0.. um projeto, projetos.length = contato */
let aqui = -1;

function medir() {
  imersivo = getComputedStyle(palco).position === 'sticky';
  for (const p of projetos) {
    p.el.style.height = '';
    p.el.classList.toggle('viva', imersivo);
  }
  if (!imersivo) {
    nome.style.cssText = convite.style.cssText = '';
    projetos.forEach((p) => {
      p.pista.style.cssText = '';
      p.telas.forEach((t) => (t.style.display = ''));
    });
  }
  alt = imersivo ? palco.offsetHeight : window.innerHeight;
  larg = raiz.clientWidth;
  if (imersivo) for (const p of projetos) p.el.style.height = `${alt * (p.lado + LADO + PAUSA + SAI + 1)}px`;
  // os topos valem nos dois modos: é com eles que se sabe onde a pessoa está
  const y = window.scrollY;
  const topo = (el: HTMLElement) => el.getBoundingClientRect().top + y;
  projetos.forEach((p) => (p.topo = topo(p.el)));
  topoFinal = topo(final);
}

const por = (el: HTMLElement, v: string, n: number) => el.style.setProperty(v, n.toFixed(4));

function desenhar(p: (typeof projetos)[number], h: number) {
  const surge = trecho(h, p.surge, SURGE[1]);
  const vai = suave(trecho(h, p.lado, p.lado + LADO));
  const sai = trecho(h, p.lado + LADO + PAUSA, p.lado + LADO + PAUSA + SAI) ** 2;
  p.pista.style.transform = `translate3d(${-(vai + sai * 1.1) * larg}px,0,0)`;
  por(p.pista, '--e', 1 - (1 - surge) ** 3);
  por(p.pista, '--v', 1 - vai);
  por(p.pista, '--g', trecho(h, SURGE[1], p.lado));

  // k: passo corrido (1,5 = metade do segundo); s: qual está em cena, com troca só no fim de cada um
  let k = 0;
  let s = 0;
  p.passos.forEach(({ de, ate }, i) => {
    const x = trecho(h, de, ate);
    k += x;
    if (i < p.passos.length - 1) s += suave(trecho(x, 1 - TROCA, 1));
  });
  por(p.pista, '--s', s);
  p.legendas.forEach((el, i) => por(el, '--d', i - s));
  p.telas.forEach((el, i) => {
    // as telas ficam empilhadas na moldura, e o "lazy" traria todas de uma vez:
    // só existe a que está em cena e a próxima; as outras entram quando chegar a vez
    // (as de .adiante já começam fora pelo CSS, antes de este script rodar)
    el.style.display = i - s > 1.5 ? 'none' : 'block';
    por(el, '--d', i - s);
    por(el, '--p', suave(limitar((k - i) / (1 - TROCA))));
  });
  p.lupas.forEach((el) => {
    const i = Number(el.dataset.passo);
    // a ampliação usa a mesma foto da tela: liga junto com ela, não antes
    if (p.carregou && !el.style.backgroundImage && i - s <= 1.5) el.style.backgroundImage = `url(${el.dataset.fundo})`;
    por(el, '--l', suave(trecho(k - i, 0.08, 0.34)) * (1 - trecho(Math.abs(s - i), 0, 0.4)));
  });
  p.acende.forEach((el) => el.classList.toggle('aceso', k >= Number(el.dataset.acende)));
}

/**
 * Progresso do fundo (src/lib/fundo.ts), de 0 a 1, preso às partes da página e
 * não aos pixels: a abertura vai de 0 a 0,2 (a planilha vira gráfico), os projetos
 * de 0,2 a 0,95 (a linha corre) e o contato fecha. Assim a troca acontece sempre
 * enquanto o nome sai, qualquer que seja a altura da página.
 */
function progresso(y: number) {
  const fim = Math.max(1, raiz.scrollHeight - window.innerHeight);
  const primeiro = Math.min(projetos[0]?.topo ?? fim, fim);
  const contato = Math.min(Math.max(topoFinal, primeiro + 1), fim);
  if (y < primeiro) return 0.2 * trecho(y, 0, primeiro);
  if (y < contato) return 0.2 + 0.75 * trecho(y, primeiro, contato);
  return 0.95 + 0.05 * trecho(y, contato, fim + 1);
}

function marcar(a: HTMLAnchorElement | null, sim: boolean) {
  if (!a) return;
  if (sim) a.setAttribute('aria-current', 'true');
  else a.removeAttribute('aria-current');
}

function atualizar() {
  const y = window.scrollY;
  aqui = y > topoFinal - alt / 2 ? projetos.length : projetos.filter((p) => y > p.topo - alt * 0.3).length - 1;
  marcar(linkProjetos, aqui >= 0 && aqui < projetos.length);
  marcar(linkContato, aqui >= projetos.length);
  fundo.progresso(progresso(y));
  if (!imersivo) return;

  const some = trecho(y, alt * 0.4, alt * 1.3);
  nome.style.opacity = String(1 - some);
  nome.style.transform = `scale(${1 + 0.08 * some})`;
  nome.style.visibility = some < 1 ? 'visible' : 'hidden';
  convite.style.opacity = String(1 - trecho(y, 0, alt * 0.25));
  convite.style.animationName = y > 4 ? 'none' : '';

  projetos.forEach((p) => {
    // a ampliação carrega a foto pelo CSS, que o "lazy" das imagens não alcança:
    // só liga quando o projeto está a menos de duas telas (e a tela dela, perto: desenhar)
    if (y > p.topo - alt * 2) p.carregou = true;
    desenhar(p, (y - p.topo) / alt);
  });
}

/** depois de pausar ou retomar: volta ao projeto (ou ao contato) em que a pessoa estava */
function voltarPara(onde: number) {
  const p = projetos[onde];
  let top = 0;
  if (p) top = imersivo ? p.topo + alt * (SURGE[1] + 0.12) : p.topo;
  else if (onde >= projetos.length) top = topoFinal;
  window.scrollTo({ top, behavior: 'instant' });
}

let pendente = false;
let remedir = false;
function agendar(medidas = false) {
  remedir ||= medidas;
  if (pendente) return;
  pendente = true;
  requestAnimationFrame(() => {
    pendente = false;
    if (remedir) {
      // guardado antes de medir: a página nova pode ser mais curta e cortar o scrollY
      const antes = imersivo;
      const onde = aqui;
      medir();
      if (imersivo !== antes && onde >= 0) voltarPara(onde);
    }
    remedir = false;
    atualizar();
  });
}

medir();
atualizar();
window.addEventListener('scroll', () => agendar(), { passive: true });
window.addEventListener('resize', () => {
  // no celular a barra de endereço muda só a altura da janela; o palco (svh) não muda e nada precisa ser refeito
  if (raiz.clientWidth !== larg || palco.offsetHeight !== alt) agendar(true);
});
document.fonts.ready.then(() => agendar(true));
new MutationObserver(() => agendar(true)).observe(raiz, { attributes: true, attributeFilter: ['data-efeitos', 'class'] });

/** onde cada destino do menu fica, depois de as alturas estarem calculadas */
function destino(alvo: 'projetos' | 'contato') {
  const p = projetos[0];
  if (alvo === 'contato' || !p) return imersivo ? raiz.scrollHeight : topoFinal;
  return imersivo ? p.topo + alt * (SURGE[1] + 0.12) : p.topo;
}

// menu, já na home: no modo com rolagem, pula até perto e rola só o último trecho
for (const [a, alvo] of [[linkProjetos, 'projetos'], [linkContato, 'contato']] as const) {
  a?.addEventListener('click', (e) => {
    if (!imersivo) return; // modo parado: a âncora comum resolve
    e.preventDefault();
    history.replaceState(null, '', `#${alvo}`);
    const perto = alvo === 'contato' || !projetos[0] ? topoFinal - alt * 0.4 : projetos[0].topo;
    window.scrollTo({ top: perto, behavior: 'instant' });
    window.scrollTo({ top: destino(alvo), behavior: 'smooth' });
  });
}

// chegando de outra página por /#projetos ou /#contato: o navegador pula para a
// âncora antes de o script esticar as seções; depois de medir, leva ao lugar certo
const chegada = location.hash === '#projetos' ? 'projetos' : location.hash === '#contato' ? 'contato' : null;
if (chegada) {
  // modo parado: a própria âncora, que respeita o espaço do menu (scroll-margin)
  const ir = () =>
    imersivo
      ? window.scrollTo({ top: destino(chegada), behavior: 'instant' })
      : document.getElementById(chegada)?.scrollIntoView({ behavior: 'instant', block: 'start' });
  ir();
  document.fonts.ready.then(() => requestAnimationFrame(ir));
}

// teclado: o link do resumo pode estar fora da tela; o foco leva a rolagem até ele
document.addEventListener('focusin', (e) => {
  const alvo = e.target as HTMLElement;
  const p = imersivo && projetos.find((q) => q.pista.contains(alvo));
  if (p && alvo.matches(':focus-visible')) {
    // depois do ajuste que o próprio navegador faz ao focar
    requestAnimationFrame(() =>
      window.scrollTo({ top: p.topo + alt * (p.lado + LADO + PAUSA / 2), behavior: 'instant' }),
    );
  }
});
