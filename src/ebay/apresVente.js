// ════════════════════════════════════════════════════════════════════════════
//  eBAY APRÈS LA VENTE — LES RÈGLES PURES (11 déc. 2026, lot ebay-apres-vente — Julien : « on met absolument tout »)
//  Récit, état des lieux et preuves : docs/passation/2026-12-11-ebay-apres-vente.md.
//
//  Aucun appel, aucune écriture : l'écran (src/ebay/ApresVenteFeuilles.jsx, Ce matin de Ma journée, Chiffres eBay) et
//  l'audit (scripts/audit-ebay-apres-vente-11dec.cjs) exécutent CES fonctions.
//
//  1 · CE QU'eBAY ATTEND DE TOI, ET POUR QUAND (`aRepondreEbay`) — retours (Post-Order `return/search`, `sellerResponseDue`)
//      et litiges (Fulfillment `payment_dispute_summary`, Post-Order `inquiry` et `casemanagement`), TELS QUE LUS CHEZ eBAY :
//      · une ligne n'existe que si eBay DIT que c'est au vendeur d'agir : retour `RETURN_REQUESTED` ou avec une date de
//        réponse due écrite par eBay ; litige dans un état « à toi » (la règle de `litigesOuverts`, src/ebay/tableau.js) ;
//      · la date limite est CELLE d'eBay (`limite`, `repondreAvant`) — jamais calculée, jamais « vente + N jours » ;
//        absente ⇒ `limite: null` (« délai non lu ») ;
//      · un compte ou une partie pas lue est NOMMÉE (`ko`) ; rien de lu du tout ⇒ null (« pas su », jamais « rien »).
//  2 · VENDUE AILLEURS, ENCORE ACHETABLE SUR eBAY (`encoreSurEbay`) — le contrôle :
//      · la liste publiée par l'app (`vrm_retirer_partout`, src/retirerPartout.js : vente PROUVÉE ailleurs, IDENTITÉ seulement —
//        SKU `VRM-{n°}`, lien posé ; jamais le titre) ;
//      · la DERNIÈRE lecture d'eBay de CHAQUE compte (`ebay_listings` : `qty` = QuantityAvailable de GetMyeBaySelling) :
//        une annonce de la liste encore là avec une quantité ≥ 1 est ACHETABLE — même si le journal de VRM dit « en pause »
//        (une pause défaite chez eBay, une fin refusée) : eBay a le dernier mot ;
//      · « pas su » n'est jamais « retirée » : compte pas lu, lecture de plus de 24 h, quantité illisible ⇒ `aVerifier` ;
//      · `pasSurs` (peut-être une autre paire remise en vente) ⇒ JAMAIS de geste automatique : dit, SON toucher.
//  3 · L'ARGENT D'UNE VENTE (`argentVenteEbay`) : prix (articles, `priceSubtotal`, sans le port — §2.8), frais eBay, reçu
//      (la règle `montantRecuEbay`, jamais refaite ici), bénéfice (la publication de l'écran Ventes `vrm_sources_ventes`,
//      règle unique `ventesAutresBenefice` ; prix d'achat inconnu ⇒ null) et date du versement (lue chez eBay).
//      Frais inconnus, autre devise ⇒ `null` partout où ça compte, et la raison — jamais 0,00 €.
// ════════════════════════════════════════════════════════════════════════════
import { litigesOuverts } from './tableau.js';

// <ebay-encore-regle> — recopié tel quel pour le serveur (api/_lib/ebay-encore-regle.js) par
// `node scripts/_recopie-ebay-encore.cjs --recopie` ; le contrôle horaire app fermée (api/_lib/ebay-encore-serveur.js) l'exécute.
const str = (v) => (v == null ? '' : String(v));
export const LECTURE_MAX_MS = 24 * 3600000;   // une lecture eBay plus vieille ne prouve plus rien

// ── 2 · VENDUE AILLEURS, ENCORE ACHETABLE SUR eBAY ───────────────────────────
// `liste`    : `vrm_retirer_partout` ({ items, pasSurs, at }) — null/absente ⇒ pas su.
// `lectures` : [{ compte, items: [annonces ebay_listings] | undefined (illisible), at: ms de la lecture, complet }] ; null ⇒ pas su.
//              `complet !== true` : la lecture n'a pas tout parcouru — une ABSENCE n'y prouve rien (« lecture-incomplete »).
// `journal`  : itemId → dernière entrée de `ebay_retraits_auto` (`journalEbayParId`) ; {} si aucune.
// Rend null (pas su) · { ecarts, aVerifier, pasSurs, ok: n annonces vérifiées retirées }.
//   ecart     : { num, itemId, compte, venduSur, qty, journal: 'pause'|'fin'|'' , geste: 'retirer' }
//   aVerifier : { num, itemId, compte, venduSur, raison: 'compte-pas-lu'|'lecture-ancienne'|'lecture-incomplete'|'quantite-pas-lue' }
export function encoreSurEbay({ liste, lectures, journal = {}, maintenant = Date.now() } = {}) {
  if (!liste || typeof liste !== 'object' || !Array.isArray(liste.items) || !Array.isArray(lectures)) return null;
  const parId = new Map(), comptesLus = new Map(), luA = new Map();
  for (const l of lectures) {
    if (!l) continue;
    const c = str(l.compte || 'principal');
    if (!Array.isArray(l.items)) { comptesLus.set(c, 'pas-lu'); continue; }
    const at = Number(l.at);
    luA.set(c, at);
    comptesLus.set(c, !(Number.isFinite(at) && maintenant - at <= LECTURE_MAX_MS && at <= maintenant + 120000) ? 'ancien' : l.complet === true ? 'frais' : 'partiel');
    for (const a of l.items) if (a && a.itemId != null) parId.set(str(a.itemId), { a, compte: c });
  }
  const ecarts = [], aVerifier = [], pasSurs = [];
  let ok = 0;
  const j = journal && typeof journal === 'object' ? journal : {};
  for (const e of liste.items) {
    if (!e || e.site !== 'ebay' || !/^\d{9,19}$/.test(str(e.id))) continue;
    const id = str(e.id), base = { num: str(e.num), itemId: id, compte: str(e.compte || 'principal'), venduSur: str(e.venduSur), titre: str(e.titre), photo: e.photo || null };
    const vu = parId.get(id);
    const etatCompte = comptesLus.get(vu ? vu.compte : base.compte);
    if (etatCompte === 'pas-lu' || (!vu && etatCompte === undefined)) { aVerifier.push({ ...base, raison: 'compte-pas-lu' }); continue; }
    if (etatCompte === 'ancien') { aVerifier.push({ ...base, raison: 'lecture-ancienne' }); continue; }
    if (!vu && etatCompte === 'partiel') { aVerifier.push({ ...base, raison: 'lecture-incomplete' }); continue; }
    if (!vu) { ok++; continue; }   // la lecture complète et fraîche de SON compte ne la montre plus : plus en vente
    const q = /^\d{1,6}$/.test(str(vu.a.qty).trim()) ? Number(vu.a.qty) : null;
    if (q == null) { aVerifier.push({ ...base, compte: vu.compte, raison: 'quantite-pas-lue' }); continue; }
    if (q === 0) { ok++; continue; }
    const je = j[id];
    // Un retrait de VRM PLUS RÉCENT que la lecture (journal écrit après, eBay ayant confirmé — la route relit la quantité) :
    // la lecture ne peut pas le contredire ; la prochaine lecture tranchera.
    if (je && !je.remisAt && !je.termineeAt && Number(je.at) > Number(luA.get(vu.compte))) { ok++; continue; }
    ecarts.push({ ...base, compte: vu.compte, qty: q, sku: str(vu.a.sku), journal: je && !je.remisAt ? (je.mode === 'pause' ? 'pause' : 'fin') : '', geste: 'retirer' });
  }
  for (const e of Array.isArray(liste.pasSurs) ? liste.pasSurs : []) {
    if (!e || e.site !== 'ebay' || !/^\d{9,19}$/.test(str(e.id))) continue;
    const vu = parId.get(str(e.id));
    const q = vu && /^\d{1,6}$/.test(str(vu.a.qty).trim()) ? Number(vu.a.qty) : null;
    if (vu && q === 0) continue;
    pasSurs.push({ num: str(e.num), itemId: str(e.id), compte: vu ? vu.compte : str(e.compte || 'principal'), venduSur: str(e.venduSur), titre: str(e.titre), photo: e.photo || null, qty: q });
  }
  const tri = (a, b) => a.num.localeCompare(b.num, 'fr', { numeric: true }) || a.itemId.localeCompare(b.itemId);
  // `n` : le nombre d'écarts, compté ICI (le propriétaire de la règle) — « Ce matin » le lit, il ne recompte rien.
  return { n: ecarts.length, ecarts: ecarts.sort(tri), aVerifier: aVerifier.sort(tri), pasSurs: pasSurs.sort(tri), ok };
}
// </ebay-encore-regle>
const isoOuNull = (v) => { const t = Date.parse(str(v)); return Number.isFinite(t) ? new Date(t).toISOString() : null; };

// ── 1 · CE QU'eBAY ATTEND DE TOI ─────────────────────────────────────────────
const RETOUR_CLOS = /^(CLOSED|RETURN_CLOSED|REFUND_ISSUED|CLOSED_WITH_REFUND|CLOSED_NO_REFUND|ITEM_KEPT|REPLACED|LESS_THAN_A_FULL_REFUND_ISSUED)$/;
// Le retour attend-il le vendeur ? eBay le dit par l'état « demande de retour » (décision attendue) ou par une date de
// réponse DUE qu'il écrit (`sellerResponseDue`). Remboursé ou clos ⇒ non.
export function retourAToi(r) {
  if (!r || !r.returnId) return false;
  const e = str(r.etat).toUpperCase();
  if (r.rembourse || RETOUR_CLOS.test(e) || RETOUR_CLOS.test(str(r.statut).toUpperCase())) return false;
  return e === 'RETURN_REQUESTED' || isoOuNull(r.limite) != null;
}

// `retours` : [{ retour, compte, num }] (la forme de Comptabilite `retoursEbayLus`) · undefined (en cours) · null (pas su).
// `litiges` : [{ compte, litiges: { paiement, reclamations, cas } | null }] · undefined · null.
// Rend undefined (lecture) · null (rien lu) · { n, limite, sansDate, lignes, ko: ['retours'|'litiges:<compte>'…] }.
export function aRepondreEbay({ retours, litiges } = {}) {
  if (retours === undefined || litiges === undefined) return undefined;
  if (retours === null && litiges === null) return null;
  const lignes = [], ko = [];
  if (retours === null) ko.push('retours');
  for (const x of Array.isArray(retours) ? retours : []) {
    const r = x && x.retour;
    if (!retourAToi(r)) continue;
    lignes.push({ sorte: 'retour', id: str(r.returnId), compte: str(x.compte || 'principal'), num: x.num ? str(x.num) : '', titre: str(r.titre), orderId: str(r.orderId), itemId: str(r.itemId),
      limite: isoOuNull(r.limite), etat: str(r.etat).toUpperCase() });
  }
  if (litiges === null) ko.push('litiges');
  let unLu = retours !== null;
  for (const c of Array.isArray(litiges) ? litiges : []) {
    const lo = c && c.litiges ? litigesOuverts(c.litiges) : null;
    if (!lo) { ko.push('litiges:' + str(c && c.compte)); continue; }
    unLu = true;
    for (const p of lo.ko) ko.push(p + ':' + str(c.compte));
    for (const l of lo.lignes) {
      if (!l.aToi) continue;
      lignes.push({ sorte: l.partie === 'paiement' ? 'paiement' : l.partie === 'cas' ? 'cas' : 'reclamation', id: str(l.id), compte: str(c.compte || 'principal'), num: '', titre: '',
        orderId: str(l.orderId), itemId: str(l.itemId), limite: isoOuNull(l.repondreAvant), etat: str(l.etat) });
    }
  }
  if (!unLu && !lignes.length) return null;
  lignes.sort((a, b) => (a.limite ? Date.parse(a.limite) : 9e15) - (b.limite ? Date.parse(b.limite) : 9e15) || a.id.localeCompare(b.id));
  const datees = lignes.filter((l) => l.limite);
  return { n: lignes.length, limite: datees.length ? datees[0].limite : null, sansDate: lignes.length - datees.length, lignes, ko };
}

// Le lien du geste chez eBay (son toucher) : la page de CE retour / CETTE commande ; jamais deviné au-delà.
export function lienRepondre(l, domaine = 'www.ebay.fr') {
  const d = /^[\w.-]+$/.test(str(domaine)) ? domaine : 'www.ebay.fr';
  if (!l) return null;
  if (l.sorte === 'retour' && /^\d{4,24}$/.test(l.id)) return `https://${d}/rt/ReturnDetails?returnId=${encodeURIComponent(l.id)}`;
  if (l.orderId) return `https://${d}/sh/ord/details?orderid=${encodeURIComponent(l.orderId)}`;
  if (/^\d{9,19}$/.test(l.itemId)) return `https://${d}/itm/${l.itemId}`;
  return `https://${d}/sh/ord/?filter=status:RETURNS`;
}

// ── 3 · L'ARGENT D'UNE VENTE eBAY ────────────────────────────────────────────
// `ligne` : une ligne de `recuParCommande` (src/ebay/espace.js : { id, o, eur, frais, versement, statut }) ;
// `benefices` : la publication `vrm_sources_ventes` lue (`lireSources`) ou null (pas publiée : pas su).
// Rend { prix, frais, recu, benefice, beneficeRaison, partiel, versement } — chaque montant en euros ou null (« — »).
export function argentVenteEbay(ligne, benefices = null) {
  if (!ligne) return null;
  const o = ligne.o || {};
  const st = o.pricingSummary && o.pricingSummary.priceSubtotal;
  const prix = st && str(st.currency).toUpperCase() === 'EUR' && st.value != null && str(st.value).trim() !== '' && Number.isFinite(Number(st.value)) ? Math.round(Number(st.value) * 100) / 100 : null;
  const recu = Number.isFinite(ligne.eur) ? ligne.eur : null;
  const frais = recu != null && Number.isFinite(ligne.frais) ? ligne.frais : null;
  let benefice = null, beneficeRaison = 'passu', partiel = false;
  if (benefices && Array.isArray(benefices.lignes)) {
    const b = benefices.lignes.find((x) => x && x.id === 'ebay:' + str(ligne.id));
    if (!b) beneficeRaison = 'passu';
    else if (Number.isSafeInteger(b.benefice)) { benefice = b.benefice / 100; beneficeRaison = ''; partiel = !!b.partiel; }
    else beneficeRaison = 'achat';
  }
  return { prix, frais, recu, benefice, beneficeRaison, partiel, versement: ligne.versement ? str(ligne.versement) : null };
}
