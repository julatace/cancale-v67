// ════════════════════════════════════════════════════════════════════════════
//  LE TOUCHER JUSTE (30 nov. — Julien, sur son iPhone : « ça appuie sur des boutons tout seul quand j'appuie dessus »).
//
//  Mesuré (banc scripts/bancs/toucher-juste.cjs, iPhone 390 px tactile, processeur ×4) : pendant l'ouverture d'un écran,
//  le doigt se pose sur la COPIE de l'écran (inerte, src/CopieEcran.jsx) ou sur un fond ; le téléphone, occupé, traite le
//  clic 100 ms à 1 s plus tard — l'écran vrai a pris la place entre-temps, et le clic part sur le bouton vrai qui se trouve
//  là (« Vendu · mois », « À faire », « Pourquoi ? »…). Même chose quand une liste se décale sous le doigt.
//
//  LA RÈGLE (une seule, pour toute l'app) : un clic né d'un DOIGT ne part que sur l'élément actionnable qui était sous ce
//  doigt quand il s'est posé. Sinon il est arrêté, en capture, avant que l'app ne le voie (rien ne part, rien ne change).
//    · même élément ⇒ il part (le cas de tous les jours) ;
//    · l'élément du doigt a été REDESSINÉ à l'identique (même balise, même nom, même texte) ⇒ il part ;
//    · une étiquette qui passe le clic à son champ, un parent qui contient l'élément du doigt ⇒ il part (le navigateur) ;
//    · le doigt était posé sur rien d'actionnable (copie inerte, fond) et le clic tombe sur un bouton ⇒ ARRÊTÉ ;
//    · le doigt était sur un bouton et le clic tombe sur un AUTRE ⇒ ARRÊTÉ.
//  Ne touche ni la souris, ni le clavier (`detail === 0`), ni les clics fabriqués par le code (`isTrusted` faux).
// ════════════════════════════════════════════════════════════════════════════

export const SEL_ACTIONNABLE = 'button, a[href], [role="button"], [role="tab"], [role="link"], [role="switch"], [role="checkbox"], [role="radio"], [role="option"], [role="menuitem"], input, select, textarea, label, summary, [data-fiche-ligne], [data-n-onglet]';
// Au-delà, un clic n'est plus celui de ce doigt (un toucher tenu longtemps ne fait pas de clic).
export const AGE_MAX_MS = 2500;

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
// Le clic `clicA` (élément actionnable du clic) peut-il partir, le doigt s'étant posé sur `doigt` ({ act, sig }) ?
export function clicPermis(doigt, clicA) {
  if (!clicA) return true;                                  // rien d'actionnable : rien ne part de toute façon
  if (!doigt) return true;
  const d = doigt.act;
  if (d === clicA) return true;
  if (d && d.isConnected && clicA.contains(d)) return true;  // le navigateur rend le clic au parent commun
  if (d && !d.isConnected && doigt.sig && doigt.sig === signature(clicA)) return true;   // redessiné à l'identique
  // une étiquette qui passe le clic à son champ
  try { if (d && d.localName === 'label' && (d.control === clicA || (clicA.labels && [...clicA.labels].includes(d)))) return true; } catch (_) {}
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
    const act = actionnable(e.target);
    const r = { t: now(), act, sig: signature(act), x: e.clientX, y: e.clientY };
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
    try { etat.derniers.push({ t: Math.round(now()), apres: Math.round(now() - r.t), doigt: r.sig.slice(0, 80), clic: signature(a).slice(0, 80) }); if (etat.derniers.length > 10) etat.derniers.shift(); } catch (_) {}
  }, { capture: true });
}
