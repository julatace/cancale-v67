// ════════════════════════════════════════════════════════════════════════════
//  « COLIS RETIRÉ — VU SUR … » : LA NOTIFICATION D'UN RETRAIT PROUVÉ (29 déc. 2026, lot notif-retraits)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « mets beaucoup plus de notifications. Quand VRM détecte qu'un colis est retourné chez son vendeur parce que je
// ne l'ai pas retiré, ça c'est bien. Et c'est pareil pour les retraits : que l'application dise "J'ai vu sur le site du
// transporteur que le colis a été retiré", ou "J'ai vu sur Vinted que tu as retiré le colis". »
//
// Avant ce lot, AUCUN retrait ne sonnait : la catégorie `suivi` (en transit, en route, retiré) est retirée depuis le
// 3 nov. (api/_lib/notif-textes.js `CATEGORIES_RETIREES`). Le retrait a désormais SA catégorie (`retire`) et SA famille
// (« Colis retirés », allumée par défaut, Paramètres → Notifications) ; « en transit » et « en route » restent muets.
//
// LA RÈGLE (une, pour les trois voies) :
//   · une PREUVE seulement — le transporteur dit « retiré » / « livré » (sa page lue : api/_lib/transporteurs-notif.js),
//     le suivi Vinted de CET achat le dit (api/_lib/suivi-vinted.js, `finVintedDuTexte`), l'e-mail du transporteur est
//     rangé « retiré » (api/email-inbound.js). Jamais une absence, jamais une conversation, jamais une date dépassée ;
//   · un évènement daté de moins de 72 h, jamais dans le futur (`retraitANotifier`) ; sans date ⇒ rien ;
//   · UNE fois par colis, toutes voies confondues, par ses IDENTITÉS (`clesRetrait`) : chaque n° de suivi (`retire-{n°}`)
//     et chaque transaction reliée par identité (`retire-tx{tx}`, `vs-retire-tx{tx}` — les clés que le transporteur et le
//     suivi Vinted posaient déjà). Vérifiées ET posées en UN comparer-et-échanger sur `push_dedup` (`modifierCas`) :
//     deux voies en même temps, une notification. Jamais par le titre ;
//   · « pas su » n'envoie RIEN : `push_dedup` illisible ⇒ { raison: 'pas-su' } (le transporteur garde la notification en
//     attente dans sa ligne et la reprend au passage suivant) ;
//   · le pipeline commun (`sendPushToAll`) : famille coupée ⇒ rien, heures calmes ⇒ rangée dans la cloche et dite au
//     réveil, regroupement, langue du compte (sorte `retire`, api/_lib/retrait-notif-textes.js).
// ════════════════════════════════════════════════════════════════════════════
import { sendPushToAll, pushCategorieActive } from './push.js';
import { modifierCas } from './suivi-vinted.js';
import { normaliserSuivi } from './etat-colis-email.js';
import { DESTINATIONS } from './lien-notif.js';
import { redigerRetire, SOURCES_RETRAIT } from './retrait-notif-textes.js';
import { proprietaireCourant } from './owner.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';

export const CAT_RETRAIT = 'retire';
export const RETRAIT_AGE_MAX_MS = 72 * 3600000;
export const RETRAIT_FUTUR_TOLERE_MS = 10 * 60000;
const str = (v) => String(v == null ? '' : v);
const msDe = (v) => { if (typeof v === 'number') return Number.isFinite(v) ? v : null; const t = Date.parse(str(v)); return Number.isFinite(t) ? t : null; };
// Un n° de suivi porte au moins un chiffre : un mot (un titre, « Veste en jean ») n'est jamais une identité.
const suiviPropre = (s) => { const k = normaliserSuivi(str(s)); return /^(?=[A-Z]*\d)[A-Z0-9]{6,40}$/.test(k) ? k : ''; };
const txPropre = (t) => (/^\d{3,20}$/.test(str(t).trim()) ? str(t).trim() : '');

// Les clés d'identité d'un colis retiré. `voir` : celles qui le font taire ; `ecrire` : celles qu'il pose.
export function clesRetrait({ suivis = [], txs = [] } = {}) {
  const ns = [...new Set((suivis || []).map(suiviPropre).filter(Boolean))];
  const ts = [...new Set((txs || []).map(txPropre).filter(Boolean))];
  const ecrire = [...ns.map((n) => `retire-${n}`), ...ts.map((t) => `retire-tx${t}`), ...ts.map((t) => `vs-retire-tx${t}`)];
  return { voir: ecrire.slice(), ecrire, identites: ns.length + ts.length };
}

// L'évènement peut-il sonner ? Une source connue, une identité, une date lue de moins de 72 h, pas dans le futur.
export function retraitANotifier({ source, at, identites = 0, maintenant = Date.now() } = {}) {
  if (!SOURCES_RETRAIT.includes(source)) return { ok: false, raison: 'source' };
  if (!(identites > 0)) return { ok: false, raison: 'sans-identite' };
  const ms = msDe(at);
  if (ms == null) return { ok: false, raison: 'sans-date' };
  if (ms > maintenant + RETRAIT_FUTUR_TOLERE_MS) return { ok: false, raison: 'futur' };
  if (maintenant - ms > RETRAIT_AGE_MAX_MS) return { ok: false, raison: 'ancien' };
  return { ok: true, raison: '' };
}

// Le titre et le compte de l'ACHAT d'une transaction (par son identité, jamais un titre) : la commande achetée lue par
// l'extension (`harvest_{uid}_orders_purchased`) et le pseudo du compte. Pas su ⇒ {} (la notification part sans eux).
async function lireDuVendeur(chemin) {
  const owner = proprietaireCourant();
  const cle = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || '';
  if (!owner || !cle) return null;
  const base = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
  try {
    const r = await fetchAvecDelai(`${base}/rest/v1/${chemin}${chemin.includes('?') ? '&' : '?'}owner=eq.${encodeURIComponent(owner)}`, { headers: { ...sbCle(cle) } });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j : null;
  } catch (_) { return null; }
}
export async function achatDeTx(tx) {
  const t = txPropre(tx);
  if (!t) return {};
  const rows = await lireDuVendeur(`app_data?id=like.harvest_*_orders_purchased&data->payload->my_orders=cs.${encodeURIComponent(JSON.stringify([{ transaction_id: Number(t) }]))}&select=id,orders:data->payload->my_orders`);
  if (!Array.isArray(rows)) return {};
  for (const r of rows) {
    const o = (Array.isArray(r && r.orders) ? r.orders : []).find((x) => x && str(x.transaction_id) === t);
    if (!o) continue;
    const uid = (/^harvest_(\d{1,20})_orders_purchased$/.exec(str(r.id)) || [])[1] || '';
    let compte = '';
    if (uid) { const c = await lireDuVendeur(`vinted_accounts?vinted_user_id=eq.${uid}&select=login`); compte = Array.isArray(c) && c[0] ? str(c[0].login) : ''; }
    return { article: str(o.title).slice(0, 120), compte: compte.slice(0, 40) };
  }
  return {};
}

// ANNONCER UN RETRAIT PROUVÉ. Rend { envoye, raison } — 'pas-su' seulement si RIEN n'a été réservé (à reprendre).
//   source       : 'transporteur' | 'vinted' | 'email'
//   suivis, txs  : les identités du colis (n° de suivi, transactions reliées par identité)
//   at           : la date de l'évènement (lue) ; fin : 'retire' | 'livre'
//   transporteur, article, compte, lieu : ce que dit la notification (rien d'inventé : vide ⇒ omis)
export async function annoncerRetrait({ source, suivis = [], txs = [], at = null, fin = 'retire', transporteur = '', article = '', compte = '', lieu = '', maintenant = Date.now() } = {}) {
  const cles = clesRetrait({ suivis, txs });
  const v = retraitANotifier({ source, at, identites: cles.identites, maintenant });
  if (!v.ok) return { envoye: false, raison: v.raison };
  if (!(await pushCategorieActive(CAT_RETRAIT))) return { envoye: false, raison: 'preference' };
  const r = await modifierCas('push_dedup', (d) => {
    const ks = (d && Array.isArray(d.keys)) ? d.keys.filter((x) => typeof x === 'string') : [];
    if (ks.some((x) => cles.voir.includes(x))) return undefined;
    return { ...(d || {}), keys: [...cles.ecrire, ...ks].slice(0, 300) };
  });
  if (r === null) return { envoye: false, raison: 'pas-su' };
  if (r === false) return { envoye: false, raison: 'deja-annonce' };
  const donnees = { source, transporteur: str(transporteur), article: str(article), compte: str(compte), lieu: str(lieu), fin: fin === 'livre' ? 'livre' : 'retire' };
  const fr = redigerRetire(donnees, 'fr');
  const un = [...new Set((txs || []).map(txPropre).filter(Boolean))];
  const ident = cles.ecrire[0];
  const e = await sendPushToAll({ cat: CAT_RETRAIT, faitAt: at || null, title: fr.title, body: fr.body, tag: ident, cle: ident, url: DESTINATIONS.achat({ tx: un.length === 1 ? un[0] : '' }), redaction: { sorte: 'retire', ...donnees } });
  if (e && e.coupe) return { envoye: false, raison: e.coupe };
  if (e && (e.attente || e.doublon || e.calme)) return { envoye: false, raison: e.calme ? 'heures-calmes' : e.attente ? 'dans-le-resume' : 'deja-dite' };
  if (!e || !(Number(e.sent) > 0)) return { envoye: false, raison: e && e.erreur ? 'envoi-impossible' : 'aucun-appareil' };
  return { envoye: true, raison: source };
}
