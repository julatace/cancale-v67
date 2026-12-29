// api/_lib/retraits-retard-notif.js
// ────────────────────────────────────────────────────────────────────────────
// (21 nov., ext. 5.426 — « une paire vendue est retirée partout ») UN RETRAIT N'A PAS PU SE FAIRE DEPUIS 30 MIN.
// L'extension tient son registre `vrm_retraits_partout` (par annonce : site, N°, état, `depuis` = l'heure où le retrait
// a été vu à faire, `alerteAt` = l'heure où elle a demandé de sonner). Elle appelle `/api/push` (`action: 'retraits'`)
// SANS rien dans le corps. Ici, au nom du vendeur de la session, avec la clé de service :
//   · la ligne DE CE VENDEUR est relue (illisible ⇒ 503, rien n'est envoyé) ;
//   · ne sonne que ce qui est VRAIMENT en retard : pas fait (ni retirée, ni hors ligne), vu il y a plus de 30 min, et
//     marqué par l'extension dans les 10 dernières minutes (la sonnerie qu'elle a demandée, pas une ancienne) ;
//   · UNE notification qui les regroupe (« 2 paires vendues encore en ligne »), étiquetée par annonce et par retard
//     (un même téléphone ne la reçoit qu'une fois), qui ouvre Ventes. Aucun titre, aucun montant : le N° et le site.
// Aucune nouvelle fonction serverless (12 au plus).
// ────────────────────────────────────────────────────────────────────────────
import { proprietaireCourant } from './owner.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { sendPushToAll } from './push.js';
import { DESTINATIONS, lienNotif } from './lien-notif.js';
import { MAIN_MOTS, motsServeur } from './mots-vendeur.js';
import { motsArticle } from '../../src/profilVendeur.js';
import { guideRetraits, texteBilan, bilanPret, journalEbayParId, sitesGuideMontres } from './retrait-guide.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const cle = () => process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || '';
export const RETARD_MS = 30 * 60000;
export const SONNERIE_FENETRE_MS = 10 * 60000;
const FAITS = ['retiree', 'hors-ligne'];
const NOM = { leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', vinted: 'Vinted', ebay: 'eBay' };

async function lire(chemin) {
  const owner = proprietaireCourant();
  if (!owner || !cle()) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/${chemin}${chemin.includes('?') ? '&' : '?'}owner=eq.${encodeURIComponent(owner)}`, { headers: { ...sbCle(cle()) } });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j : null;
  } catch (_) { return null; }
}

// Les retraits en retard à sonner MAINTENANT (règle pure, servie par le banc).
export function retraitsEnRetard(items, maintenant = Date.now()) {
  const out = [];
  for (const [k, r] of Object.entries(items && typeof items === 'object' && !Array.isArray(items) ? items : {})) {
    if (!r || typeof r !== 'object' || !NOM[r.site] || FAITS.includes(r.etat)) continue;
    const depuis = Number(r.depuis), alerte = Number(r.alerteAt);
    if (!(depuis > 0) || maintenant - depuis <= RETARD_MS) continue;
    if (!(alerte > 0) || maintenant - alerte > SONNERIE_FENETRE_MS || alerte > maintenant + 60000) continue;
    out.push({ cle: String(k).slice(0, 80), site: r.site, num: String(r.num || '').replace(/[^\w+-]/g, '').slice(0, 24), etat: String(r.etat || ''), depuis, alerte });
  }
  return out.sort((a, b) => a.depuis - b.depuis);
}
// (26 nov., vocabulaire-article) `mots` : « paire » (Sneakers, le texte d'avant) ou « article » (`motsServeur`).
export function texteRetraits(l, mots = motsArticle('autre')) {
  const n = l.length, m = mots || motsArticle('autre');
  const sites = [...new Set(l.map((x) => NOM[x.site]))].join(', ');
  const nums = l.slice(0, 3).map((x) => (x.num ? 'N°' + x.num : '')).filter(Boolean).join(', ');
  return {
    title: n > 1 ? `⚠️ ${n} ${m.noms} vendu${m.es} encore en ligne` : `⚠️ ${m.Un} vendu${m.e} encore en ligne`,
    // (7 déc., lot notifs-serveur) Le GESTE tient dans les 90 caractères (l'ancien corps était coupé avant lui).
    body: `${nums ? nums + ' · ' : ''}${sites} : retire-${n > 1 ? 'les' : m.la}, risque de double vente.`,
  };
}

// Rend { status, envoye, n, raison } — jamais d'exception.
export async function notifierRetraitsEnRetard({ maintenant = Date.now() } = {}) {
  if (!proprietaireCourant()) return { status: 401, envoye: false, raison: 'vendeur inconnu' };
  const rows = await lire('app_data?id=eq.vrm_retraits_partout&select=items:data->items');
  if (rows === null) return { status: 503, envoye: false, raison: 'registre illisible — rien envoyé' };
  const l = retraitsEnRetard(rows[0] && rows[0].items, maintenant);
  if (!l.length) return { status: 200, envoye: false, n: 0, raison: 'aucun retrait en retard' };
  const tag = 'vrm-retraits-' + l.map((x) => x.cle + '@' + x.depuis).join(',').replace(/[^\w:@,-]/g, '').slice(0, 120);
  const jv = await lire(`app_data?id=eq.main&select=jv:data->>${MAIN_MOTS}`);
  let reglage = null;
  try { reglage = jv && jv[0] && jv[0].jv ? JSON.parse(jv[0].jv) : null; } catch (_) { reglage = null; }
  // (7 déc., lot notifs-serveur) Le MÊME risque que la double vente : sa catégorie (`doublevente`, qui sonne la nuit —
  // attendre le matin coûte une paire — et que couper « Rappels » ne coupe pas). Texte dans la langue du vendeur.
  // Le toucher ouvre « À retirer ailleurs » (Ma journée), sur LE N° quand il n'y en a qu'un.
  const mots = motsServeur(reglage, proprietaireCourant());
  const nums = [...new Set(l.map((x) => x.num).filter(Boolean))];
  const envoi = await sendPushToAll({ cat: 'doublevente', urgent: true, ...texteRetraits(l, mots), tag, url: DESTINATIONS.retirerAilleurs(nums.length === 1 ? { num: nums[0] } : {}),
    redaction: { sorte: 'retraitsRetard', n: l.length, nums: l.map((x) => x.num).filter(Boolean), sites: [...new Set(l.map((x) => NOM[x.site]))], mots: { Un: mots.Un, e: mots.e, es: mots.es, noms: mots.noms, la: mots.la } } });
  return { status: 200, envoye: !!(envoi && envoi.sent), n: l.length, raison: (envoi && (envoi.coupe || envoi.erreur || (envoi.calme ? 'heures calmes' : ''))) || '' };
}

// ════════════════════════════════════════════════════════════════════════════
// (9 déc., retirer-partout-auto — Julien : « Vendue sur X · retirée sur Leboncoin, eBay ») LE BILAN, UNE FOIS PAR VENTE.
// L'extension appelle `/api/push` (`action: 'retraits', bilan: true`) SANS rien d'autre dans le corps. Ici, au nom du vendeur :
//   · relit, PROJETÉES (§4.4), la liste publiée par l'app (`main.vrm_retirer_partout`), ses marques « C'est fait », son réglage,
//     le registre de l'extension, les masquées Vinted, le journal eBay de chaque compte, et les bilans déjà dits ;
//     UNE lecture ratée ⇒ 503, rien n'est envoyé ni écrit ;
//   · le guide est celui de la feuille (`guideRetraits`, api/_lib/retrait-guide.js) : les mêmes états, les mêmes mots ;
//   · une vente est dite quand tout est constaté ou qu'il ne reste que SES gestes (`bilanPret`), ou 30 min après le 1er
//     retrait vu à faire ; elle est notée AVANT l'envoi (`vrm_retraits_bilans`, ligne du serveur) : jamais deux fois ;
//   · la notification ouvre la feuille de CETTE vente (Ma journée, `cible=retirerpartout&num=`).
export const BILANS_ID = 'vrm_retraits_bilans';
const BILAN_GARDE_MS = 14 * 24 * 3600000;

// Les ventes à dire MAINTENANT (règle pure, servie par l'audit). `dits` : { [num]: at } déjà dits.
export function bilansADire({ guide, registre, dits, maintenant = Date.now(), mots }) {
  if (!Array.isArray(guide)) return [];
  const d = dits && typeof dits === 'object' ? dits : {};
  const out = [];
  for (const v of guide) {
    if (!v || !v.num || d[v.num]) continue;
    const depuis = Math.min(...v.lignes.map((l) => Number(registre && registre[l.site + ':' + l.id] && registre[l.site + ':' + l.id].depuis) || Infinity));
    if (!bilanPret(v, { depuis: Number.isFinite(depuis) ? depuis : null, maintenant })) continue;
    const t = texteBilan(v, mots);
    if (t) out.push({ num: v.num, fini: v.fini, ...t });
  }
  return out;
}

async function ecrireBilans(items) {
  const owner = proprietaireCourant();
  if (!owner || !cle()) return false;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST', headers: { ...sbCle(cle()), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ owner, id: BILANS_ID, data: { items, capturedAt: new Date().toISOString() }, updated_at: new Date().toISOString() }]),
    });
    return !!(r && r.ok);
  } catch (_) { return false; }
}

// Rend { status, envoye, n, dits, raison } — jamais d'exception.
export async function notifierRetraitsBilan({ maintenant = Date.now() } = {}) {
  if (!proprietaireCourant()) return { status: 401, envoye: false, raison: 'vendeur inconnu' };
  const [m, reg, mq, ej, bi] = await Promise.all([
    lire('app_data?id=eq.main&select=l:data->vrm_retirer_partout,mk:data->vrm_retraits_main,rg:data->vrm_retirer_partout_reglage,ea:data->vrm_ebay_retrait_auto'),
    lire('app_data?id=eq.vrm_retraits_partout&select=items:data->items'),
    lire('app_data?id=eq.vinted_masquees_vrm&select=items:data->items'),
    lire('app_data?id=like.ebay_retraits_auto*&select=id,items:data->items'),
    lire(`app_data?id=eq.${BILANS_ID}&select=items:data->items`),
  ]);
  if (m === null || reg === null || mq === null || ej === null || bi === null) return { status: 503, envoye: false, raison: 'lecture ratée — rien envoyé' };
  const M = m[0] || {};
  const registre = (reg[0] && reg[0].items) || {};
  const ea = M.ea;
  const guide = guideRetraits({ liste: M.l, registre, masquees: (mq[0] && mq[0].items) || {}, ebay: journalEbayParId(ej.flatMap((x) => (Array.isArray(x && x.items) ? x.items : []))),
    marques: M.mk || {}, reglage: M.rg || {}, ebayAuto: !(ea === false || ea === 'false'), sites: sitesGuideMontres() });   // (28 déc.) les sites ouverts seulement
  if (!guide) return { status: 200, envoye: false, n: 0, dits: [], raison: 'aucune liste publiée' };
  const avant = (bi[0] && bi[0].items) || {};
  // (29 déc., revue api) Le mot du vendeur (« article ») et sa langue (la rédaction), comme `texteRetraits`.
  const jv = await lire(`app_data?id=eq.main&select=jv:data->>${MAIN_MOTS}`);
  let reglageMots = null;
  try { reglageMots = jv && jv[0] && jv[0].jv ? JSON.parse(jv[0].jv) : null; } catch (_) { reglageMots = null; }
  const l = bilansADire({ guide, registre, dits: avant, maintenant, mots: motsServeur(reglageMots, proprietaireCourant()) });
  const dejaDits = guide.filter((v) => avant[v.num]).map((v) => v.num);
  if (!l.length) return { status: 200, envoye: false, n: 0, dits: dejaDits, raison: 'rien à dire' };
  const items = {};
  for (const [k, at] of Object.entries(avant)) if (Number(at) > maintenant - BILAN_GARDE_MS) items[k] = at;
  for (const x of l) items[x.num] = maintenant;
  if (!(await ecrireBilans(items))) return { status: 503, envoye: false, raison: 'écriture ratée — rien envoyé' };
  let envoye = false;
  for (const x of l.slice(0, 5)) {
    const envoi = await sendPushToAll({ cat: 'capture', urgent: !x.fini, title: x.title, body: x.body, ...(x.redaction ? { redaction: x.redaction } : {}), tag: ('vrm-retrait-bilan-' + x.num).replace(/[^\w-]/g, '').slice(0, 80), url: lienNotif('journee', { cible: 'retirerpartout', num: x.num }) });
    envoye = envoye || !!(envoi && envoi.sent);
  }
  return { status: 200, envoye, n: l.length, dits: dejaDits.concat(l.map((x) => x.num)) };
}
