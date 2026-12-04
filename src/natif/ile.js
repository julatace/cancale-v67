// ── src/natif/ile.js — LA FILE DE L'ÎLE DYNAMIQUE (3 déc., popups-beaux) ─────────────────────────────────────────────
// Julien, en choisissant le style 2 de la galerie : « Île dynamique je veux que des pop up comme ça donc applique à tout ».
// UNE file pour tous les messages passagers de l'app : `toast()` (App.jsx), `<Toast/>` (src/natif/Toast.jsx), ce que
// l'extension a capté (src/capteNotif/CapteNotif.jsx) et la carte d'un événement poussé (src/natif/PopEvenements.jsx).
// Une île à la fois (./Ile.jsx) : la suivante attend que la précédente se soit refermée. Rien ici ne touche au DOM.
//
// Une entrée :
//   cle      identité : la même clé REMPLACE l'entrée en attente (ou rafraîchit celle affichée) — jamais deux fois la même chose
//   t0, t1   la petite ligne grise, la ligne forte blanche (t1 obligatoire)
//   droite   un montant à droite ; `vert` seulement pour l'argent d'une VENTE
//   photo    la miniature (photo par identité) — ou `photoDe()` (promesse) ; sinon `initiale`, sinon `icone` (nom d'ICON_PATHS)
//   duree    ms d'ouverture (le temps s'arrête sous la souris, le doigt, le focus clavier, onglet caché)
//   ouvrir   ce que fait un toucher sur l'île (aller à l'écran) — sans lui, un toucher la referme
//   actions  [{ libelle, faire, attrs }] des boutons (44 px) sous la ligne : « Annuler », « Où est-elle ? »
//   attendre vrai ⇒ elle ne s'ouvre pas tant qu'une feuille ou une page poussée est ouverte (elle garde sa place)
//   onFin    appelé une fois quand elle est partie (fermée, touchée, balayée, retirée)
//   attrs    data-* posés sur l'île (les bancs jugent la donnée, jamais le libellé)
//   (3 déc., animations-voyage) enPlace, compact, progres, photos + fusion, t2, garder, fermer : voir ./Ile.jsx (en tête)
let file = [];
let suite = 0;
const abonnes = new Set();
const emettre = () => { const v = file.slice(); abonnes.forEach((f) => { try { f(v); } catch (_) {} }); };

export function abonnerIle(f) { abonnes.add(f); try { f(file.slice()); } catch (_) {} return () => abonnes.delete(f); }
export const lireIle = () => file.slice();

export function montrerIle(e) {
  if (!e || typeof e !== 'object') return null;
  const t1 = String(e.t1 == null ? '' : e.t1).trim();
  if (!t1) return null;
  const id = ++suite;
  const cle = e.cle ? String(e.cle) : 'ile-' + id;
  const x = Object.assign({}, e, { id, cle, t1, t0: e.t0 ? String(e.t0) : '', droite: e.droite ? String(e.droite) : '' });
  const i = file.findIndex((y) => y.cle === cle);
  if (i === 0 && file[0].montree) {
    // Celle qui est ouverte se met à jour en place (le même lot qui grandit) : son temps repart.
    file = [Object.assign({}, x, { id: file[0].id, montree: true, rafraichie: (file[0].rafraichie || 0) + 1 }), ...file.slice(1)];
    emettre();
    return file[0].id;
  }
  if (i >= 0) { const ancien = file[i]; file = file.filter((y) => y !== ancien); try { if (ancien.onFin) ancien.onFin('remplacee'); } catch (_) {} }
  file = [...file, x].slice(-24);
  emettre();
  return id;
}
export function majIle(id, champs) {
  const i = file.findIndex((y) => y.id === id); if (i < 0) return false;
  file = file.map((y, k) => (k === i ? Object.assign({}, y, champs) : y));
  emettre();
  return true;
}
// Retirée (par son écran, ou partie) : `onFin` une fois.
export function retirerIle(id, raison = 'retiree') {
  const x = file.find((y) => y.id === id); if (!x) return false;
  file = file.filter((y) => y !== x);
  emettre();
  try { if (x.onFin) x.onFin(raison); } catch (_) {}
  return true;
}
// Son écran la referme (rien d'affirmé) : elle se resserre et part comme à la fin de sa minuterie. Pas encore montrée : retirée.
export function fermerIle(id) {
  const x = file.find((y) => y.id === id); if (!x) return false;
  if (!x.montree) return retirerIle(id, 'fermee');
  return majIle(id, { fermer: true });
}
// (4 déc., Julien : « jamais deux pop-ups en même temps ») Une grande feuille de pop-up (« Depuis ta dernière visite »)
// BLOQUE l'île tant qu'elle est ouverte : rien ne s'ouvre par-dessus, la file garde sa place et repart à sa fermeture.
// Inversement, la feuille attend qu'aucune île ne soit à l'écran (`ileMontree`) avant de s'ouvrir.
let bloqueurs = 0;
export function bloquerIle() {
  bloqueurs++; emettre();
  let fait = false;
  return () => { if (fait) return; fait = true; bloqueurs = Math.max(0, bloqueurs - 1); emettre(); };
}
export const ileBloquee = () => bloqueurs > 0;
export const ileMontree = () => file.some((x) => x.montree);
export function noterMontree(id) { const x = file.find((y) => y.id === id); if (x && !x.montree) { x.montree = true; } }
export function viderIle() { const v = file; file = []; emettre(); for (const x of v) { try { if (x.onFin) x.onFin('videe'); } catch (_) {} } }

// La durée lisible d'un texte : 2,8 s pour une ligne courte (le style choisi), puis le temps de la lire (≈ 15 signes par seconde),
// 10 s au plus. Une île qui porte un bouton reste au moins 5 s (le temps de l'atteindre).
export function dureeIle(texte, { erreur = false, action = false } = {}) {
  const n = String(texte || '').length;
  return Math.min(10000, Math.max(erreur ? 5000 : action ? 5000 : 2800, 1200 + n * 65));
}

// Le ressort (la galerie, style 2) : une courbe CSS `linear()` tirée d'un oscillateur amorti (z amortissement, w pulsation).
export function ressort(z, w, n = 56) {
  const T = -Math.log(0.0015) / (z * w), wd = w * Math.sqrt(1 - z * z), p = [];
  for (let i = 0; i <= n; i++) { const t = T * i / n; p.push((1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t))).toFixed(4)); }
  p[n] = '1';
  return { e: `linear(${p.join(',')})`, d: T };
}
let ressortPose = false;
export function poserRessortIle() {
  if (ressortPose || typeof document === 'undefined') return; ressortPose = true;
  try {
    if (!(window.CSS && CSS.supports('transition-timing-function', 'linear(0, 1)'))) return;
    const r = ressort(0.68, 15), d = ressort(0.95, 17), v = ressort(0.78, 22), s = document.documentElement.style;
    s.setProperty('--n-ile-ressort', r.e); s.setProperty('--n-ile-rd', r.d.toFixed(2) + 's'); s.setProperty('--n-ile-doux', d.e);
    // Le ressort VIF (≤ 0,4 s) : une île qui change d'état sur place (en route ⇒ en ligne, deux photos ⇒ une).
    s.setProperty('--n-ile-vif', v.e); s.setProperty('--n-ile-vd', Math.min(0.4, v.d).toFixed(2) + 's');
  } catch (_) {}
}
