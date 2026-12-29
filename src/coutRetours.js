// ── CE QU'ONT COÛTÉ LES RETOURS, EN EUROS (24 déc. 2026, compta-juste-2, proposition 162 validée par Julien) ─────────────
// Julien a validé : « Chiffrer en euros ce qu'ont coûté les retours et litiges du mois : montants remboursés lus, articles
// revenus et remis en stock, articles non revenus au prix d'achat, frais de retour lus. » Avant, on comptait des cas.
//
// LA RÈGLE (elle ne re-décide rien : elle lit `retoursEnCours`, src/retoursStock.js — les mêmes lignes et remises) :
//   · REMBOURSÉ À L'ACHETEUR : une vente au retour « remboursé » (étape lue), son prix de vente LU (`montantVente`) — ce
//     n'est pas une charge (la vente n'est déjà plus dans le CA), c'est dit à côté : « rendu à l'acheteur » ;
//   · REVENU ET REMIS EN STOCK (une remise, prouvée) : aucune perte d'article — compté ;
//   · NON REVENU (remboursé, pas reçu, plus de 45 jours — `ancien`, la règle de retoursStock) : son PRIX D'ACHAT SAISI
//     (par SON N°, identité) est une PERTE ; sans N° ou sans prix ⇒ « — », le total devient « au moins », le manque nommé ;
//   · FRAIS DE RETOUR : seulement LUS (`fraisRetour(ligne)` → centimes ou null) ; aucun lu ⇒ « — », jamais 0 ;
//   · EN COURS (initié, en route) : pas encore un coût, compté à part ;
//   · LE MOIS : la date du retour lue (`retourLe`), sinon sa réception (`recuLe`, `remis.at`) ; aucune ⇒ « sans date ».
// Module PUR. Exécuté par scripts/audit-compta-juste-2.cjs.
const str = (v) => String(v == null ? '' : v).trim();
const ymDe = (d) => { const t = Date.parse(str(d)); if (!Number.isFinite(t)) return ''; const x = new Date(t); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`; };
const centimesDe = (v) => {
  if (v == null || String(v).trim() === '') return null;
  const s = String(v).trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(s)) return null;
  const [a, b = ''] = s.split('.');
  return Number(a) * 100 + Number(b.padEnd(2, '0'));
};

// retours : résultat de `retoursEnCours` (undefined en cours · null pas su · { etat:'lu', lignes, remises }) ;
// ym : 'AAAA-MM' (le mois) ; prixAchatDe(num) → prix SAISI (euros) | null ; montantVente(ligne) → centimes | null ;
// fraisRetour(ligne) → centimes | null (LUS seulement).
// Rend undefined (en cours) · null (pas su) · { ym, rembourse, remis, nonRevenus, enCours, frais, perte, auMoins, sansDate }.
export function coutRetoursMois(retours, { ym, prixAchatDe = () => null, montantVente = () => null, fraisRetour = () => null } = {}) {
  if (retours === undefined) return undefined;
  // (28 déc., visuel3) Une lecture EN COURS n'est pas un « pas su » : la carte disait « Retours pas lus : — » puis disparaissait.
  if (retours && retours.etat === 'encours') return undefined;
  if (!retours || retours.etat !== 'lu') return null;
  const R = { ym, rembourse: { n: 0, centimes: 0, illisibles: 0 }, remis: { n: 0 }, nonRevenus: { n: 0, centimes: 0, sansPrix: 0 }, enCours: { n: 0 },
    frais: { n: 0, centimes: 0 }, perte: 0, auMoins: false, sansDate: 0 };
  const moisDe = (l) => ymDe(l.retourLe) || ymDe(l.recuLe) || ymDe(l.remis && l.remis.at) || '';
  const voir = (l, remise) => {
    if (!l) return;
    const m = moisDe(l);
    if (!m) { R.sansDate += 1; return; }
    if (m !== ym) return;
    if (l.etape === 'rembourse') { const c = montantVente(l); R.rembourse.n += 1; if (c == null) R.rembourse.illisibles += 1; else R.rembourse.centimes += c; }
    const f = fraisRetour(l); if (Number.isSafeInteger(f) && f >= 0) { R.frais.n += 1; R.frais.centimes += f; }
    if (remise) { R.remis.n += 1; return; }
    if (l.etape === 'rembourse' && !l.recu && l.ancien) {
      R.nonRevenus.n += 1;
      const c = str(l.num) ? centimesDe(prixAchatDe(str(l.num))) : null;
      if (c == null) R.nonRevenus.sansPrix += 1; else R.nonRevenus.centimes += c;
      return;
    }
    R.enCours.n += 1;
  };
  for (const l of (Array.isArray(retours.lignes) ? retours.lignes : [])) voir(l, false);
  for (const l of (Array.isArray(retours.remises) ? retours.remises : [])) voir(l, true);
  R.perte = R.nonRevenus.centimes + R.frais.centimes;
  R.fraisLus = R.frais.n > 0;
  R.auMoins = R.nonRevenus.sansPrix > 0 || R.sansDate > 0;
  return R;
}
