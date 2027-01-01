// ════════════════════════════════════════════════════════════════════════════
//  L'APERÇU INSTANTANÉ D'UN ÉCRAN (30 déc. 2026, v18-fluide — Julien, la veille du lancement : « tout beaucoup plus vite…
//  beaucoup plus fluide. On doit avoir des chargements beaucoup mieux »).
//
//  Mesuré (banc app-fluidite F2, 390, CPU ×4, base inventée) : toucher un onglet d'un espace (Annonces → Ventes → Achats…)
//  laissait l'ANCIEN écran 0,3 à 1,9 s, puis le nouveau arrivait d'un bloc — le temps que son écran soit calculé (l'image
//  d'abord, puis l'écran en tâche interruptible : `demanderEcran`, App.jsx). On croyait que le toucher n'avait rien fait.
//
//  Ici, DANS L'IMAGE DU TOUCHER : la forme d'attente de l'écran visé — LA MÊME que l'écran de démarrage et que son squelette
//  (`window.__vrmFormeEcran`, public/demarrage-titres.js : ses vrais boutons, ses vrais noms, ses lignes grises, au pixel près) —
//  posée par-dessus la zone de l'écran, sous la tête de l'écran (recopiée, le titre de l'écran visé). Du DOM simple, sans React :
//  rien à calculer. Elle s'efface (opacité, 160 ms) quand l'écran visé est VALIDÉ (`retirerApercu`, la coque) ; au plus 4 s.
//  (31 déc., v19-vitesse — Julien : « il faut attendre hyper longtemps ») QUAND LA DERNIÈRE COPIE DE L'ÉCRAN EST LÀ (src/copieEcran.js, déjà en
//  mémoire, jugée montrable par LA règle : ce vendeur, ce jour, cette largeur), c'est ELLE qui est posée à la place de la forme grise : ses
//  dernières données, datées (« Vu à 14:05 »), dans l'image du toucher ; puis l'app montre la même (VueCopie) jusqu'à l'écran vrai.
//  Rien n'est lu ni écrit ; aucun geste n'est retenu (`pointer-events: none`, `aria-hidden`) ; l'ancien écran n'est jamais vidé
//  dessous. Téléphone seulement (les formes sont celles du téléphone) ; « réduire les animations » : posée et retirée sans fondu.
// ════════════════════════════════════════════════════════════════════════════
import { tr } from './i18n/index.js';
import { MQ_TELEPHONE } from './coque.js';
import { heureCopie, remettreDefilements, masquerVersionsAutreBuild, poserDrapeauxCopie } from './copieEcran.js';

// Les écrans qui ont une forme (public/demarrage-titres.js `F`) et la clé de leur titre (la même que la tête de l'écran).
const TITRES = { annonces: 'nav.annonces', ventes: 'nav.ventes', achats: 'nav.achats', messages: 'nav.messages', favoris: 'menu.favorisCourt', compta: 'nav.compta' };
const TEL = MQ_TELEPHONE;   // (31 déc.) la coque du téléphone, LA règle (src/coque.js) — jamais un seuil en dur (audit-coque-tablette)
const PLAFOND_MS = 4000;
let courant = null;   // { el, tab, minuteur }

let regle = false;
function poserRegleTitre() {
  if (regle) return; regle = true;
  try { const st = document.createElement('style'); st.setAttribute('data-apercu-instant-regle', '');
    st.textContent = 'h1[data-apercu-titre]{position:relative;visibility:hidden}h1[data-apercu-titre]::after{content:attr(data-apercu-titre);visibility:visible;position:absolute;left:0;top:0;white-space:nowrap}';
    document.head.appendChild(st); } catch (_) {}
}
const mm = (q) => { try { return !!(window.matchMedia && window.matchMedia(q).matches); } catch (_) { return false; } };
export const ecranAApercu = (tab) => Object.prototype.hasOwnProperty.call(TITRES, tab);

// L'espace où la copie a été prise (la barre qu'elle porte) : la copie des Ventes de Vinted ne se montre jamais au toucher de Ventes · eBay.
export const espaceDeCopie = (html) => (/data-barre-espace="([\w-]+)"/.exec(String(html || '')) || [])[1] || '';
export function copiePourApercu(copie, tab, site = '', theme = '') {
  return !!(copie && copie.ecran === tab && copie.coque && copie.coque.html && String(copie.theme || '') === String(theme || '') && espaceDeCopie(copie.coque.html) === String(site || ''));
}
const themeIci = () => { try { return document.documentElement.getAttribute('data-theme') || ''; } catch (_) { return ''; } };
function poserCopie(tab, site, copie) {
  try {
    if (typeof document === 'undefined' || !mm(TEL) || document.getElementById('vrm-apercu') || !copiePourApercu(copie, tab, site, themeIci())) return false;
    const el = document.createElement('div');
    el.id = 'vrm-apercu';   // le cadre de la copie peinte avant l'app (src/copie-ecran.css) : le même dessin
    el.className = 'vrm-apercu-instant'; el.setAttribute('aria-hidden', 'true'); el.setAttribute('inert', '');
    el.setAttribute('data-apercu-instant', tab); el.setAttribute('data-apercu-copie', '');
    el.style.cssText = 'position:fixed;inset:0;z-index:59;pointer-events:none;overflow:hidden;contain:strict;text-align:left;background:var(--n-fond,#0B0B0D)';
    const cadre = document.createElement('div');
    cadre.className = 'vrm-ji vrm-ce vrm-ce-coque'; cadre.setAttribute('data-copie-ecran', tab); cadre.setAttribute('data-copie-t', String(copie.t));
    const corps = document.createElement('div'); corps.className = 'vrm-ce-contenu'; corps.innerHTML = copie.coque.html;
    masquerVersionsAutreBuild(corps, copie);
    const m = document.createElement('div'); m.className = 'vrm-ce-mention is-pose is-bas'; const h = document.createElement('span');
    const heure = heureCopie(copie.t); h.textContent = heure && heure !== heureCopie(Date.now()) ? tr('natif.copie.vuA', { heure }) : tr('natif.copie.miseAJour'); m.appendChild(h);
    cadre.append(corps, m); el.appendChild(cadre);
    poserDrapeauxCopie(copie);   // une fois, avec la copie : l'écran vrai a besoin des mêmes
    document.body.appendChild(el);
    remettreDefilements(corps);
    courant = { el, h1: null, tab, copie: true, t0: performance.now(), minuteur: setTimeout(() => retirerApercu(), PLAFOND_MS) };
    return true;
  } catch (_) { return false; }
}

// Pose l'aperçu de `tab` (dans l'image du toucher). Rien si l'écran n'a pas de forme, à l'ordinateur, ou sans tête d'écran visible.
export function poserApercu(tab, site = '', copie = null) {
  retirerApercu(true);
  // (31 déc., CI) L'ONGLET S'ALLUME D'ABORD : posée dans l'image du toucher, la copie (son style : ~100 ms au ×4) retardait l'onglet allumé de
  // 45–90 à 110–210 ms. Elle vient à l'image suivante ; un autre toucher ou l'écran validé entre-temps l'annule.
  if (copie && copiePourApercu(copie, tab, site, themeIci()) && mm(TEL)) {
    const moi = courant = { el: { remove() {} }, h1: null, tab, copie: true, t0: performance.now(), minuteur: 0 };
    requestAnimationFrame(() => setTimeout(() => { if (courant === moi) { courant = null; poserCopie(tab, site, copie); } }, 0));
    return true;
  }
  if (typeof document === 'undefined' || !ecranAApercu(tab) || !mm(TEL)) return false;
  try {
    // Un écran GARDÉ (déjà vu, src/ecransGardes.jsx) revient tel quel — mesuré 60 à 1 300 ms au téléphone (CPU ×4) : l'aperçu est posé
    // aussi ; revenu en moins de 150 ms, il part sans fondu (`retirerApercu`), rien ne traîne sur l'écran revenu.
    const forme = typeof window.__vrmFormeEcran === 'function' ? window.__vrmFormeEcran(tab, site || '') : '';
    if (!forme) return false;
    const main = document.querySelector('.vrm-main');
    const tete = main && [...main.querySelectorAll('.n-barre-titre.n-v3-tete')].find((e) => e.getClientRects().length && !e.closest('[hidden],.vrm-attente-cache'));
    if (!tete) return false;
    const r = tete.getBoundingClientRect();
    if (r.bottom <= 0 || r.top > window.innerHeight / 2) return false;   // l'écran défilé (tête hors de vue) : pas d'aperçu
    const el = document.createElement('div');
    el.className = 'vrm-apercu-instant';
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('data-apercu-instant', tab);
    // Sous la tête de l'écran (elle reste : ses ronds, sa place) ; les formes `.vrm-boot-sq`/`.fe` sont celles d'index.html, les
    // styles de l'aperçu sont posés ici (rien dans les feuilles du démarrage).
    el.style.cssText = `position:fixed;left:0;right:0;bottom:0;top:${Math.max(0, Math.round(r.bottom))}px;z-index:39;pointer-events:none;overflow:hidden;contain:strict;background:var(--n-fond,#0B0B0D)`;
    const corps = document.createElement('div');
    corps.className = 'vrm-boot-sq fe-app vrm-apercu-corps';
    corps.style.cssText = 'margin-top:4px';
    corps.innerHTML = forme;
    for (const x of corps.querySelectorAll('[data-sq-repere]')) x.removeAttribute('data-sq-repere');
    el.appendChild(corps);
    // Le titre de la tête dit DÉJÀ l'écran visé : un attribut (React ne le gère pas) et une règle posée une fois, à la demande.
    poserRegleTitre();
    const h1 = tete.querySelector('h1');
    if (h1) h1.setAttribute('data-apercu-titre', tr(TITRES[tab]));
    // Posé sous `body`, HORS de `#root` : inséré dans `.vrm-main`, il relançait le style de ~1 300 éléments (les règles `:has()` de
    // l'écran se réévaluent à chaque insertion sous elles : 145 ms à CPU ×4 avant la 1re image, trace du 31 déc.). `fixed` le pose
    // sur la zone de l'écran.
    document.body.appendChild(el);
    courant = { el, h1, tab, t0: performance.now(), minuteur: setTimeout(() => retirerApercu(), PLAFOND_MS) };
    return true;
  } catch (_) { retirerApercu(true); return false; }
}

// L'écran visé est validé (ou la demande est remplacée) : l'aperçu s'efface. `tout_de_suite` : sans fondu.
export function retirerApercu(toutDeSuite = false) {
  const c = courant; courant = null;
  if (!c) return;
  clearTimeout(c.minuteur);
  try { if (c.h1) c.h1.removeAttribute('data-apercu-titre'); } catch (_) {}
  const el = c.el;
  if (toutDeSuite || c.copie || performance.now() - c.t0 < 150 || mm('(prefers-reduced-motion: reduce)') || typeof el.animate !== 'function') { el.remove(); return; }
  try {
    const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'forwards' });
    a.onfinish = () => el.remove(); a.oncancel = () => el.remove();
    setTimeout(() => el.remove(), 400);
  } catch (_) { el.remove(); }
}
export const apercuPose = () => (courant ? courant.tab : '');
