// ── src/ebay/offreCarte.js — LA CARTE D'UNE OFFRE eBAY (24 déc. 2026, lot ebay-finitions2, points 19, 22, 24, 25) — RÈGLES PURES ──
// Julien (24 déc.) : « fais toutes les finitions eBay ». Pour trancher une offre, il faut voir « 80 € sur 120 €, −33 % » ; contre-
// proposer en UN toucher (son prix mini, le mi-chemin) ; être prévenu sous son prix mini, que ce soit pour accepter OU contre-
// proposer ; lire ce qui est vraiment parti (« Refus envoyé », « Contre-offre de 90 € envoyée »).
// Rien n'est inventé : le prix de l'annonce est LU chez eBay (api/_lib/ebay-gestion.js `offresEbay`), le prix mini est SON repère
// lu par identité (src/ebay/espace.js `reperesOffre`) ; le mi-chemin est un calcul sur ces deux nombres, aucune IA (§2.9).
// Une devise qui diffère ⇒ rien (jamais converti) ; le prix mini est rangé en euros ⇒ seulement pour une offre en euros.
import { centimes } from '../beneficePaire.js';

const memeDevise = (o) => !!(o && /^[A-Z]{3}$/.test(o.currency || '') && o.deviseAnnonce === o.currency);

// « sur 120 €, −33 % » : { annonceC, pct } ou null (prix de l'annonce pas lu, autre devise, montants illisibles).
export function ecartOffre(o) {
  if (!memeDevise(o)) return null;
  const offreC = centimes(o.price), annonceC = centimes(o.prixAnnonce);
  if (!(offreC > 0) || !(annonceC > 0)) return null;
  return { annonceC, offreC, pct: Math.round(((offreC - annonceC) / annonceC) * 100) };
}

// Les puces de contre-offre : son prix mini, puis le mi-chemin entre l'offre et le prix de l'annonce. Une puce n'est gardée que
// si elle est AU-DESSUS de l'offre reçue (eBay refuse une contre-offre en dessous) et SOUS le prix de l'annonce quand il est lu.
// `miniC` : son prix mini en centimes d'euro (ou null). Rend [{ cle: 'mini' | 'mi', c }] sans doublon.
export function pucesContre(o, miniC = null) {
  const offreC = centimes(o && o.price);
  if (!(offreC > 0)) return [];
  const e = ecartOffre(o);
  const out = [];
  const ok = (c) => Number.isInteger(c) && c > offreC && (!e || c < e.annonceC) && !out.some((x) => x.c === c);
  if (Number.isInteger(miniC) && miniC > 0 && o.currency === 'EUR' && ok(miniC)) out.push({ cle: 'mini', c: miniC });
  if (e) { const mi = Math.floor((offreC + e.annonceC) / 2); if (ok(mi)) out.push({ cle: 'mi', c: mi }); }
  return out;
}

// Sous son prix mini ? (la même garde pour Accepter et pour une contre-offre) — seulement en euros, mini lu.
export function sousMini(montantC, devise, miniC) {
  return Number.isInteger(miniC) && miniC > 0 && devise === 'EUR' && Number.isInteger(montantC) && montantC < miniC;
}

// Ce qui est vraiment parti, en clé : jamais « acceptée » pour un refus ou une contre-offre.
export const cleSucces = (decision) => (decision === 'Accept' ? 'ebf2.offre.ok.accept' : decision === 'Decline' ? 'ebf2.offre.ok.refus' : 'ebf2.offre.ok.contre');
export const MOT_MAX = 250;
