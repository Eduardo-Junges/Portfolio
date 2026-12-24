/**
 * A viagem da home: traduz a posição da rolagem em câmera (public/cena/cena.js)
 * e no deslocamento lateral de cada projeto.
 *
 * Roteiro da câmera (`t`): 0 galáxia, 1 sistema inteiro, 2.. um planeta por
 * projeto, último = recuo final. O CSS decide se o modo imersivo vale (ver
 * home.css); aqui só se pergunta se o palco ficou `sticky`.
 */
export {};

type Cena = { setRolagem: (t: number | null, lidos?: number) => void };

const $ = <T extends HTMLElement>(s: string, em: ParentNode = document) => em.querySelector<T>(s)!;
const limitar = (v: number) => Math.min(1, Math.max(0, v));
const trecho = (y: number, de: number, ate: number) => limitar((y - de) / (ate - de));

const raiz = document.documentElement;
const abertura = $('.abertura');
const palco = $('.palco', abertura);
const nome = $('.nome');
const convite = $('.convite');
const final = $('.final');

// a régua de cobrança não cabe numa coluna: ganha folha própria, e o texto continua na seguinte
document.querySelectorAll<HTMLElement>('.home .colunas > .regua').forEach((regua) => {
  const antes = regua.closest<HTMLElement>('.folha')!;
  const depois = antes.cloneNode(false) as HTMLElement;
  const texto = regua.parentElement!.cloneNode(false) as HTMLElement;
  while (regua.nextSibling) texto.append(regua.nextSibling);
  depois.append(texto);
  const folha = antes.cloneNode(false) as HTMLElement;
  folha.classList.add('folha-regua', 'prose-tec');
  folha.append(regua);
  antes.after(folha, depois);
});

const projetos = Array.from(document.querySelectorAll<HTMLElement>('.projeto')).map((el) => ({
  el,
  pista: $('.pista', el),
  demo: el.querySelector<HTMLElement>('.nx'),
  colunas: Array.from(el.querySelectorAll<HTMLElement>('.colunas')),
  topo: 0,
  percurso: 0,
}));

/** trechos de cada projeto, em alturas de tela, contados do topo da seção */
const CHEGA = 0.5; // a câmera para no planeta
const ENTRA = [0.2, 0.65]; // o projeto entra na tela
const TRAVA = 1; // pausa até aqui; depois corre para o lado

let imersivo = false;
let alt = 1;
let larg = 1;
let inicio = 0; // x da primeira folha quando o projeto trava
let fimAbertura = 0;
let topoFinal = 0;

/** a demo do Analytics tem altura própria: encolhe até caber na folha */
function caber(demo: HTMLElement) {
  demo.style.zoom = '';
  const folha = demo.closest<HTMLElement>('.folha')!;
  const limite = folha.getBoundingClientRect().bottom - parseFloat(getComputedStyle(folha).paddingBottom);
  // menor também fica mais larga por dentro e muda de altura: só medindo a cada passo
  for (let z = 0.95; z >= 0.5 && demo.getBoundingClientRect().bottom > limite; z -= 0.05) demo.style.zoom = String(z);
}

function medir() {
  imersivo = getComputedStyle(palco).position === 'sticky';
  for (const p of projetos) {
    p.el.style.height = '';
    p.colunas.forEach((c) => (c.style.width = ''));
  }
  if (!imersivo) {
    nome.style.cssText = convite.style.cssText = '';
    projetos.forEach((p) => {
      p.pista.style.cssText = '';
      if (p.demo) p.demo.style.zoom = '';
    });
    return;
  }
  alt = palco.offsetHeight;
  larg = raiz.clientWidth;
  inicio = larg < 768 ? larg * 0.07 : larg * 0.5;
  for (const p of projetos) {
    // colunas que transbordam não alargam a folha sozinhas; a conta é por coluna inteira,
    // senão qualquer pixel a mais faz o navegador esticar as colunas
    const larguras = p.colunas.map((c) => {
      const vao = parseFloat(getComputedStyle(c).columnGap);
      const uma = c.getBoundingClientRect().width + vao;
      return Math.ceil(Math.max(1, Math.round((c.scrollWidth + vao) / uma)) * uma - vao);
    });
    p.colunas.forEach((c, i) => (c.style.width = `${larguras[i]}px`));
    if (p.demo) caber(p.demo);
    p.percurso = inicio + p.pista.offsetWidth;
    p.el.style.height = `${alt * (1 + TRAVA) + p.percurso}px`;
  }
  const y = window.scrollY;
  const topo = (el: HTMLElement) => el.getBoundingClientRect().top + y;
  projetos.forEach((p) => (p.topo = topo(p.el)));
  fimAbertura = abertura.offsetHeight - alt;
  topoFinal = topo(final);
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
    // a câmera parte quando a última folha do projeto anterior já está saindo
    const parte = i ? p.topo - alt * 1.4 : fimAbertura;
    t += trecho(y, parte, p.topo + alt * CHEGA);
    const correDe = p.topo + alt * TRAVA;
    lidos += trecho(y, correDe, correDe + p.percurso);

    const entra = trecho(y, p.topo + alt * ENTRA[0], p.topo + alt * ENTRA[1]);
    const chegada = (1 - entra) ** 3 * larg * 0.45;
    const corre = Math.min(p.percurso, Math.max(0, y - correDe));
    p.pista.style.transform = `translate3d(${inicio + chegada - corre}px,0,0)`;
    p.pista.style.opacity = String(limitar(entra * 1.6));
  });
  t += trecho(y, topoFinal - alt * 1.4, topoFinal);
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

// teclado: foco num link fora da tela leva a rolagem até ele
document.addEventListener('focusin', (e) => {
  const alvo = e.target as HTMLElement;
  const p = imersivo && projetos.find((q) => q.pista.contains(alvo));
  if (!p || !alvo.matches(':focus-visible')) return;
  const x = alvo.getBoundingClientRect().left - p.pista.getBoundingClientRect().left;
  const corre = Math.min(p.percurso, Math.max(0, inicio + x - larg * 0.15));
  window.scrollTo({ top: p.topo + alt * TRAVA + corre, behavior: 'instant' });
});

// trocar de tela dentro da demo muda a altura dela
projetos.forEach(({ demo }) =>
  demo?.addEventListener('click', () => setTimeout(() => imersivo && caber(demo), 60)),
);

// demo em iframe: clique ativa, sair (ou clicar fora) devolve a rolagem à página
document.querySelectorAll<HTMLElement>('.home .moldura').forEach((m) => {
  m.addEventListener('click', () => m.classList.add('ativa'));
  m.addEventListener('mouseleave', () => m.classList.remove('ativa'));
  document.addEventListener('pointerdown', (e) => {
    if (!m.contains(e.target as Node)) m.classList.remove('ativa');
  });
});
