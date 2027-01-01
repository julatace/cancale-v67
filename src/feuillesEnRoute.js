// ── LES FEUILLES DE STYLE DEMANDÉES PAR UNE COPIE D'ÉCRAN, PAS ENCORE ARRIVÉES (1er janv. 2027) ──
// La copie (src/OuvertureInstantanee.jsx, src/copieEcran.js) pose le <link> de son écran avant l'app. Vite, en chargeant le morceau du même écran,
// voit un lien déjà posé et n'attend PAS son arrivée : sur un réseau lent, Achats se déclarait prêt sans sa mise en page, puis se recomposait
// (WebKit en CI : « Cancale · Relais Tabac du Port » 44,699 → 17,369). Un morceau ne se rend donc qu'une fois ces feuilles arrivées, ou en échec,
// ou au bout de 8 s (un écran sans style vaut mieux que pas d'écran). Banc : reperes-fixes `retour-lent`, à pleine vitesse.
const EN_ROUTE = new Set();
export function feuilleEnRoute(lien) {
  const p = new Promise((ok) => { const fin = () => { EN_ROUTE.delete(p); ok(); }; lien.addEventListener('load', fin, { once: true }); lien.addEventListener('error', fin, { once: true }); setTimeout(fin, 8000); });
  EN_ROUTE.add(p);
}
// (1er janv. 2027, Safari — Achats à la toute première ouverture : tout le bloc descendait de 133 px, puis se recomposait) ARRIVÉE N'EST PAS
// APPLIQUÉE : WebKit n'applique une feuille arrivée que lorsque TOUTES celles en route dans <head> le sont. La feuille de la vitrine arrivait, l'écran
// se rendait sans elle, et celle d'un autre morceau (250 ms plus tard) la mettait enfin en page. Sous WebKit, un morceau attend donc aussi qu'aucune
// feuille arrivée ne soit retenue par une autre (8 s au plus). Chromium et Firefox appliquent aussitôt : rien n'y attend.
// Banc : reperes-fixes `neuf-lent` avec RETENUE_WEBKIT=1 (la règle de Safari jouée dans Chromium). Audit : scripts/audit-feuille-partagee.cjs
export function guetFeuilles(doc, vendeur, ms = 8000) {
  const appliquees = new WeakSet(), perdues = new WeakSet(); let attente = null;
  const liens = () => [...doc.querySelectorAll('link[rel="stylesheet"]')].filter((l) => l.media !== 'not all' && !l.disabled && !perdues.has(l));
  const retenue = () => { const L = liens(); if (L.some((l) => !l.sheet)) return L.some((l) => l.sheet && !appliquees.has(l)); L.forEach((l) => appliquees.add(l)); return false; };
  if (!doc || !/apple/i.test(String(vendeur || ''))) return () => null;
  doc.addEventListener('load', retenue, true);
  doc.addEventListener('error', (e) => { if (e.target && e.target.rel === 'stylesheet') perdues.add(e.target); }, true);
  retenue();
  // null : rien n'est retenu. Sinon une promesse, la même pour tous : tenue dès que la dernière feuille en route est là, ou en échec.
  return () => {
    if (attente || !retenue()) return attente;
    attente = new Promise((ok) => {
      let fini = false; const fin = () => { if (fini) return; fini = true; clearTimeout(borne); doc.removeEventListener('load', voir, true); doc.removeEventListener('error', voir, true); attente = null; ok(); };
      const voir = () => { if (!retenue()) fin(); };
      const borne = setTimeout(() => { liens().forEach((l) => { if (!l.sheet) perdues.add(l); }); fin(); }, ms);
      doc.addEventListener('load', voir, true); doc.addEventListener('error', voir, true);
    });
    return attente;
  };
}
const retenues = guetFeuilles(typeof document !== 'undefined' ? document : null, typeof navigator !== 'undefined' ? navigator.vendor : '');
// Rien en route ⇒ la valeur telle quelle (aucune attente de plus).
export function apresFeuilles(valeur) {
  if (EN_ROUTE.size) return Promise.all([...EN_ROUTE]).then(() => apresFeuilles(valeur));
  const r = retenues(); return r ? r.then(() => valeur) : valeur;
}
