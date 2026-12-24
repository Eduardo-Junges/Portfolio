/**
 * A viagem da home: traduz a posição da rolagem em câmera (public/cena/cena.js)
 * e nas variáveis CSS de cada projeto (src/styles/home.css desenha com elas).
 *
 * Roteiro da câmera (`t`): 0 galáxia, 1 sistema inteiro, 2.. um planeta por
 * projeto, último = recuo final. O CSS decide se o modo imersivo vale; aqui só
 * se pergunta se o palco ficou `sticky`.
 */
export {};

type Cena = { setRolagem: (t: number | null, lidos?: number) => void };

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
const SURGE = [0.05, 0.75]; // sobe de baixo enquanto a câmera termina de chegar
const PASSO = 0.65; // cada tela (vezes o peso dela)
const TROCA = 0.3; // fração do passo gasta trocando de tela; o resto é pausa
const LADO = 0.9; // corre até o resumo
const PAUSA = 0.5; // resumo parado
const SAI = 0.7; // resumo sai e a câmera já parte
const VOO = [1.45, 0.6]; // começa antes e termina depois do topo da seção

const atalhos = $$('.atalhos a', document);

const projetos = $$('.projeto', document).map((el) => {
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
    acende: $$('[data-acende]', el),
    passos,
    lado: Math.max(soma, SURGE[1] + 0.3),
    topo: 0,
  };
});

let imersivo = false;
let alt = 1;
let larg = 1;
let fimAbertura = 0;
let topoFinal = 0;

function medir() {
  imersivo = getComputedStyle(palco).position === 'sticky';
  for (const p of projetos) {
    p.el.style.height = '';
    p.el.classList.toggle('viva', imersivo);
  }
  if (!imersivo) {
    nome.style.cssText = convite.style.cssText = '';
    projetos.forEach((p) => (p.pista.style.cssText = ''));
    return;
  }
  alt = palco.offsetHeight;
  larg = raiz.clientWidth;
  for (const p of projetos) p.el.style.height = `${alt * (p.lado + LADO + PAUSA + SAI + 1)}px`;
  const y = window.scrollY;
  const topo = (el: HTMLElement) => el.getBoundingClientRect().top + y;
  projetos.forEach((p) => (p.topo = topo(p.el)));
  fimAbertura = abertura.offsetHeight - alt;
  topoFinal = topo(final);
}

const por = (el: HTMLElement, v: string, n: number) => el.style.setProperty(v, n.toFixed(4));

function desenhar(p: (typeof projetos)[number], h: number) {
  const surge = trecho(h, SURGE[0], SURGE[1]);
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
    por(el, '--d', i - s);
    por(el, '--p', suave(limitar((k - i) / (1 - TROCA))));
  });
  p.lupas.forEach((el) => {
    const i = Number(el.dataset.passo);
    por(el, '--l', suave(trecho(k - i, 0.08, 0.34)) * (1 - trecho(Math.abs(s - i), 0, 0.4)));
  });
  p.acende.forEach((el) => el.classList.toggle('aceso', k >= Number(el.dataset.acende)));
}

function atualizar() {
  const cena = (window as unknown as { NexusCena?: Cena }).NexusCena;
  if (!imersivo) {
    cena?.setRolagem(null);
    return;
  }
  const y = window.scrollY;

  let t = trecho(y, 0, fimAbertura * 0.72);
  let lidos = 0;
  const surge = trecho(y, fimAbertura * 0.6, fimAbertura * 0.76);
  const some = trecho(y, fimAbertura, fimAbertura + alt * 0.35);
  nome.style.opacity = String(surge * (1 - some));
  nome.style.transform = `scale(${0.94 + 0.06 * surge + 0.12 * some})`;
  nome.style.visibility = surge * (1 - some) > 0 ? 'visible' : 'hidden';
  convite.style.opacity = String(1 - trecho(y, 0, alt * 0.25));
  convite.style.animationName = y > 4 ? 'none' : '';

  projetos.forEach((p, i) => {
    t += trecho(y, i ? p.topo - alt * VOO[0] : fimAbertura, p.topo + alt * VOO[1]);
    const h = (y - p.topo) / alt;
    lidos += trecho(h, SURGE[1], p.lado + LADO + PAUSA);
    desenhar(p, h);
  });
  const aqui = y > topoFinal - alt / 2 ? projetos.length : projetos.filter((p) => y > p.topo - alt * 0.3).length - 1;
  atalhos.forEach((a, i) => (i === aqui ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  t += trecho(y, topoFinal - alt * VOO[0], topoFinal);
  cena?.setRolagem(t, lidos);
}

let pendente = false;
let remedir = false;
function agendar(medidas = false) {
  remedir ||= medidas;
  if (pendente) return;
  pendente = true;
  requestAnimationFrame(() => {
    pendente = false;
    if (remedir) medir();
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

// atalho do topo: pula até a chegada no planeta e rola só o trecho em que o projeto sobe
atalhos.forEach((a, i) =>
  a.addEventListener('click', (e) => {
    if (!imersivo) return;
    e.preventDefault();
    const p = projetos[i];
    window.scrollTo({ top: p ? p.topo : topoFinal - alt * 0.4, behavior: 'instant' });
    window.scrollTo({ top: p ? p.topo + alt * (SURGE[1] + 0.12) : raiz.scrollHeight, behavior: 'smooth' });
  }),
);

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
