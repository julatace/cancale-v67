// ── LE CHIFFRE D'AFFAIRES À EXPÉDIER (17 déc., places-fixes) ──────────────────────────────────────────────────────────────
// Julien, 17 déc. : « quand j'ai des colis expédiés, je me mette le montant du chiffre d'affaires que j'ai à expédier ».
// « À envoyer · 18 · 612 € » (Ventes) et sous le bouton « Imprimer » d'Aujourd'hui.
//
// Une seule règle par notion (§5 « Les chiffres ») :
//   · QUELLES ventes : celles que la règle `aExpedier` (et ses sœurs par site, `colisEbay`, `colisLbcAPoster`, `colisVcAPoster`)
//     range déjà « à envoyer » — la liste que l'appelant a DÉJÀ (la publication `vrm_colis_aposter`, les rangées de Ventes).
//     Ce fichier ne juge AUCUNE vente : il somme ce qu'on lui donne.
//   · QUEL montant : celui que la rangée de la vente montre (le même texte sous les yeux) — Vinted : le prix de la vente ;
//     Leboncoin : `price` (centimes) ; eBay : ce que la vente rapporte
//     (`montantRecuEbay`, la règle de la rangée depuis le 22 déc. ; le sous-total d'avant ne tombait plus sur la somme des rangées) ; Vestiaire : ce que Vestiaire verse (`montantRecuVc`,
//     la règle de la rangée depuis le 12 déc.). Une autre devise, un montant absent, nul ou négatif ⇒ INCONNU, jamais 0.
//   · QUELS comptes : les comptes sélectionnés seulement — une vente « hors des totaux » (compte écarté, compte personnel) n'entre
//     dans aucune somme (§5 : « un compte exclu n'entre dans aucun total »), et on n'en parle pas (sa demande).
//   · Un total partiel ne se présente jamais comme complet : la somme de ce qui est connu, et le manque NOMMÉ (« 2 montants
//     inconnus »). Jamais « ≥ » (décision du 10 déc.), jamais « au moins ». Rien de connu ⇒ « — ».
// Vérifié par scripts/audit-montant-a-expedier.cjs (mutations).
import { valeurMontant, montant } from '../format.js';

const DEVISE_EUR = 'EUR';
const devise = (v) => {
  if (v && typeof v === 'object') { const c = v.currency_code || v.currency || v.devise; if (c) return String(c).toUpperCase(); }
  return DEVISE_EUR;
};
// Un montant en euros, strictement positif, sinon null (pas su).
const positif = (n) => (Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null);

// Le montant de la RANGÉE, par site. `brut` = l'objet que la rangée lit (la commande Vinted, la vente Leboncoin, la commande eBay,
// la vente Vestiaire déjà passée par `montantRecuVc` : `{ eur }`).
export function eurVinted(o) {
  const p = o && o.price;
  if (p == null || devise(p) !== DEVISE_EUR) return null;
  return positif(valeurMontant(p));
}
export function eurLeboncoin(o) {
  const c = o && o.price != null && String(o.price).trim() !== '' ? Number(o.price) : NaN;
  return positif(c / 100);
}
export function eurEbay(recu) { return positif(recu && typeof recu === 'object' ? (recu.eur == null ? NaN : recu.eur) : NaN); }
export function eurVestiaire(recu) { return positif(recu && typeof recu === 'object' ? recu.eur : NaN); }

// LA SOMME. `entrees` : [{ eur: number|null, horsTotaux: bool }] — une entrée par vente à envoyer (déjà jugée par la règle).
// Rend null si la liste n'est pas sue (pas lue) ; sinon { centimes (null si aucun montant connu), connus, inconnus, n }.
export function montantAExpedier(entrees) {
  if (!Array.isArray(entrees)) return null;
  let centimes = 0, connus = 0, inconnus = 0;
  for (const e of entrees) {
    if (!e || e.horsTotaux === true) continue;
    if (e.autreDevise) continue;   // dite à part, dans sa devise (`autresDevises`)
    const v = positif(Number(e.eur));
    if (v == null) { inconnus++; continue; }
    centimes += Math.round(v * 100); connus++;
  }
  return { centimes: connus ? centimes : null, connus, inconnus, n: connus + inconnus };
}

// La forme publiée (dans `vrm_colis_aposter.montant`) relue sans confiance : un objet mal formé ⇒ null (pas su).
export function lireMontantPublie(m) {
  if (!m || typeof m !== 'object') return null;
  const connus = Number.isInteger(m.connus) && m.connus >= 0 ? m.connus : null;
  const inconnus = Number.isInteger(m.inconnus) && m.inconnus >= 0 ? m.inconnus : null;
  if (connus == null || inconnus == null) return null;
  const centimes = connus > 0 && Number.isInteger(m.centimes) && m.centimes > 0 ? m.centimes : null;
  if (connus > 0 && centimes == null) return null;
  // (29 déc., revue « ventes ») + les ventes dans une autre devise (eBay £ / $), chacune dans SA devise (jamais convertie) : [{ devise, montant }].
  const autres = Array.isArray(m.autresDevises) ? m.autresDevises.filter((a) => a && /^[A-Z]{3}$/.test(String(a.devise || '')) && String(a.devise) !== DEVISE_EUR && Number(a.montant) > 0).map((a) => ({ devise: String(a.devise), montant: Number(a.montant) })) : [];
  return { centimes, connus, inconnus, n: connus + inconnus, autres };
}

// (27 déc.) Les ventes d'un compte eBay en livres ou en dollars : un total PAR devise à côté des euros, jamais mélangés ni convertis.
// `rangs` : les rangées (`autreDevise: { v, devise }`). Rend [{ devise, montant }].
export function autresDevises(rangs) {
  const c = {};
  for (const r of (Array.isArray(rangs) ? rangs : [])) { const a = r && r.horsTotaux !== true && r.autreDevise; if (a && a.devise && Number(a.v) > 0) c[a.devise] = (c[a.devise] || 0) + Math.round(Number(a.v) * 100); }
  return Object.entries(c).map(([devise, x]) => ({ devise, montant: x / 100 }));
}

// Le texte du montant : « 612 € » (arrondi à l'euro, l'écriture des montants de l'app : src/format.js), « — » si rien de connu.
export function texteMontant(m) {
  if (!m || m.centimes == null) return '\u2014';
  return montant(m.centimes / 100, { centimes: 'jamais' });
}
