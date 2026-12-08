// ════════════════════════════════════════════════════════════════════════════
//  L'ÉCRAN DE DÉMARRAGE (6 nov., Julien : « Quand ça bug je ne veux pas que ça
//  soit comme ça, les données apparaissent de partout, je veux qu'il y ait de
//  vrais écrans de chargement »).
//
//  `#vrm-demarrage` est écrit dans index.html (styles en ligne, aucun script) :
//  il couvre la page AVANT le JavaScript. Il reste tant que la page ne montre
//  qu'une ATTENTE — racine vide, morceau de l'app en téléchargement
//  (`data-demarrage-vrm`), session pas encore lue, vérification de la boutique,
//  équipe en lecture, et la coque dont l'écran d'ouverture n'est pas prêt
//  (`data-demarrage-attente`, src/AttenteEcran.jsx). Dès que la racine montre
//  autre chose (l'écran prêt, la page d'accueil, la connexion, une panne), il
//  part en fondu. Aucune règle « au bout de N secondes » ici : l'écran de la
//  coque a son propre plafond (~2,5 s), et un écran qui n'est pas une attente
//  (connexion, panne, erreur) n'a rien à attendre.
// ════════════════════════════════════════════════════════════════════════════
// (1er déc., chargement sans écran vide — Julien : « jamais d'écran blanc, des squelettes à la forme exacte du contenu ») Le
// SQUELETTE d'un écran dans la coque (`[data-squelette]`, src/Squelette.jsx — il porte aussi `data-demarrage-attente`, que les
// bancs lisent) ne retient PLUS l'écran de démarrage : la coque montée montre la vraie barre, le vrai titre et la forme de
// l'écran, au lieu du logo (mesuré : 1,5 à 2,5 s de logo en moins à 390 × CPU ×4, banc chargement-sans-vide).
export const SELECTEUR_ATTENTE = '[data-demarrage-attente]:not([data-squelette]),[data-demarrage-vrm],[data-equipe-attente],[data-confidentialite="verification"]';
let fini = false;
let obs = null;
// Le fondu de sortie du logo (index.html, `#vrm-demarrage` : `transition: opacity .18s`) — court (≤ 200 ms).
export const DUREE_SORTIE_MS = 180;

// (15 nov., chantier « ouverture ») LA PROGRESSION HONNÊTE de l'écran de démarrage : le rail avance à de
// VRAIS jalons, jamais au temps qui passe — page lue (0,12, index.html), app lancée (0,3, src/main.jsx),
// morceau de l'app téléchargé (0,6), coque montée qui attend ses données (0,82), écran prêt (1). Elle ne
// recule jamais.
// (8 déc., écran « barre » — Julien : une barre AVEC un pourcentage, « lent au début puis vite », « ça doit pas rester
// trop longtemps ») Entre deux jalons, la valeur MONTRÉE glisse (lente, puis vite, puis posée : `adoucir`, PAS_MS) ; le
// pourcentage écrit est le plancher de cette valeur montrée. 100 % n'appartient qu'à `finDemarrage` : un jalon ne monte
// jamais au-delà de PLAFOND_JALON. Règles pures exportées : scripts/audit-chargement-barre.cjs les exécute.
export const JALONS = { page: 0.12, lancee: 0.3, telechargee: 0.6, coque: 0.82, pret: 1 };
export const PAS_MS = 450;            // le glissé d'un jalon au suivant
export const COURSE_FIN_MS = 120;     // la course jusqu'à 100 % quand l'écran est prêt (sortie totale ≤ 250 ms, même page chargée : 120 + filet 40)
export const VISIBLE_APRES_MS = 300;  // rien ne se montre avant (index.html : animation retardée de 300 ms)
export const PLAFOND_JALON = 0.99;
// lent, puis vite, puis posé (cubique entrée-sortie) ; 0 → 0, 1 → 1
export const adoucir = (t) => { const x = t <= 0 ? 0 : t >= 1 ? 1 : t; return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
// la valeur montrée d'un glissé de `de` vers `vers` après `ecoule` ms sur `duree` ms (jamais en arrière, jamais au-delà)
export function valeurMontree(de, vers, ecoule, duree) {
  if (!(vers > de)) return de;
  return de + (vers - de) * adoucir(duree > 0 ? ecoule / duree : 1);
}
// le pourcentage ÉCRIT : le plancher de la valeur montrée ; 100 seulement une fois l'écran prêt
export function pourcentMontre(v, fini = false) {
  const n = Math.floor((Number(v) || 0) * 100 + 1e-9);
  return Math.max(0, Math.min(fini ? 100 : 99, n));
}
const etat = { de: JALONS.page, vers: JALONS.page, vu: JALONS.page, t0: 0, image: 0, fini: false };
const maintenant = () => { try { return performance.now(); } catch (_) { return Date.now(); } };
const reduit = () => { try { return !!window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const prochaineImage = (f) => { try { return requestAnimationFrame(f); } catch (_) { return setTimeout(() => f(maintenant()), 16); } };
let formatPc = null;
function ecrire(el, v, fini) {
  etat.vu = v;
  try { el.style.setProperty('--vrm-boot-p', String(Math.round(v * 10000) / 10000)); } catch (_) {}
  try {
    const pc = el.querySelector('[data-vrm-boot-pc]');
    if (pc) {
      const n = pourcentMontre(v, fini);
      if (!formatPc) { try { formatPc = new Intl.NumberFormat(document.documentElement.lang || 'fr', { style: 'percent', maximumFractionDigits: 0 }); } catch (_) { formatPc = { format: (x) => Math.round(x * 100) + ' %' }; } }
      pc.textContent = formatPc.format(n / 100);
    }
  } catch (_) {}
}
function glisser(el) {
  if (etat.image) return;
  const pas = (t) => {
    etat.image = 0;
    if (!el.isConnected || etat.fini) return;
    const v = valeurMontree(etat.de, etat.vers, t - etat.t0, PAS_MS);
    ecrire(el, Math.max(etat.vu, v), false);
    if (v < etat.vers) etat.image = prochaineImage(pas);
  };
  etat.image = prochaineImage(pas);
}
export function etapeDemarrage(p) {
  try {
    const el = typeof document !== 'undefined' && document.getElementById('vrm-demarrage');
    const v = typeof p === 'string' ? JALONS[p] : Number(p);
    if (!el || !(v > 0) || etat.fini) return;
    const cible = Math.min(PLAFOND_JALON, v);   // 100 % : seulement finDemarrage
    if (!(cible > etat.vers)) return;            // jamais en arrière
    etat.de = etat.vu; etat.vers = cible; etat.t0 = maintenant();
    if (reduit()) { ecrire(el, cible, false); return; }
    glisser(el);
  } catch (_) {}
}
// L'écran se voit-il déjà (après ses 300 ms) ? Une app prête plus tôt part sans rien montrer.
function seVoit(el) {
  try {
    const c = el.querySelector('[data-boot-chargement]');
    if (!c) return false;
    const k = c.querySelector('.vrm-boot-rail') || c;
    return parseFloat(getComputedStyle(k).opacity) > 0.01;
  } catch (_) { return false; }
}

export function finDemarrage(raison = '') {
  if (fini || typeof document === 'undefined') return;
  fini = true;
  try { if (obs) obs.disconnect(); } catch (_) {}
  obs = null;
  const el = document.getElementById('vrm-demarrage');
  // (8 déc.) l'horloge de la sortie part ICI, et la garantie du compositeur (index.html, `[data-fin]` : écran effacé à
  // 150–210 ms même si le fil principal est pris) est posée avant tout le reste — l'événement de fin et la lecture du style
  // ci-dessous peuvent coûter ~100 ms sur une app qui vient de se peindre (mesuré, banc chargement-barre).
  const t0 = maintenant();
  try { if (el) el.setAttribute('data-fin', ''); } catch (_) {}
  try { window.__vrmDemarrage = { fin: Math.round(performance.now()), raison: String(raison || '') }; } catch (_) {}
  // (14 nov.) L'instantané peint dans l'écran de démarrage (src/OuvertureInstantanee.jsx) part avec lui.
  try { window.dispatchEvent(new Event('vrm:demarrage-fin')); } catch (_) {}
  // Le fond « en verre » du document (index.html, `data-vrm-boot`) part APRÈS l'écran de démarrage : pendant le
  // fondu, ce qui est dessous est la coque, et autour d'elle encore le même bleu — jamais un éclair blanc.
  const finFond = () => { try { document.documentElement.removeAttribute('data-vrm-boot'); } catch (_) {} };
  if (!el) { finFond(); return; }
  // (21 nov., fluidité — Julien : « des écrans qui se superposent quand ça charge ») Une COPIE ou un instantané peint dans
  // l'écran de démarrage (`data-apercu`, src/OuvertureInstantanee.jsx) : la coque de l'app montre déjà le MÊME écran à la
  // même place — l'écran de démarrage s'en va d'un coup. En fondu, les deux se voyaient l'un à travers l'autre pendant
  // 340 ms (mesuré, banc couches-chargement : rangées doublées, pastilles qui disparaissent en transparence).
  // Sans copie non plus : le logo qui s'efface PAR-DESSUS l'écran prêt est encore deux couches à la fois (banc
  // couches-chargement, 1512 : « demarrage + ecran:compta »). L'écran de démarrage part d'un coup, partout ; le passage
  // reste doux par le fond « en verre », identique dessous (aucun éclair).
  // (8 déc., écran « barre ») L'écran ne se voyait pas encore (prête en moins de 300 ms), ou une copie est peinte, ou
  // « réduire les animations » : il part d'un coup. Sinon la barre COURT à 100 % (COURSE_FIN_MS), puis il part d'un coup :
  // la sortie entière tient sous 250 ms, rien n'est retenu au-delà.
  etat.fini = true;
  try { if (etat.image) cancelAnimationFrame(etat.image); } catch (_) {}
  etat.image = 0;
  let parti = false;
  const partir = () => { if (parti) return; parti = true; el.setAttribute('data-sortie', ''); el.setAttribute('aria-busy', 'false'); el.remove(); finFond(); };
  if (el.hasAttribute('data-apercu') || reduit() || !seVoit(el)) { ecrire(el, 1, true); partir(); return; }
  const de = etat.vu;
  el.setAttribute('aria-busy', 'false');
  const pas = (t) => {
    const e = t - t0;
    if (e >= COURSE_FIN_MS) { ecrire(el, 1, true); partir(); return; }
    ecrire(el, Math.max(de, valeurMontree(de, 1, e, COURSE_FIN_MS)), false);
    prochaineImage(pas);
  };
  prochaineImage(pas);
  // filet : une page cachée ne donne plus d'images — la sortie a lieu quand même
  setTimeout(() => { if (el.isConnected) { ecrire(el, 1, true); partir(); } }, Math.max(0, COURSE_FIN_MS + 40 - (maintenant() - t0)));
}

// Une page qui ne montre qu'une attente garde l'écran de démarrage.
export const pageEnAttente = (root) => !root || !root.childElementCount || !!root.querySelector(SELECTEUR_ATTENTE);
// (20 nov., affichage instantané) La copie d'un écran a été peinte AVANT l'app (src/OuvertureInstantanee.jsx,
// `window.__vrmApercuEcran`) : tant que la coque de l'app montre un AUTRE écran (elle part sur Aujourd'hui puis
// reprend l'écran demandé), l'écran de démarrage — et la copie — restent devant ; 8 s au plus. Pas de coque
// (connexion, porte, double vérification) : rien n'est retenu.
export const DELAI_ECRAN_COPIE_MS = 8000;
export function autreEcranQueLaCopie(root) {
  try {
    const e = typeof window !== 'undefined' && window.__vrmApercuEcran;
    if (!e || !e.ecran || performance.now() - (e.t || 0) > DELAI_ECRAN_COPIE_MS) return false;
    const m = root && root.querySelector('.vrm-main[data-ecran]');
    return !!m && m.getAttribute('data-ecran') !== e.ecran;
  } catch (_) { return false; }
}

export function suivreDemarrage() {
  if (typeof document === 'undefined' || fini) return;
  const root = document.getElementById('root');
  if (!document.getElementById('vrm-demarrage')) { fini = true; try { document.documentElement.removeAttribute('data-vrm-boot'); } catch (_) {} return; }
  etapeDemarrage('lancee');
  if (!root) { finDemarrage('sans-racine'); return; }
  const voir = () => {
    if (!pageEnAttente(root) && !autreEcranQueLaCopie(root)) { finDemarrage('contenu'); return; }
    // La coque est montée et attend ses données (src/AttenteEcran.jsx) : un jalon de plus.
    try { if (root.querySelector('[data-demarrage-attente]')) etapeDemarrage('coque'); } catch (_) {}
  };
  try {
    obs = new MutationObserver(voir);
    obs.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-demarrage-attente', 'data-confidentialite', 'data-equipe-attente', 'data-demarrage-vrm', 'data-ecran'] });
    // La retenue de la copie a une fin : on revoit la page à son terme.
    setTimeout(() => { if (!fini) voir(); }, DELAI_ECRAN_COPIE_MS + 50);
  } catch (_) { finDemarrage('sans-observateur'); return; }
  voir();
}
