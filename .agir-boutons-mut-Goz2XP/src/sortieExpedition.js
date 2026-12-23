// ══════════════════════════════════════════════════════════════════════════════
//  UNE PAIRE VENDUE ET EXPÉDIÉE SORT TOUTE SEULE DU STOCK — LES CANDIDATS (14 déc. 2026)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (14 déc., feuille « Aller chercher » du N° 213, colis parti) : « VRM doit voir que j'ai expédié le colis et que
// l'article n'est plus dans le stock, elle doit l'enlever toute seule si ce n'est pas fait par nous ».
//
// La sortie existait (27 oct., `sortirPartisDuStock` ; 16 nov., `partieDuStock`) mais trois trous la laissaient muette
// sur une vente Vinted réellement partie (récit : docs/passation/historique-interface-stock.md, « 14 déc. ») :
//   1. LA VENTE SE BLOQUAIT ELLE-MÊME. Le garde « ce N° est encore porté par une annonce ou une vente à envoyer »
//      (`porteursNum`) compte une vente dont le statut de la LISTE dit encore « à expédier » (`needsBordereau`) — c'est
//      exactement le cas où la preuve du transporteur (e-mail de dépôt, prise en charge) devait la sortir : la vente
//      était son propre « porteur », la preuve ne servait jamais. Ici : un porteur qui EST cette vente (même n° de
//      transaction) ou SON annonce lue avant la vente (même identifiant, « à confirmer » ou masquée) ne bloque plus ;
//      tout autre porteur bloque toujours (une autre annonce, une autre vente, SON annonce encore lue en ligne).
//   2. « COLIS FAIT » MASQUAIT LA PREUVE. `raisonDepartVente` rend la PREMIÈRE raison : une vente cochée « Colis fait »
//      rendait 'colis-fait' (refusé pour le stock, décision du 27 oct.) et l'e-mail de dépôt de SON n° n'était jamais
//      regardé. Ici : la même règle, rejouée SANS les déclarations (`preuvesDepartStock`).
//   3. LE STATUT DE VINTED. « Le colis est prêt à être retiré au point relais », « en route », le champ machine
//      `transaction_user_status` (« completed », « waiting ») : partis pour toutes les autres règles de l'app,
//      pas pour le stock. Ici : `statutDitParti`.
// Et trois preuves PAR LE N° DE TRANSACTION (l'identité de la vente) acceptées : l'e-mail qui constate le départ
// ('email-tx'), la vente finalisée ('finalisee'), l'acheteur qui a reçu ('recue') — src/stockSortie.js.
//
// ⚠️ IDENTITÉ (§5) : la vente → son N° (`numDe`, la fiche de CETTE transaction), son annonce (`itemDe`, transaction →
//    item_id) ; jamais le titre. 50 paires au même titre : seule celle dont le colis est prouvé est candidate.
// ⚠️ « Pas su » ne vaut pas « oui » : aucune preuve lue ⇒ rien. Une vente annulée, un retour, une non réclamée ⇒ jamais.
// ⚠️ PUR : aucun accès au navigateur ni à la base. `scripts/audit-sortie-seule.cjs` exécute ces fonctions.

import { ventesPartiesParPreuve } from '../api/_lib/depart-vente.js';
import { partieDuStock, PREUVES_DEPART_STOCK } from './stockSortie.js';

// Le texte d'un statut déjà ramené au français (`statutFr`, src/statutVinted.js). L'ordre compte.
const PAS_PARTI = /annul|cancel|refus|rembours|retour|suspend|[ée]chou|non\s+r[ée]clam/i;
const ATTEND_ENVOI = /bordereau|paiement.*valid|[àa]\s+exp[ée]dier|en\s+attente\s+d.?(?:envoi|exp)/i;
export const COLIS_PARTI_STOCK = /achemin|en\s+transit|en\s+route|livr|remis\s+au|d[ée]pos|exp[ée]di[ée]|finalis|termin|pr[eê]t\s+[àa]\s+[eê]tre\s+retir/i;

// Le statut de la plateforme dit-il le colis PARTI ? Le texte d'abord (un « à expédier » ou un « annulé » l'emporte
// toujours), puis le champ machine : 'completed' (finalisée) et 'waiting' (en route, au relais — les retours et les
// non réclamées sont écartés par le texte) disent parti ; 'needs_action' ou rien ⇒ le texte seul.
export function statutDitParti(status, tus) {
  const s = String(status || '');
  const t = String(tus || '').toLowerCase();
  if (!s && !t) return false;
  if (PAS_PARTI.test(s)) return false;
  if (ATTEND_ENVOI.test(s)) return false;
  if (COLIS_PARTI_STOCK.test(s)) return true;
  return t === 'completed' || t === 'waiting';
}

// La preuve de départ de chaque vente, SANS les déclarations (« Colis fait », « expédié » à la main, « traité » au
// panneau) : sinon la première raison trouvée les masquait. Mêmes lectures que `ventesPartiesParPreuve` ; seules les
// raisons admises pour le stock restent (`PREUVES_DEPART_STOCK`). Map tx → raison.
export function preuvesDepartStock(args = {}) {
  const m = ventesPartiesParPreuve({ ...args, shipDone: {}, bordsShipped: {}, panelBordsDone: {} });
  const out = new Map();
  for (const [tx, r] of m) if (r && PREUVES_DEPART_STOCK.includes(r.type)) out.set(String(tx), r);
  return out;
}

// Un AUTRE porteur du N° (une autre annonce présente, une autre vente à envoyer, une vente annulée revenue) ?
// Ni cette vente (même n° de transaction) ni SON annonce périmée (même identifiant) ; une case du garage ne compte pas.
export function porteurAutre(porteurs, { tx = '', item = null } = {}) {
  const t = String(tx || ''), it = item == null || item === '' ? '' : String(item);
  return (Array.isArray(porteurs) ? porteurs : []).some((p) => {
    if (!p || p.type === 'garage') return false;
    if (p.type === 'vente' && t && String(p.id || '') === t) return false;
    // SON annonce « à confirmer » (lecture du dressing de plus de 24 h) ou masquée : une lecture plus vieille que la vente.
    // SON annonce lue EN LIGNE dans la lecture fraîche contredit la vente : « pas su », rien ne bouge (banc stock-partis N°44).
    if (p.type === 'annonce' && it && String(p.id || '') === it && (p.aConfirmer || p.masquee)) return false;
    return true;
  });
}

// Les candidats Vinted à la sortie, par CLÉ de N°. Chaque fonction est passée par l'écran (ses règles, une fois) :
//   ventes      les ventes Vinted lues
//   annulee(o)  annulée / retour / non réclamée (PAS_UNE_VENTE)
//   statut(o)   le statut de la plateforme dit parti (`statutDitParti` sur le statut et le champ machine)
//   raison(tx)  la preuve de départ de CETTE transaction (`preuvesDepartStock`), ou null
//   numDe(o)    le N° de CETTE vente (sa fiche), jamais deviné
//   itemDe(o)   l'identifiant de SON annonce (transaction → item_id), ou null
//   porteurs    { [cle]: [{ type, id }] } — qui porte chaque N° (annonces présentes, ventes à envoyer, garage)
//   cle         la clé d'un N° (`cleNum`)
// Rend Map cle → { cle, num, tx, titre, statut, plateforme, auto, depotAt, preuve }.
export function candidatsVinted({ ventes, annulee, statut, raison, numDe, itemDe, porteurs = {}, cle }) {
  const out = new Map(), bloques = new Set();
  for (const o of (Array.isArray(ventes) ? ventes : [])) {
    if (!o || o.transaction_id == null || !String(o.status || '')) continue;
    const tx = String(o.transaction_id);
    const an = !!annulee(o);
    const st = !an && statut(o) === true;
    const r = an ? null : (raison(tx) || null);
    if (!partieDuStock({ statutParti: st, annulee: an, raison: r })) continue;
    const num = numDe(o); const k = cle(num || ''); if (!k) continue;
    if (porteurAutre(porteurs[k], { tx, item: itemDe(o) })) { bloques.add(k); continue; }
    const depotAt = r && Number.isFinite(Number(r.at)) && r.at != null ? Number(r.at) : null;
    out.set(k, { cle: k, num: String(num), tx, titre: o.title || '', plateforme: 'Vinted', auto: true, depotAt,
      statut: st ? String(o.status || '') : '', preuve: st ? 'statut' : r.type });
  }
  for (const k of bloques) out.delete(k);   // deux ventes au même N°, l'une encore à envoyer : rien ne bouge
  return out;
}

// Combien de paires sont sorties TOUTES SEULES aujourd'hui (le journal `vrm_stock_sortis`, jour de Paris de l'appareil).
export function sortiesSeulesDuJour(journal, maintenant = Date.now()) {
  const d = new Date(maintenant); d.setHours(0, 0, 0, 0); const debut = d.getTime();
  return Object.values(journal && typeof journal === 'object' ? journal : {}).filter((x) => x && x.auto === true && Number(x.at) >= debut && Number(x.at) <= maintenant + 60000).length;
}
