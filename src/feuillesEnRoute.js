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
// Rien en route ⇒ la valeur telle quelle (aucune attente de plus).
export function apresFeuilles(valeur) { return EN_ROUTE.size ? Promise.all([...EN_ROUTE]).then(() => valeur) : valeur; }
