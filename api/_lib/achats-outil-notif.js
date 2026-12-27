// api/_lib/achats-outil-notif.js
// ────────────────────────────────────────────────────────────────────────────
// (27 déc. au soir) DES ACHATS NOUVEAUX LUS SUR KOPS OU V-TOOLS — demandé par écrit par Julien : une notification sur son iPhone.
//   « Kops : 8 nouveaux achats ajoutés » · « Dans tes achats » ; un seul ⇒ « Kops : 1 nouvel achat ajouté » · le nom de l'article.
// LA PREUVE : la ligne de l'outil, relue ici avec la clé de service AU NOM du vendeur de la session. Le corps ne donne que l'outil et
// les identités que l'extension vient de RANGER pour la première fois ; une identité absente de la ligne, ou pas relue depuis
// FRAIS_MS, ne compte pas. Une mise à jour seule n'a aucune identité neuve : rien.
// UNE FOIS PAR ACHAT : chaque identité est RÉSERVÉE avant l'envoi (`vrm_outil_dit`, SA mémoire : 500 achats n'effacent pas celle des gestes ; comparer-et-échanger) ; deux
// Chrome, un paquet rejoué ⇒ une notification. UNE PAR SÉRIE : l'extension appelle après une minute de calme.
// Famille « Achats captés » (`achatsoutil`, allumée par défaut). « Pas su » (ligne ou mémo illisible) ⇒ rien.
// ────────────────────────────────────────────────────────────────────────────
import { proprietaireCourant } from './owner.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { sendPushToAll } from './push.js';
import { DESTINATIONS } from './lien-notif.js';
import { reserverGestes } from './gestes-auto-notif.js';
import { redigerAchatsOutil, OUTILS_ACHATS } from './fin-lot-textes.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const cle = () => process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || '';
export const MEMO_OUTIL = 'vrm_outil_dit';
export const IDS_MAX = 500, FRAIS_MS = 24 * 3600e3;
const RE_ID = /^[a-z]{1,8}:[A-Za-z0-9_-]{3,60}$/;

async function achatsRanges(owner, outil) {
  if (!cle()) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${encodeURIComponent(`harvest_${owner}_achats_tiers_${outil}`)}&owner=eq.${encodeURIComponent(owner)}&select=a:data->achats`, { headers: { ...sbCle(cle()) } });
    if (!r.ok) return null;
    const j = await r.json(); if (!Array.isArray(j)) return null;
    const a = j[0] && j[0].a; return a && typeof a === 'object' && !Array.isArray(a) ? a : {};
  } catch (_) { return null; }
}
export async function notifierAchatsOutil(body, { maintenant = Date.now(), envoyer = sendPushToAll } = {}) {
  const outil = String((body && body.outil) || ''), ids = [...new Set((Array.isArray(body && body.ids) ? body.ids : []).map(String).filter((x) => RE_ID.test(x)))].slice(0, IDS_MAX);
  if (!OUTILS_ACHATS[outil]) return { status: 400, envoye: false, raison: 'outil inconnu' };
  const owner = proprietaireCourant();
  if (!owner) return { status: 401, envoye: false, raison: 'vendeur inconnu' };
  if (!ids.length) return { status: 200, envoye: false, n: 0, raison: 'aucun achat neuf' };
  const ranges = await achatsRanges(owner, outil);
  if (ranges === null) return { status: 503, envoye: false, raison: 'ligne illisible — rien envoyé' };
  const prouves = ids.filter((k) => { const a = Object.prototype.hasOwnProperty.call(ranges, k) ? ranges[k] : null, t = a && Date.parse(a.vuLe || ''); return Number.isFinite(t) && maintenant - t < FRAIS_MS; });
  if (!prouves.length) return { status: 200, envoye: false, n: 0, raison: 'aucun achat neuf' };
  const miens = await reserverGestes(prouves.map((k) => `outil:${k}`), maintenant, { memo: MEMO_OUTIL, max: 3000 });
  if (!miens) return { status: 503, envoye: false, raison: 'mémo non écrit — rien envoyé' };
  if (!miens.length) return { status: 200, envoye: false, n: 0, raison: 'déjà dit' };
  const un = miens.length === 1 ? ranges[miens[0].slice(6)] : null;
  const redaction = { sorte: 'achatsOutil', outil, n: miens.length, ...(un && typeof un.titre === 'string' && un.titre ? { article: un.titre.replace(/\s+/g, ' ').trim().slice(0, 80) } : {}) };
  const t = redigerAchatsOutil(redaction, 'fr');
  const id = `achats-outil-${outil}-${maintenant}`;
  const envoi = await envoyer({ cat: 'achatsoutil', title: t.title, body: t.body, url: DESTINATIONS.achat(un && /^\d{5,20}$/.test(String(un.tx || '')) ? { tx: String(un.tx) } : {}), tag: id, cle: `outil:${miens.join('|').slice(0, 300)}`, redaction });
  return { status: 200, envoye: !!(envoi && envoi.sent), n: miens.length, raison: (envoi && (envoi.coupe || envoi.erreur || (envoi.calme ? 'heures calmes' : ''))) || '' };
}
