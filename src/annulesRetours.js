// ════════════════════════════════════════════════════════════════════════════
//  « ANNULÉS ET RETOURS » — Achats (8 déc. 2026). Julien : « mets aussi les annulés avec ceux qui n'ont pas été récupérés et qui
//  sont retournés au vendeur, comme ça c'est plus carré ».
//  UN bloc, deux sortes de lignes, AUCUNE règle neuve :
//    · RETOUR : un colis pas retiré, reparti chez le vendeur — LA ligne de `suiviRetourAchat` (src/argentARevenir.js : le départ
//      PROUVÉ par identité, le remboursement LU) ;
//    · ANNULÉ : un achat que LA règle du coût dit sans coût (src/registres.js `achatAnnule` : statut Vinted « annulé / remboursé /
//      refusé », posé aussi par `avecRemboursements` quand SA transaction dit annulée ou qu'un e-mail de SON n° prouve le
//      remboursement entier). Vinted rembourse une commande annulée : la règle du coût la compte REMBOURSÉE, ce bloc aussi.
//  Chaque achat une fois (par SON n° de transaction) : le retour prime. Rien n'est rangé ici par ressemblance.
//  Le total : « à revenir » = LA somme d'`argentARevenir` (les retours pas encore remboursés, sur ce qui est SU ; « au moins » et
//  combien ne sont pas sus) — un annulé est déjà remboursé, il ne s'y ajoute jamais.
//  Module PUR, exécuté par scripts/audit-annules-retours.cjs (avec mutations).
// ════════════════════════════════════════════════════════════════════════════
import { achatAnnule } from './registres.js';
import { argentARevenir } from './argentARevenir.js';

const str = (v) => (v == null ? '' : String(v));
const cents = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Math.round(Number(v) * 100));
const ms = (v) => { if (v == null || v === '') return null; if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? v : null; const t = Date.parse(String(v)); return Number.isFinite(t) && t > 0 ? t : null; };
export const JOURS_RECENTS = 30;

// retours : les lignes de `suiviRetourAchat` (+ `o`) — undefined en lecture, null pas su ;
// achats : `buysBase` (les achats lus, remboursements posés) ; remb : (tx) → l'e-mail de remboursement { montant, at } ou null ;
// paye : (o) → ce qu'il a payé (€) ou null.
// Rend { lignes, total } ou undefined (en lecture). Chaque ligne : { tx, sorte: 'annule' | 'retour', etat: 'attente' | 'partiel' |
// 'rembourse', o, payeC, montantC (ce qui revient ou est revenu ; null = pas su), at (la date LUE la plus parlante), recent }.
export function annulesEtRetours({ retours, achats, remb = null, paye = null, maintenant = Date.now() } = {}) {
  if (retours === undefined || !Array.isArray(achats)) return undefined;
  const depuis = maintenant - JOURS_RECENTS * 86400000;
  const lignes = [];
  const vus = new Set();
  for (const x of Array.isArray(retours) ? retours : []) {
    if (!x || !x.tx || vus.has(x.tx)) continue;
    vus.add(x.tx);
    const etat = x.etat === 'rembourse' ? 'rembourse' : x.etat === 'partiel' ? 'partiel' : 'attente';
    const at = (x.rembourse && x.rembourse.at) ?? x.retourAt ?? ms(x.o && x.o.date);
    lignes.push({ tx: x.tx, sorte: 'retour', etat, o: x.o || null, payeC: x.payeC, montantC: etat === 'rembourse' ? x.rembourse.c : x.attenduC, at, estime: (x.rembourse && x.rembourse.estime) || null, suivi: x });
  }
  for (const o of achats) {
    if (!o || o.transaction_id == null) continue;
    const tx = str(o.transaction_id);
    if (vus.has(tx) || !achatAnnule(o)) continue;
    vus.add(tx);
    let r = null; try { r = typeof remb === 'function' ? remb(tx) : null; } catch (_) { r = null; }
    let p = null; try { p = typeof paye === 'function' ? paye(o) : null; } catch (_) { p = null; }
    const payeC = cents(p);
    const lu = r && cents(r.montant) != null ? cents(r.montant)
      : o._rembourse && typeof o._rembourse === 'object' && cents(o._rembourse.montant) != null ? cents(o._rembourse.montant)
        : Number.isSafeInteger(o._rembourseC) ? o._rembourseC : null;
    const at = (r ? ms(r.at) : null) ?? ms(o.date);
    lignes.push({ tx, sorte: 'annule', etat: 'rembourse', o, payeC, montantC: lu ?? payeC, at, estime: null, suivi: null });
  }
  for (const l of lignes) l.recent = l.etat !== 'rembourse' || (l.at != null && l.at >= depuis);
  // Ce qui attend son argent d'abord, puis le plus récent.
  lignes.sort((a, b) => (a.etat === 'rembourse') - (b.etat === 'rembourse') || (b.at || 0) - (a.at || 0));
  const T = Array.isArray(retours) ? argentARevenir(retours) : null;
  return { lignes, total: T, retoursPasSus: retours === null };
}
