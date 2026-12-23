// api/_lib/gestes-auto-notif.js
// ────────────────────────────────────────────────────────────────────────────
// (23 déc., ext. 5.791) « CE QUE VRM A FAIT SEUL » — Julien : « quand VRM du coup fait, enfin répond à une offre ou quelque
// chose comme ça, bah, la personne doit être également être notifiée ».
// Quand l'extension a agi SEULE sur une offre ou un message (acceptation auto, refus auto sous SON seuil, contre-offre par
// palier, réponse envoyée seule), le vendeur reçoit une notification courte qui dit CE QUI a été fait :
//   « Offre de 35 € acceptée » · « Nike Air Max 90 » ; « Contre-offre à 42 € envoyée » ; « Offre de 20 € refusée » · « sous
//   ton seuil de refus » ; plusieurs ⇒ « 3 offres traitées » · « 2 acceptées, 1 refusée ».
// LA PREUVE : le JOURNAL de l'extension (`journal_vrm_{uid}_{nav}`), écrit APRÈS le geste constaté (`r.ok` : Vinted l'a
// accepté), jamais l'intention ; relu ici avec la clé de service au nom du vendeur de la session — le corps ne donne que le
// compte. Les chiffres sont ceux de l'entrée (`p` l'offre reçue, `vers` la contre-offre) ; absents ⇒ aucun chiffre.
// UNE FOIS PAR GESTE : les clés des gestes dits sont RÉSERVÉES dans `vrm_auto_dit` (serveur seul, comparer-et-échanger)
// AVANT d'envoyer. Regroupement : l'extension appelle une minute après le DERNIER geste ; tout ce qui n'a pas été dit part
// en UNE notification. Famille « Ce que VRM fait seul » (`automatismes`, allumée par défaut, push_prefs). Toucher ⇒ la
// conversation (un seul geste), sinon les offres. « Pas su » (lecture ratée, mémo illisible) ⇒ rien.
// ────────────────────────────────────────────────────────────────────────────
import { proprietaireCourant } from './owner.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { modifierCas } from './suivi-vinted.js';
import { sendPushToAll } from './push.js';
import { DESTINATIONS } from './lien-notif.js';
import { prefixeLike } from '../../src/motifLike.js';
import { gestesNeufs, redigerGestesAuto } from './gestes-auto-textes.js';
export { SORTES_AUTO, FRAIS_MS, cleGeste, gestesNeufs, redigerGestesAuto } from './gestes-auto-textes.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const cle = () => process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || '';
const RE_UID = /^\d{1,20}$/;
const prixOk = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 && n < 1e6 ? n : null; };
export const MEMO_AUTO = 'vrm_auto_dit';
export const MEMO_MAX = 500;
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

// Réserve les clés AVANT d'envoyer : rend celles qui sont à nous (déjà prises ailleurs ⇒ retirées), null si l'écriture a raté.
export async function reserverGestes(cles, maintenant) {
  let nouvelles = [];
  const r = await modifierCas(MEMO_AUTO, (d) => {
    const dits = d && d.dits && typeof d.dits === 'object' ? { ...d.dits } : {};
    nouvelles = cles.filter((k) => !dits[k]);
    if (!nouvelles.length) return undefined;
    for (const k of nouvelles) dits[k] = maintenant;
    const garde = Object.entries(dits).sort((x, y) => Number(y[1]) - Number(x[1])).slice(0, MEMO_MAX);
    return { ...(d || {}), dits: Object.fromEntries(garde) };
  }).catch(() => null);
  return r === true ? nouvelles : null;
}

// Rend { status, envoye, n, raison } — jamais d'exception.
export async function notifierGestesAuto(body, { maintenant = Date.now(), envoyer = sendPushToAll } = {}) {
  const uid = String(body && body.uid != null ? body.uid : '');
  if (!RE_UID.test(uid)) return { status: 400, envoye: false, raison: 'compte invalide' };
  if (!proprietaireCourant()) return { status: 401, envoye: false, raison: 'vendeur inconnu' };
  const [lignes, memoRows] = await Promise.all([
    lire(`app_data?id=like.${prefixeLike(`journal_vrm_${uid}_`)}&select=id,e:data->e`),
    lire(`app_data?id=eq.${MEMO_AUTO}&select=dits:data->dits`),
  ]);
  if (lignes === null || memoRows === null) return { status: 503, envoye: false, raison: 'journal ou mémo illisible — rien envoyé' };
  const dits = memoRows[0] && memoRows[0].dits && typeof memoRows[0].dits === 'object' ? memoRows[0].dits : {};
  const neufs = gestesNeufs({ uid, lignes, dits, maintenant });
  if (!neufs.length) return { status: 200, envoye: false, n: 0, raison: 'aucun geste neuf' };
  const miens = await reserverGestes(neufs.map((x) => x.k), maintenant);
  if (!miens) return { status: 503, envoye: false, raison: 'mémo non écrit — rien envoyé' };
  const gestes = neufs.filter((x) => miens.includes(x.k));
  if (!gestes.length) return { status: 200, envoye: false, n: 0, raison: 'déjà dit' };
  // Le titre de l'article d'UN geste : relu dans SA conversation rangée (une projection scalaire) ; pas lu ⇒ absent.
  let titre = '';
  if (gestes.length === 1 && /^\d{1,20}$/.test(String(gestes[0].c || ''))) {
    const r = await lire(`app_data?id=eq.harvest_${uid}_conv_${gestes[0].c}&select=ti:data->payload->conversation->transaction->>item_title`);
    titre = Array.isArray(r) && r[0] && typeof r[0].ti === 'string' ? r[0].ti.slice(0, 80) : '';
  }
  const donnees = gestes.map((x) => ({ s: x.s, ...(prixOk(x.p) ? { p: prixOk(x.p) } : {}), ...(prixOk(x.vers) ? { vers: prixOk(x.vers) } : {}), ...(titre ? { titre } : {}) }));
  const t = redigerGestesAuto({ gestes: donnees }, 'fr');
  const un = gestes.length === 1 ? gestes[0] : null;
  const url = un && un.c ? DESTINATIONS.offre({ conv: String(un.c), compte: uid }) : DESTINATIONS.offres();
  const envoi = await envoyer({ cat: 'gesteauto', title: t.title, body: t.body, url, tag: `vrm-auto-${uid}-${gestes[gestes.length - 1].t}`, cle: `auto:${gestes.map((x) => x.k).join('|').slice(0, 300)}`,
    redaction: { sorte: 'gestesAuto', gestes: donnees } });
  return { status: 200, envoye: !!(envoi && envoi.sent), n: gestes.length, raison: (envoi && (envoi.coupe || envoi.erreur || (envoi.calme ? 'heures calmes' : ''))) || '' };
}
