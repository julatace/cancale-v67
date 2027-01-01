// ── src/composants/gesteFeuille.js — UNE FEUILLE SE FERME COMME SUR IPHONE (1er janv. 2027, v20-iphone) ──────────────────────
// Avant : seule la tête d'une feuille se prenait au doigt. Sur iPhone, le geste part de N'IMPORTE OÙ : la liste est en haut, on
// tire vers le bas, la feuille suit le doigt et s'en va. Et la feuille `SheetShell` disparaissait d'un coup quand on touchait sa croix.
//   gesteFeuille(el, { fermer, permis })  : le glisser depuis le contenu. Rend la fonction qui retire l'écoute.
//   adopterFeuille(fermer)                : le même geste pour une feuille faite à la main (App.jsx, FermeAuRetour).
//   sortieFeuille(cadre, feuille, voile)  : la feuille retirée par React glisse vers le bas (une image d'elle, 200 ms), `onClose` n'attend rien.
// Le geste ne prend JAMAIS la main sur : un contenu défilé (il remonte d'abord), un champ en cours de saisie ou déjà rempli dans cette
// feuille (rien de tapé ne se perd), une carte, un curseur, un élément qui a son propre glisser (`touch-action` autre que vertical),
// un glissement de côté, un bord d'écran (le retour d'iPhone), une feuille d'ordinateur. Mouvement réduit : aucune glissade.
const COURBE = 'cubic-bezier(.32,.72,0,1)', DUREE = 200;
const reduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const telephone = () => { try { return window.matchMedia('(max-width: 767.98px)').matches; } catch (_) { return false; } };
const A_LUI = ['canvas', '.maplibregl-map', 'input', 'textarea', 'select', '[contenteditable="true"]', '[draggable="true"]', '[data-sans-glisser]', 'iframe', 'video[controls]'].join(', ');

// Le doigt posé ici peut-il tirer la feuille ? (rien entre lui et la feuille n'est défilé, ni ne se glisse lui-même)
export function peutTirer(cible, el) {
  if (!cible || !cible.closest || cible.closest(A_LUI)) return false;
  // Par sa tête (la poignée, le titre), une feuille se tire toujours, même défilée.
  const tete = cible.closest('.v2-feuille-tete, .n-feuille-tete, .vrm-fs-tete, [class*="poignee"]');
  for (let p = cible; p; p = p.parentElement) {
    const s = getComputedStyle(p);
    if (!/^(auto|manipulation|pan-y|pan-down)$/.test(s.touchAction || 'auto')) return false;
    if (!(tete && el.contains(tete)) && p.scrollTop > 0 && /auto|scroll/.test(s.overflowY)) return false;
    if (p === el) return true;
  }
  return false;
}

const _prises = new WeakSet();   // les feuilles qui ont déjà leur geste

// Une feuille faite à la main (sans SheetShell ni Feuille) : `FermeAuRetour` l'annonce, elle reçoit le même geste. Rend le retrait.
const _adoptees = new WeakMap();   // celles prises par `adopterFeuille` : si leur composant (SheetShell, Feuille) pose SON geste ensuite, il remplace celui-ci
export function adopterFeuille(fermer) {
  let retirer = null, t = 0, essais = 0;
  // Tout de suite : sur un écran lourd, l'image suivante arrivait près d'une seconde après l'ouverture (Achats) et un doigt rapide
  // n'attrapait rien. Pas encore montrée (son style se charge) : on la cherche encore quelques images, puis on s'arrête.
  const chercher = () => {
    const el = [...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].filter((x) => !_prises.has(x) && x.getClientRects().length).pop();
    if (el) { const r = gesteFeuille(el, { fermer }); let fini = false; retirer = () => { if (fini) return; fini = true; _adoptees.delete(el); r(); }; _adoptees.set(el, retirer); }
    else if (++essais < 12) t = requestAnimationFrame(chercher);
  };
  chercher();
  return () => { cancelAnimationFrame(t); if (retirer) retirer(); };
}

export function gesteFeuille(el, { fermer, permis = () => true } = {}) {
  if (!el || !el.addEventListener || typeof fermer !== 'function') return () => {};
  if (_adoptees.has(el)) _adoptees.get(el)();
  _prises.add(el);
  let g = null, saisi = false, fin = null;
  const voile = () => { const c = el.parentElement; if (!c) return null; return [...c.children].find((x) => x !== el && /voile/.test(String(x.className))) || null; };
  const poser = (y, duree) => {
    el.style.setProperty('transition', duree ? `transform ${duree}ms ${COURBE}` : 'none', 'important');
    el.style.setProperty('transform', `translate3d(0,${Math.round(y / (parseFloat(document.documentElement.style.zoom) || 1))}px,0)`, 'important');   // texte agrandi : la feuille reste sous le doigt
    const v = voile(); if (!v) return;
    v.style.setProperty('transition', duree ? `opacity ${duree}ms ${COURBE}` : 'none', 'important');
    v.style.setProperty('opacity', String(Math.max(0, Math.min(1, 1 - y / (el.offsetHeight || 1)))), 'important');
  };
  const rendre = () => { clearTimeout(fin); for (const x of [el, voile()]) if (x) for (const p of ['transition', 'transform', 'opacity']) x.style.removeProperty(p); };
  const debut = (e) => {
    g = null;
    if (e.touches.length !== 1 || saisi || !telephone() || !permis()) return;
    const t = e.touches[0]; if (t.clientX < 20 || !peutTirer(e.target, el)) return;
    const a = document.activeElement; if (a && el.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    const r = el.getBoundingClientRect(); if (r.top < 8 || r.width < window.innerWidth * 0.9 || r.bottom < window.innerHeight - 24) return;   // posée en bas, pas un plein écran ni une boîte centrée
    g = { x: t.clientX, y: t.clientY, pris: false, d: 0, pts: [{ y: t.clientY, t: e.timeStamp }] };
  };
  const bouge = (e) => {
    if (!g) return; if (e.touches.length !== 1) { if (g.pris) lache({ type: 'touchcancel' }); g = null; return; }
    const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.pris) {
      if (!dx && !dy) return;
      if (e.defaultPrevented || dy <= 0 || dy < Math.abs(dx) * 1.3) { g = null; return; }   // vers le haut ou de côté : le contenu défile, ce geste n'est pas à nous
      if (e.cancelable) e.preventDefault(); else { g = null; return; }                      // le défilement est déjà parti : on le laisse
      if (dy < 6) return;
      g.pris = true; g.y = t.clientY; clearTimeout(fin); el.setAttribute('data-feuille-geste', 'suit');
    }
    if (e.cancelable) e.preventDefault();
    g.d = Math.max(0, t.clientY - g.y); g.pts.push({ y: t.clientY, t: e.timeStamp }); if (g.pts.length > 5) g.pts.shift();
    poser(g.d, 0);
  };
  const lache = (e) => {
    const f = g; g = null; if (!f || !f.pris) return;
    const a = f.pts[0], b = f.pts[f.pts.length - 1], v = b.t > a.t ? (b.y - a.y) / (b.t - a.t) : 0, h = el.offsetHeight || 1;
    const part = e.type !== 'touchcancel' && f.d > 40 && (f.d > h * 0.35 || v > 0.6) && permis();
    el.setAttribute('data-feuille-geste', part ? 'part' : 'revient');
    const duree = reduit() ? 0 : DUREE;
    if (!part) { poser(0, duree); fin = setTimeout(rendre, duree + 40); return; }
    poser(h, duree);
    // Fermée par SA fonction ; une fermeture refusée (« Quitter sans enregistrer ? ») la ramène à sa place.
    fin = setTimeout(() => { fermer(); fin = setTimeout(rendre, 340); }, duree);
  };
  const tape = (e) => { const c = e.target; if (c && /^(INPUT|TEXTAREA)$/.test(c.tagName) && !/^(checkbox|radio|range|search)$/.test(c.type)) saisi = !!c.value; };
  el.addEventListener('touchstart', debut, { passive: true });
  el.addEventListener('touchmove', bouge, { passive: false });
  el.addEventListener('touchend', lache); el.addEventListener('touchcancel', lache);
  el.addEventListener('input', tape);
  return () => {
    clearTimeout(fin); g = null; rendre(); _prises.delete(el);
    el.removeEventListener('touchstart', debut); el.removeEventListener('touchmove', bouge);
    el.removeEventListener('touchend', lache); el.removeEventListener('touchcancel', lache); el.removeEventListener('input', tape);
  };
}

// La sortie d'une feuille que React retire tout de suite : son IMAGE (sans rôle, sans nom, sans repère, inerte) glisse vers le bas.
export function sortieFeuille(cadre, el, voile) {
  try {
    if (!cadre || !el || reduit() || !el.animate || !telephone() || document.visibilityState === 'hidden') return;
    const r = el.getBoundingClientRect(); if (r.top >= window.innerHeight - 24 || r.height < 40) return;   // déjà sortie au doigt
    if (document.querySelectorAll('[data-feuille-cadre]').length > 1) return;                                 // une autre feuille prend sa place : rien à montrer dessous
    if (el.getElementsByTagName('*').length > 1500) return;                                                    // trop lourde à copier : mieux vaut nette que lente
    const c = cadre.cloneNode(true), f = c.querySelector('[data-feuille]'), v = c.querySelector('[data-feuille-voile]'); if (!f) return;
    const defile = [...el.querySelectorAll('.vrm-fs-corps')].map((x) => x.scrollTop);
    for (const x of [c, ...c.querySelectorAll('*')]) for (const a of ['id', 'role', 'aria-modal', 'aria-labelledby', 'aria-live', 'name', 'autofocus', 'tabindex', 'data-feuille', 'data-feuille-cadre', 'data-feuille-voile', 'data-feuille-croix', 'data-feuille-poignee']) if (x.hasAttribute(a)) x.removeAttribute(a);
    c.setAttribute('aria-hidden', 'true'); c.setAttribute('inert', ''); c.setAttribute('data-feuille-sortie', ''); c.style.pointerEvents = 'none';
    f.style.transform = '';
    document.body.appendChild(c);
    [...c.querySelectorAll('.vrm-fs-corps')].forEach((x, i) => { x.scrollTop = defile[i] || 0; });
    f.animate([{ transform: `translate3d(0,${Math.round(Math.max(0, r.bottom - window.innerHeight))}px,0)` }, { transform: 'translate3d(0,100%,0)' }], { duration: DUREE, easing: COURBE, fill: 'forwards' });
    if (v) { v.style.animation = 'none'; v.animate([{ opacity: Number(voile && voile.style.opacity) || 1 }, { opacity: 0 }], { duration: DUREE, easing: 'ease-out', fill: 'forwards' }); }
    setTimeout(() => c.remove(), DUREE + 20);
  } catch (_) {}
}
