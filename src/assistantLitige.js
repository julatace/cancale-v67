// ════════════════════════════════════════════════════════════════════════════
//  L'ASSISTANT « LITIGE ET RETOUR » D'UNE VENTE (9 déc., validé par Julien)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « quand un acheteur ouvre un litige ou un retour, VRM montre la date limite pour répondre, rassemble les
// preuves déjà connues, et guide pas à pas jusqu'à la fin : réponse, retour du colis suivi, puis remise en stock de la
// paire avec SON numéro ».
//
// Ce module NE RE-DÉCIDE RIEN (§5, une règle par notion) — il assemble, pour UNE carte :
//   · la carte et ses preuves : src/litigesEcran.js (`litigesDesVentes`, `preuvesVente`) — la vente est en litige
//     seulement si PROUVÉ (src/litiges.js) ;
//   · le pas à pas d'avant : src/retourPasAPas.js (`pasAPasVente` : délais avec leur source, étape, « Paire revenue ») ;
//   · le colis RETOUR : `retour.suiviRetour` (api/_lib/retour-vente-suivi.js `suiviRetourVente`, n° par identité,
//     arrivée PROUVÉE) posé par src/retoursStock.js `retoursEnCours` sur la ligne de CETTE transaction ;
//   · le colis ALLER : la frise prouvée de la vente (src/friseProuvee.js), ses étapes FAITES seulement ;
//   · les messages : `echangesDossier` (src/dossierLitige.js) de la conversation de CETTE transaction (égalité exacte) ;
//   · le format du colis : `package_size` que Vinted a posé sur la commande (MESURÉ le 9 déc. sur les 9 transactions en
//     retour ou suspendues : `transaction.order.package_size.{title, weight_description}`, ex. « Moyen » · « 1 kg ») —
//     c'est le FORMAT choisi et son poids MAXIMUM, jamais un poids pesé (dit comme tel).
//
// LA DATE LIMITE (trois états, §5) :
//   · LUE : celle de l'e-mail Vinted ou d'eBay (`c.limiteTexte`, src/litiges.js) — « Réponds avant le 14 nov. » ;
//   · ESTIMÉE : une fois le colis retour ARRIVÉ (preuve datée : transporteur, e-mail du même n°, ou SON « Reçu »), la
//     règle de Vinted mesurée dans ses e-mails (« dans les 2 jours qui suivent la réception… ») donne une date : elle est
//     TOUJOURS dite « estimation » (data-assistant-limite="estimee"), jamais présentée comme lue ;
//   · PAS SUE : « — » et SA raison (Vinted ne l'écrit pas dans la transaction — mesuré le 9 déc., aucun champ de date
//     limite ; le délai de 2 jours ne court qu'à l'arrivée ; arrivée sans date).
// Mesuré le 9 déc. (lecture seule, projections) : Leboncoin 16 ventes (done/validation/cancelled), Vestiaire 3 ventes
// (aucun statut de litige), eBay 0 commande — aucune forme de litige ni de retour vue sur ces sites : l'écran le dit
// (« jamais vu », src/litigesEcran.js), l'assistant ne s'ouvre que sur une carte PROUVÉE (Vinted, eBay).
//
// LES ÉTAPES (une seule « là » à la fois, la première qui n'est pas faite) :
//   repondre → retour (le colis revient, suivi) → verifier (la paire reçue, signaler un problème AVANT le remboursement)
//   → stock (remise en stock sous SON N° — `remiseEnStock` de l'app, jamais un N° neuf ; sans N° relié par identité :
//   le geste est éteint et dit pourquoi).
// Les gestes : des LIENS (la conversation, la page du transporteur — SON toucher ouvre le site, VRM n'envoie rien à
// Vinted) et « Paire revenue » (une écriture de VRM seulement). Aucune action Vinted ici : rien à faire passer par
// `peutAgir`.
// Module PUR (aucune lecture, aucune horloge hors `maintenant`). Exécuté par scripts/audit-assistant-litige.cjs.

import { SIGNALER_JOURS_VINTED } from './retourPasAPas.js';

const str = (v) => String(v == null ? '' : v);
const msDe = (v) => { if (v == null || v === '') return null; const n = typeof v === 'number' ? v : Date.parse(str(v)); return Number.isFinite(n) ? n : null; };
const JOUR = 864e5;

export const ETAPES_ASSISTANT = Object.freeze(['repondre', 'retour', 'verifier', 'stock']);
export const PREUVES_ASSISTANT = Object.freeze(['photo', 'messages', 'suiviAller', 'suiviRetour', 'colis', 'bordereau', 'carton']);

// L'arrivée du colis retour : { at, source } ou null. Se PROUVE (transporteur, e-mail du même n°, SON « Reçu ») — jamais
// déduite d'une absence ni de « Commande livrée ! » seul (règle de api/_lib/retour-vente-suivi.js, déjà appliquée).
export function arriveeRetour(retour) {
  if (!retour) return null;
  const sv = retour.suiviRetour || null;
  if (sv && sv.arrive) return { at: msDe(sv.arriveAt), source: sv.arriveSource || 'transporteur' };
  if (retour.recu) return { at: msDe(retour.recuLe), source: retour.recuPreuve || 'toi' };
  // Remis en stock sans arrivée datée (une remise d'avant ; `remis.at` peut être le début du retour) : arrivé, date pas sue.
  if (retour.remis) return { at: null, source: 'stock' };
  return null;
}

// L'échéance ESTIMÉE de la vérification (arrivée datée + 2 j), en ms, ou null.
const echeanceVerif = (arr) => (arr && arr.at != null ? arr.at + SIGNALER_JOURS_VINTED * JOUR : null);
// La vérification est finie : remis en stock ET (SON toucher l'a remis, ou l'échéance estimée est passée). Une remise
// AUTOMATIQUE (arrivée prouvée ⇒ stock, src/retoursStock.js) laisse la fenêtre de 2 jours ouverte : il peut encore signaler.
function verifFinie(retour, arr, maintenant) {
  if (!retour || !retour.remis) return false;
  if (!retour.remis.auto) return true;
  const e = echeanceVerif(arr);
  return e == null || (Number.isFinite(maintenant) && maintenant > e);
}

// LA DATE LIMITE à montrer en tête. `c` : la carte ; `retour` : la ligne du retour (ou null) ; `maintenant` : l'horloge.
// Rend { etat: 'lue'|'estimee'|'passu'|'fini', quoi: 'repondre'|'verifier'|'stock', texte, at, source, raison }.
export function limiteAssistant({ c, retour = null, maintenant } = {}) {
  const vinted = ((c && c.plateforme) || 'vinted') === 'vinted';
  const arr = arriveeRetour(retour);
  if (verifFinie(retour, arr, maintenant)) return { etat: 'fini', quoi: 'stock', texte: '', at: null, source: '', raison: '' };
  if (arr && vinted) {
    if (arr.at == null) return { etat: 'passu', quoi: 'verifier', texte: '', at: null, source: 'regle-vinted', raison: 'arrivee-sans-date' };
    return { etat: 'estimee', quoi: 'verifier', texte: '', at: new Date(echeanceVerif(arr)).toISOString(), source: 'regle-vinted', raison: arr.source };
  }
  if (c && c.limiteTexte) return { etat: 'lue', quoi: 'repondre', texte: str(c.limiteTexte), at: c.limite || null, source: c.plateforme === 'ebay' ? 'ebay' : 'email', raison: '' };
  if (retour && vinted) return { etat: 'passu', quoi: 'verifier', texte: '', at: null, source: 'regle-vinted', raison: 'pas-arrive' };
  return { etat: 'passu', quoi: 'repondre', texte: '', at: null, source: 'non-ecrite', raison: 'non-ecrite' };
}

// Le format du colis lu sur la commande (`package_size`) : { titre, poids } ou null (pas lu) / false (lu, absent).
export function formatColis(ps) {
  if (ps === undefined) return undefined;
  if (ps === null) return null;
  if (!ps || typeof ps !== 'object') return false;
  const titre = str(ps.title || ps.titre).trim().slice(0, 40);
  const poids = str(ps.weight_description || ps.poids).trim().slice(0, 20);
  return titre || poids ? { titre, poids } : false;
}

// LES PREUVES rassemblées, une ligne chacune : { cle, etat: 'ok'|'aucun'|'encours'|'passu', ... }.
//   frise    : la frise prouvée de l'aller (`friseProuvee`) ou null (pas sue) ;
//   echanges : `echangesDossier(...)` — undefined en lecture · null pas lus · [] aucune conversation lue · liste ;
//   colis    : `formatColis(...)` (undefined · null · false · { titre, poids }).
export function preuvesAssistant({ c, retour = null, frise, echanges, colis } = {}) {
  const P = (c && c.preuves) || {};
  const out = [];
  const ph = P.photo || {};
  out.push(ph.etat === 'ok' ? { cle: 'photo', etat: 'ok', src: str(ph.src) } : { cle: 'photo', etat: 'aucun' });
  if (echanges === undefined) out.push({ cle: 'messages', etat: 'encours' });
  else if (echanges === null) out.push({ cle: 'messages', etat: 'passu' });
  else if (!echanges.length) out.push({ cle: 'messages', etat: 'aucun', n: 0 });
  else { const der = echanges[echanges.length - 1] || {}; out.push({ cle: 'messages', etat: 'ok', n: echanges.length, dernier: { de: str(der.de), quand: str(der.quand), texte: str(der.texte).slice(0, 160) } }); }
  // L'ALLER : le n° de SON bordereau (preuves de la carte) et les étapes FAITES de la frise, datées si elles le sont.
  const su = P.suivi || {};
  const etapesAller = frise && Array.isArray(frise.etapes) ? frise.etapes.filter((e) => e && e.etat === 'fait').map((e) => ({ cle: str(e.cle), label: str(e.label), at: e.t != null ? msDe(e.t) : null })) : null;
  if (su.etat === 'ok' || su.etat === 'passu' || su.etat === 'encours') out.push({ cle: 'suiviAller', etat: su.etat, n: str(su.n), statut: str(su.statut), etapes: etapesAller || [] });
  else out.push(etapesAller && etapesAller.length ? { cle: 'suiviAller', etat: 'ok', n: '', statut: '', etapes: etapesAller } : { cle: 'suiviAller', etat: frise === null ? 'passu' : 'aucun', n: '', statut: '', etapes: [] });
  // LE RETOUR : seulement le colis relié à CETTE transaction par la règle d'identité (n° jamais celui de l'aller).
  const sv = retour && retour.suiviRetour;
  if (!retour) out.push({ cle: 'suiviRetour', etat: 'aucun', raison: 'pas-de-retour' });
  else if (!sv) out.push({ cle: 'suiviRetour', etat: 'passu', raison: 'pas-lu' });
  else if (sv.raison === 'en-cours') out.push({ cle: 'suiviRetour', etat: 'encours', raison: 'en-cours' });
  else out.push({ cle: 'suiviRetour', etat: sv.suivi ? 'ok' : 'passu', raison: str(sv.raison), n: str(sv.suivi), transporteur: str(sv.transporteur), etape: str(sv.etape),
    etapes: (Array.isArray(sv.etapes) ? sv.etapes : []).map((e) => ({ cle: str(e.cle), fait: !!e.fait, at: msDe(e.at) })) });
  if (colis === undefined) out.push({ cle: 'colis', etat: 'encours' });
  else if (colis === null) out.push({ cle: 'colis', etat: 'passu' });
  else if (colis === false) out.push({ cle: 'colis', etat: 'aucun' });
  else out.push({ cle: 'colis', etat: 'ok', titre: colis.titre, poids: colis.poids });
  const bd = P.bordereau || {};
  out.push({ cle: 'bordereau', etat: bd.etat === 'ok' ? 'ok' : 'aucun', at: bd.at || null });
  const ca = P.carton || {};
  out.push({ cle: 'carton', etat: ca.etat === 'ok' ? 'ok' : ca.etat === 'passu' ? 'passu' : ca.etat === 'encours' ? 'encours' : 'aucun' });
  return out;
}

// LES ÉTAPES DU GUIDE. `p` : `pasAPasVente(c, { retour })` (étape, « Paire revenue », lien pour contester).
// Rend [{ cle, etat: 'fait'|'la'|'avenir', geste }] — geste : { type: 'lien', url, quoi } · { type: 'revenue', possible,
// num, raison } · null. La SEULE « là » est la première étape pas faite.
export function etapesAssistant({ c, p, retour = null, lienRetour = null, maintenant } = {}) {
  const arr = arriveeRetour(retour);
  const remis = !!(retour && retour.remis) || (p && p.revenue && p.revenue.raison === 'deja-remise');
  const fait = {
    repondre: !!retour,                        // un retour accepté/initié : la réponse a eu lieu (la transaction a avancé)
    retour: !!arr || remis,
    // vérifiée : SON toucher l'a remise en stock, ou la fenêtre estimée d'une remise automatique est passée
    verifier: verifFinie(retour, arr, maintenant) || (remis && !(retour && retour.remis)),
    stock: remis,
  };
  const conv = p && p.contester ? p.contester.url : (c && c.geste && c.geste.url) || '';
  const gestes = {
    repondre: conv ? { type: 'lien', url: conv, quoi: 'repondre' } : null,
    retour: lienRetour ? { type: 'lien', url: lienRetour, quoi: 'suivre' } : null,
    // « Pas la bonne paire / abîmée » : SA conversation, à signaler AVANT le remboursement (même avant l'arrivée : il peut
    // ouvrir le colis avant que le suivi le dise arrivé).
    verifier: conv ? { type: 'lien', url: conv, quoi: 'signaler' } : null,
    stock: p && p.revenue ? { type: 'revenue', possible: !!p.revenue.possible, num: str(p.revenue.num), raison: str(p.revenue.raison) } : null,
  };
  const la = ETAPES_ASSISTANT.find((k) => !fait[k]) || null;
  // Le colis est arrivé : vérifier ET remettre en stock se font ensemble (SON toucher « Paire revenue » après avoir regardé).
  // Un geste n'est montré que sur l'étape « là » — et, dès qu'un colis retour existe, « signaler » et « Paire revenue »
  // restent à portée (il peut ouvrir le colis avant que le suivi le dise arrivé : SON toucher fait foi, §5 « Reçu »).
  return ETAPES_ASSISTANT.map((k) => {
    const etat = fait[k] ? 'fait' : k === la ? 'la' : (la === 'verifier' && k === 'stock' ? 'la' : 'avenir');
    const visible = etat === 'la' || (!!retour && etat !== 'fait' && (k === 'verifier' || k === 'stock'));
    return { cle: k, etat, geste: visible ? gestes[k] : null };
  });
}

// L'ASSEMBLAGE : ce que la feuille montre.
export function assistantLitige({ c, p, retour = null, frise, echanges, colis, lienRetour = null, maintenant } = {}) {
  if (!c || !p) return null;
  const limite = limiteAssistant({ c, retour, maintenant });
  const etapes = etapesAssistant({ c, p, retour, lienRetour, maintenant });
  const preuves = preuvesAssistant({ c, retour, frise, echanges, colis });
  const prochaine = (etapes.find((e) => e.etat === 'la') || {}).cle || 'fini';
  const nPreuves = preuves.filter((x) => x.etat === 'ok').length;
  return { limite, etapes, preuves, prochaine, nPreuves };
}
