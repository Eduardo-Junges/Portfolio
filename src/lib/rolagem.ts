/**
 * Câmera do sistema solar ligada à rolagem da home.
 *
 * Lê a posição da página, normaliza em 0..1 e entrega ao motor (public/cena/cena.js),
 * que amortece e desenha no próprio requestAnimationFrame. O trecho #abertura vale
 * VOO do percurso, para o ritmo do voo não depender do tamanho da lista de projetos.
 */
export {};

type Cena = { setRolagem: (t: number | null) => void };

/** o mesmo valor de ROL_VOO no motor */
const VOO = 0.7;

const raiz = document.documentElement;
const abertura = document.getElementById('abertura')!;
const veu = document.getElementById('nx-cena-veu')!;
const limitar = (v: number) => Math.min(1, Math.max(0, v));

function atualizar() {
  const cena = (window as unknown as { NexusCena?: Cena }).NexusCena;
  if (!abertura.offsetHeight) {
    cena?.setRolagem(null);
    veu.style.removeProperty('opacity');
    veu.style.removeProperty('transition');
    return;
  }
  const y = window.scrollY;
  const tela = window.innerHeight;
  const { top, bottom } = abertura.getBoundingClientRect();
  const fimVoo = bottom + y - tela;
  const fimPagina = raiz.scrollHeight - tela;
  const t =
    y <= fimVoo
      ? VOO * limitar(y / fimVoo)
      : VOO + (1 - VOO) * limitar((y - fimVoo) / (fimPagina - fimVoo));
  cena?.setRolagem(t);

  // o véu protege a leitura: só abre com o cabeçalho fora da tela e fecha antes de o próximo texto entrar
  const aberto = Math.min(limitar(-top / (tela * 0.35)), limitar((bottom - tela) / (tela * 0.2)));
  veu.style.transition = 'none';
  veu.style.opacity = String(1 - aberto);
}

let pendente = false;
function agendar() {
  if (pendente) return;
  pendente = true;
  requestAnimationFrame(() => {
    pendente = false;
    atualizar();
  });
}

window.addEventListener('scroll', agendar, { passive: true });
window.addEventListener('resize', agendar);
new MutationObserver(agendar).observe(raiz, { attributes: true, attributeFilter: ['data-efeitos', 'class'] });
atualizar();
