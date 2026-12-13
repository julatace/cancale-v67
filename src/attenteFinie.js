// ════════════════════════════════════════════════════════════════════════════
//  LA FIN DE L'ATTENTE D'UN CHIFFRE (13 déc. 2026, plus aucune animation — Julien : « je veux qu'on n'ait plus
//  d'animation »). Récit : docs/passation/2026-12-13-sans-animation.md.
//
//  Un chiffre en cours de lecture porte `data-chiffre-attente` (squelette FIXE, src/styles-chiffre-attente.css). Une
//  lecture qui ne revient pas ne laisse pas un squelette éternel : au bout de 15 s, `data-attente-finie` est posé et le
//  « — » et sa raison reviennent d'un coup. Avant le 13 déc., c'était une animation CSS de 15 s de délai ; c'est
//  maintenant une minuterie (aucun mouvement). Un élément qui quitte l'attente perd la marque.
// ════════════════════════════════════════════════════════════════════════════
export const ATTENTE_MAX_MS = 15000;
let installe = false;
const minuteries = new WeakMap();

function suivre(el) {
  if (!el || el.nodeType !== 1) return;
  const enAttente = el.hasAttribute('data-chiffre-attente');
  if (!enAttente) {
    const t = minuteries.get(el); if (t) { clearTimeout(t); minuteries.delete(el); }
    if (el.hasAttribute('data-attente-finie')) el.removeAttribute('data-attente-finie');
    return;
  }
  if (minuteries.has(el) || el.hasAttribute('data-attente-finie')) return;
  minuteries.set(el, setTimeout(() => {
    minuteries.delete(el);
    try { if (el.isConnected && el.hasAttribute('data-chiffre-attente')) el.setAttribute('data-attente-finie', ''); } catch (_) {}
  }, ATTENTE_MAX_MS));
}

export function installerAttenteFinie(doc = typeof document !== 'undefined' ? document : null) {
  if (installe || !doc || typeof MutationObserver !== 'function') return false;
  installe = true;
  try { doc.querySelectorAll('[data-chiffre-attente]').forEach(suivre); } catch (_) {}
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'attributes') { suivre(m.target); continue; }
      for (const n of m.addedNodes) {
        if (n.nodeType !== 1) continue;
        if (n.hasAttribute('data-chiffre-attente')) suivre(n);
        if (n.querySelectorAll) n.querySelectorAll('[data-chiffre-attente]').forEach(suivre);
      }
    }
  }).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-chiffre-attente'] });
  return true;
}
