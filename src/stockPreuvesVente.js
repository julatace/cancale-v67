// ════════════════════════════════════════════════════════════════════════════
//  LE STOCK NE PROPOSE JAMAIS UNE PAIRE PROUVÉE VENDUE (3 déc. 2026, lot stock-juste)
// ════════════════════════════════════════════════════════════════════════════
// Julien, 3 déc. : « j'ai encore des numéros et des paires de chaussures que tu me proposes qui ont été vendus depuis
// maintenant plus de 2 semaines ». Mesuré dans le code (pas de base) : l'écran Annonces retire de sa grille une annonce
// PROUVÉE vendue par TROIS preuves (`garderAnnonce`) — sa vente Vinted lue (`identiteAnnonce`), l'e-mail de vente relié
// par identité (`vinted_annonces_email_sold`, synchronisée), « Vendue » marquée par SON clic (`vinted_annonces_vendues`,
// synchronisée). Le Stock, lui, ne lisait que le dressing (lecture la plus récente) et des N° vendus de 60 jours : depuis
// que la liste des commandes Vinted ne se relit plus (23 nov.), une annonce vendue que le dressing montrait encore
// (compte pas relu, « à confirmer », ou lecture d'avant la vente) restait « à ranger » / « présente », et la liste des
// paires présentes publiée par Annonces (`vinted_nums_physiques`) la gardait aussi.
// ⇒ UNE règle, celle d'Annonces : les identifiants d'annonce prouvés vendus (§5 « Vendue se prouve ») — jamais un titre,
//    jamais une absence. Le Stock les retire de ses annonces actuelles et allume leur case « vendue » (à sortir) ; la
//    publication des paires présentes les retire, sauf une vente Vinted LUE encore à expédier (la paire est chez lui).
// Module PUR : l'écran Stock, l'écran Annonces et scripts/audit-stock-vendues.cjs exécutent les MÊMES fonctions.

const ens = (x) => {
  if (x instanceof Set) return [...x];
  if (Array.isArray(x)) return x;
  return [];
};

// Les identifiants d'annonce PROUVÉS vendus. Chaque source : Set | tableau | null (pas lue ⇒ n'apporte rien, n'efface rien).
//   ventes  : annonces des ventes Vinted lues (non annulées), par `identiteAnnonce`
//   email   : `vinted_annonces_email_sold` (e-mail de vente relié par identité : transaction → annonce, bordereau)
//   manuels : `vinted_annonces_vendues` (« Vendue », SON clic)
export function idsVendusPreuves({ ventes = null, email = null, manuels = null } = {}) {
  const s = new Set();
  for (const src of [ventes, email, manuels]) for (const id of ens(src)) { const k = String(id == null ? '' : id).trim(); if (k) s.add(k); }
  return s;
}

// Les N° des annonces prouvées vendues (pour allumer leur case « vendue »), SAUF un N° porté par une annonce encore
// actuelle (une paire republiée garde le N° de l'ancienne, src/repriseNumero.js : l'ancienne vendue n'éteint jamais la
// nouvelle). `fiches` : `vinted_annonce_numeros` ; `actuelles` : Set de clés N° des annonces actuelles (null = pas su ⇒ rien).
export function numerosVendusParIdentite({ ids, fiches, actuelles, cle }) {
  const s = new Set();
  if (!(actuelles instanceof Set)) return s;
  for (const id of ens(ids)) {
    const f = fiches && fiches[String(id)];
    const k = f && f.numero != null ? cle(String(f.numero)) : '';
    if (k && !actuelles.has(k)) s.add(k);
  }
  return s;
}

// Les annonces PRÉSENTES (en ligne, à confirmer, masquées sur l'étagère) moins celles prouvées vendues.
export function sansVendues(annonces, idsVendus) {
  const v = idsVendus instanceof Set ? idsVendus : new Set(ens(idsVendus).map(String));
  return ens(annonces).filter((it) => it && it.id != null && !v.has(String(it.id)));
}
