import { localeCourante } from '../i18n/index.js';
// ── src/ebay/recapSemaine.js — LA PART eBAY DU RÉCAP DE LA SEMAINE (9 déc. 2026, lot ebay-import-reussite) ──
// Dans le récap qui EXISTE déjà (l'écran « Ma semaine » et le bilan du dimanche soir en notification,
// api/_lib/bilan-semaine.js) : les ventes eBay de la semaine et l'argent qu'elles lui laissent.
// AUCUNE RÈGLE ICI (§11) : ce fichier ne fait que TRIER les lignes de `ventesFaites` (la règle « vendu » de l'app,
// dont api/_lib/ventes-regle.js est la copie refabriquée) sur la plateforme eBay et la fenêtre. Le montant d'une
// ligne eBay EST déjà « l'argent que tu reçois » (`montantRecuEbay` : totalDueSeller − frais eBay) ; une vente dont
// les frais ne sont pas lus (ou dans une autre devise) est une `nonComptee` : comptée parmi les ventes, hors du
// montant, et NOMMÉE (« au moins ») — jamais devinée.
// Couverture nommée : eBay pas lu ⇒ « pas su » (aucun nombre) ; les observateurs et les offres ne sont pas relus par
// le récap (ils se lisent en direct dans l'espace eBay) : l'écran le dit au lieu d'un faux zéro.
// Exécuté par scripts/audit-ebay-import-reussite.cjs (§R) et par le bilan serveur (api/_lib/bilan-semaine.js).
const estEbay = (l) => !!l && /^ebay$/i.test(String(l.plateforme || ''));
const dans = (ts, debut, fin) => Number.isFinite(ts) && ts >= debut && ts < fin;

//  lignes      : les lignes de `ventesFaites` (toutes plateformes) — null = ventes pas lues
//  nonComptees : les ventes faites dont l'argent ne se lit pas (avec leur `ts`)
//  ebayLu      : false si les commandes eBay n'ont pas pu être lues (le récap NOMME eBay)
//  debut, fin  : la fenêtre (ms) — fin exclue
// Rend { etat: 'su' | 'partiel' | 'pas-su' | 'rien', ventes, eur, sansMontant }.
//   'rien' : eBay lu, aucune vente eBay dans la fenêtre — le récap ne montre pas de part eBay.
export function partEbaySemaine({ lignes, nonComptees = [], ebayLu = true, debut, fin } = {}) {
  if (!Array.isArray(lignes) || ebayLu === false) return { etat: 'pas-su', ventes: null, eur: null, sansMontant: 0 };
  let n = 0, eur = 0;
  for (const l of lignes) if (estEbay(l) && dans(l.ts, debut, fin) && Number.isFinite(l.eur)) { n += 1; eur += l.eur; }
  let sansMontant = 0;
  for (const l of (Array.isArray(nonComptees) ? nonComptees : [])) if (estEbay(l) && (l.ts == null || dans(l.ts, debut, fin))) sansMontant += 1;
  if (!n && !sansMontant) return { etat: 'rien', ventes: 0, eur: 0, sansMontant: 0 };
  return { etat: sansMontant ? 'partiel' : 'su', ventes: n + sansMontant, eur: n ? Math.round(eur * 100) / 100 : null, sansMontant };
}

// La phrase de la notification (le bilan serveur est en français, comme `texteBilan`). Rien à dire ⇒ ''.
// Jamais « au moins 0 € » : un montant inconnu s'écrit « — ».
const euros = (x) => `${Number(x).toLocaleString(localeCourante(), { minimumFractionDigits: Number.isInteger(Number(x)) ? 0 : 2, maximumFractionDigits: 2 })} €`;
export function ligneEbaySemaine(p) {
  if (!p || p.etat === 'rien') return '';
  if (p.etat === 'pas-su') return 'eBay : ventes pas lues — ouvre l’app.';
  const qte = `${p.ventes} vente${p.ventes > 1 ? 's' : ''}`;
  const argent = p.eur != null && p.eur > 0 ? `${euros(p.eur)} pour toi` : '—';
  if (p.etat === 'partiel') return `eBay : ${qte} · ${p.eur != null && p.eur > 0 ? 'au moins ' + argent : argent} — frais pas lus pour ${p.sansMontant}.`;
  return `eBay : ${qte} · ${argent}.`;
}
