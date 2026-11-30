// ════════════════════════════════════════════════════════════════════════════
//  LE TOUCHER JUSTE (30 nov. — Julien, sur son iPhone : « ça appuie sur des boutons tout seul quand j'appuie dessus »).
//
//  Mesuré (banc scripts/bancs/toucher-juste.cjs, iPhone 390 px tactile, processeur ×4) : pendant l'ouverture d'un écran,
//  le doigt se pose sur la COPIE de l'écran (inerte, src/CopieEcran.jsx) ou sur une liste qui se remplit ; le téléphone,
//  occupé, traite le clic 100 ms à 1 s plus tard — l'écran vrai a pris la place entre-temps (ou la liste a bougé), et le
//  clic part sur le bouton vrai qui se trouve LÀ à ce moment-là (« Vendu en nov. », « À vérifier », « Compris »…).
//
//  LA RÈGLE (une seule, pour toute l'app) : un clic né d'un DOIGT ne part que sur un élément actionnable qui était DÉJÀ
//  là, au même endroit, quand le doigt s'est posé. Sinon il est arrêté en capture, avant que l'app ne le voie.
//    · l'élément sous le doigt ⇒ il part (le cas de tous les jours) ;
//    · un élément VOISIN du doigt (≤ 22 px), présent à l'appui et pas bougé ⇒ il part : le navigateur (Safari surtout)
//      rattrape un doigt posé à côté d'un bouton — ce rattrapage reste permis ;
//    · le même bouton REDESSINÉ à l'identique (même balise, mêmes attributs, même texte, même place) ⇒ il part ;
//    · une étiquette qui passe le clic à son champ, un parent qui contient l'élément du doigt ⇒ il part (le navigateur) ;
//    · un bouton arrivé sous le doigt APRÈS l'appui (copie remplacée, liste décalée) ⇒ ARRÊTÉ (rien ne part).
//  Ne touche ni la souris, ni le clavier (`detail === 0`), ni les clics fabriqués par le code (`isTrusted` faux).
// ════════════════════════════════════════════════════════════════════════════

export const SEL_ACTIONNABLE = 'button, a[href], [role="button"], [role="tab"], [role="link"], [role="switch"], [role="checkbox"], [role="radio"], [role="option"], [role="menuitem"], input, select, textarea, label, summary, [data-fiche-ligne], [data-n-onglet]';
// Au-delà, un clic n'est plus celui de ce doigt (un toucher tenu longtemps ne fait pas de clic).
export const AGE_MAX_MS = 2500;
// Le rayon où le navigateur peut rattraper un doigt posé à côté d'un bouton, et la tolérance d'une place « pas bougée ».
export const RAYON_PX = 22;
export const BOUGE_PX = 3;
const DECALAGES = [0, -RAYON_PX / 2, RAYON_PX / 2, -RAYON_PX, RAYON_PX];

export function actionnable(el) {
  try { return el && el.closest ? el.closest(SEL_ACTIONNABLE) : null; } catch (_) { return null; }
}
// La signature d'un élément actionnable : ce qui le désigne pour la personne (pas son nœud).
export function signature(el) {
  if (!el) return '';
  try {
    const attrs = [];
    for (const a of el.attributes) if (/^(data-|aria-label$|href$|name$|type$|role$)/.test(a.name) && !/^data-(n-etat|appui|presse|actif)/.test(a.name)) attrs.push(a.name + '=' + a.value);
    return el.localName + '|' + attrs.sort().join('&') + '|' + String(el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  } catch (_) { return ''; }
}
const place = (el) => { try { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; } catch (_) { return null; } };
const memePlace = (a, b) => !!(a && b && Math.abs(a.l - b.l) <= BOUGE_PX && Math.abs(a.t - b.t) <= BOUGE_PX && Math.abs(a.w - b.w) <= BOUGE_PX && Math.abs(a.h - b.h) <= BOUGE_PX);
// À l'appui : l'élément sous le doigt et les éléments actionnables VOISINS (ce que le navigateur peut viser), avec leur place.
export function releverAppui(doc, x, y, cible) {
  const act = actionnable(cible);
  const voisins = new Map();
  if (act) voisins.set(act, { place: place(act), sig: signature(act) });
  try {
    for (const dx of DECALAGES) for (const dy of DECALAGES) {
      const el = actionnable(doc.elementFromPoint(x + dx, y + dy));
      if (el && !voisins.has(el)) voisins.set(el, { place: place(el), sig: signature(el) });
    }
  } catch (_) {}
  return { act, voisins };
}
// Le clic `clicA` (élément actionnable du clic) peut-il partir, le doigt s'étant posé comme relevé dans `doigt` ?
export function clicPermis(doigt, clicA) {
  if (!clicA || !doigt) return true;                         // rien d'actionnable : rien ne part de toute façon
  const d = doigt.act;
  if (d === clicA) return true;
  if (d && d.isConnected && clicA.contains(d)) return true;  // le navigateur rend le clic au parent commun
  try { if (d && d.localName === 'label' && (d.control === clicA || (clicA.labels && [...clicA.labels].includes(d)))) return true; } catch (_) {}
  const v = doigt.voisins && doigt.voisins.get(clicA);
  if (v && memePlace(v.place, place(clicA))) return true;     // un voisin déjà là, pas bougé (rattrapage du navigateur)
  // Redessiné à l'identique : un voisin d'alors, parti, de même signature et à la même place.
  const sig = signature(clicA), p = place(clicA);
  if (doigt.voisins) for (const [el, w] of doigt.voisins) if (!el.isConnected && w.sig === sig && memePlace(w.place, p)) return true;
  return false;
}

let pose = false;
export function poserToucherJuste(cible = typeof window !== 'undefined' ? window : null) {
  if (!cible || pose) return;
  pose = true;
  const parId = new Map();
  let dernier = null;
  const etat = { arretes: 0, derniers: [] };
  try { cible.__vrmToucherJuste = etat; } catch (_) {}
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  cible.addEventListener('pointerdown', (e) => {
    if (!e.isTrusted || (e.pointerType !== 'touch' && e.pointerType !== 'pen')) { if (e.pointerType === 'mouse') dernier = null; return; }
    const r = { t: now(), ...releverAppui(cible.document, e.clientX, e.clientY, e.target) };
    parId.set(e.pointerId, r); dernier = r;
    if (parId.size > 20) parId.delete(parId.keys().next().value);
  }, { capture: true, passive: true });
  cible.addEventListener('click', (e) => {
    if (!e.isTrusted || e.detail === 0) return;
    const pid = typeof e.pointerId === 'number' && e.pointerId > 0 ? e.pointerId : null;
    if (pid != null && e.pointerType === 'mouse') return;
    let r = pid != null ? parId.get(pid) : null;
    if (!r && dernier) r = dernier;
    if (!r || now() - r.t > AGE_MAX_MS) return;
    const a = actionnable(e.target);
    if (clicPermis(r, a)) return;
    e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
    etat.arretes++;
    try { etat.derniers.push({ t: Math.round(now()), apres: Math.round(now() - r.t), doigt: r.act ? signature(r.act).slice(0, 80) : '(rien)', clic: signature(a).slice(0, 80) }); if (etat.derniers.length > 10) etat.derniers.shift(); } catch (_) {}
  }, { capture: true });
}
