// api/_lib/deco-notif.js
// ────────────────────────────────────────────────────────────────────────────
// (19 déc., Julien : « je ne fais que recevoir des notifications push comme quoi mon extension n'est pas allumée sur le
// compte X. C'est bien, mais pas exceptionnel. » — règle 10 : « pratique, pas chiant », jamais un reproche récurrent.)
//
// « COMPTE VINTED DÉCONNECTÉ » : QUAND SONNER, ET QUAND SE TAIRE. Une règle, pour les deux voies qui l'annoncent :
//   · `api/_lib/verification-vinted.js` (l'extension a vu la session tomber, action `verification`) ;
//   · `api/_lib/push-serveur.js` (la veille de l'ordinateur allumé, `{ s:'deconnecte' }`).
// Mesuré le 19 déc. (lecture seule) : le même compte a sonné 3 fois en 3 jours (16, 17, 18 déc.), une nouvelle fois à
// chaque nouvelle coupure (la clé portait l'instant de la coupure), sans que rien n'attende sur ce compte.
//
// LA RÈGLE (pure, `decisionDeco`) :
//   1. SON interrupteur PAR COMPTE (Réglages → Notifications : `push_prefs.decoComptes[uid] === false`) ⇒ rien ;
//   2. UNE FOIS PAR PANNE : le mémo `vrm_deco_dit` (écrit par le serveur seul) retient, par compte, l'instant où la
//      panne a été dite. Tant qu'AUCUNE lecture de ce compte (une ligne `harvest_{uid}_*` captée avec SA session,
//      datée par `capturedAt` — jamais `updated_at`, §4.3) n'est plus récente que cet instant, c'est la MÊME panne
//      ⇒ rien, ni sonnerie ni cloche. Relu depuis ⇒ la panne a fini ⇒ une nouvelle peut être dite ;
//   3. ELLE NE SONNE QUE SI QUELQUE CHOSE ATTEND sur ce compte : une commande de VRM en file pour lui (`cmd_dist_*`
//      « attente » / « pris », compte = cet uid). Rien n'attend ⇒ rangée dans la cloche SANS sonner (`discret`) :
//      l'état se voit dans l'app (le voyant de l'extension), le téléphone se tait ;
//   4. JAMAIS LA NUIT (22 h – 8 h, heure de Paris) : rangée sans sonner, quelles que soient ses heures calmes ;
//   5. « PAS SU » (une lecture ratée) ⇒ rien ne sonne (une panne d'extension n'est pas une urgence d'argent) ;
//      le mémo est RÉSERVÉ AVANT d'envoyer (comparer-et-échanger) : pas écrit ⇒ rien.
// Le texte dit le CONCRET (Julien : « mettre le temps ») : depuis quand le compte n'est plus relu, et ce qui attend.
// ────────────────────────────────────────────────────────────────────────────
import { proprietaireCourant } from './owner.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { modifierCas } from './suivi-vinted.js';
import { prefsDuVendeur } from './push.js';
import { prefixeLike } from '../../src/motifLike.js';
import { dernieresCaptures, SELECT_CAPTURES } from './comptes-a-relire.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const cle = () => process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || '';
export const MEMO_DECO = 'vrm_deco_dit';
export const NUIT_DEBUT_H = 22;
export const NUIT_FIN_H = 8;
const RE_UID = /^\d{1,20}$/;

// L'heure de Paris (0–23) d'un instant.
export function heureParisDe(t) {
  // ⚠️ `format()` rend « 14 h » en français : on lit la PART « hour » seule (formatToParts), jamais la chaîne entière.
  try { const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).find((x) => x.type === 'hour'); const h = p ? Number(p.value) : NaN; return Number.isFinite(h) && h >= 0 && h < 24 ? h : null; } catch (_) { return null; }
}
export const estNuitParis = (t) => { const h = heureParisDe(t); return h === null || h >= NUIT_DEBUT_H || h < NUIT_FIN_H; };

// SON interrupteur par compte : seul un `false` posé coupe (défaut : allumé).
export const decoCompteAllume = (prefs, uid) => !(prefs && typeof prefs === 'object' && prefs.decoComptes && typeof prefs.decoComptes === 'object' && prefs.decoComptes[String(uid)] === false);

// La durée lisible (« 12 min », « 3 h », « 2 j ») depuis un instant ; '' si pas su.
export function dureeDepuis(t, maintenant) {
  const d = Number(maintenant) - Number(t);
  if (!(Number(t) > 0) || !Number.isFinite(d) || d < 0) return '';
  const min = Math.round(d / 60000);
  if (min < 60) return `${Math.max(1, min)} min`;
  const h = Math.round(d / 3600000);
  if (h < 48) return `${h} h`;
  return `${Math.round(d / 86400000)} j`;
}

// PUR. `memo` : la ligne `vrm_deco_dit` (undefined = pas su, null = absente) ; `lu` : la dernière lecture de ce compte
// (ms, null = jamais datée, undefined = pas su) ; `attente` : nombre de commandes qui attendent (null/undefined = pas su).
// Rend { dire: false, raison } · { dire: true, sonner: bool, raison }.
export function decisionDeco({ uid, prefs, memo, lu, attente, maintenant }) {
  if (!RE_UID.test(String(uid || ''))) return { dire: false, raison: 'compte invalide' };
  if (!decoCompteAllume(prefs, uid)) return { dire: false, raison: 'coupé pour ce compte' };
  if (memo === undefined) return { dire: false, raison: 'mémo illisible — rien' };
  if (lu === undefined) return { dire: false, raison: 'lectures illisibles — rien' };
  const dite = memo && memo.comptes && memo.comptes[String(uid)];
  const diteAt = dite ? Number(dite.at) || 0 : 0;
  if (diteAt > 0 && !(Number(lu) > diteAt)) return { dire: false, raison: 'même panne, déjà dite' };
  const sonner = Number.isInteger(attente) && attente > 0 && !estNuitParis(maintenant);
  return { dire: true, sonner, raison: !Number.isInteger(attente) ? 'attente pas sue — sans sonner' : attente === 0 ? 'rien n’attend — sans sonner' : estNuitParis(maintenant) ? 'la nuit — sans sonner' : 'quelque chose attend' };
}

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

// Les faits de CE vendeur pour CE compte (projections scalaires seulement, §4.4).
export async function faitsDeco(uid) {
  const u = String(uid);
  const [memoRows, caps, cmds, prefs] = await Promise.all([
    lire(`app_data?id=eq.${MEMO_DECO}&select=comptes:data->comptes`),
    lire(`app_data?id=like.${prefixeLike(`harvest_${u}_`)}&select=${SELECT_CAPTURES}`),
    lire(`app_data?id=like.cmd_dist_%25&meta->>compte=eq.${encodeURIComponent(u)}&meta->>etat=in.(attente,pris)&select=id,etat:meta->>etat`),
    prefsDuVendeur().catch(() => null),
  ]);
  const memo = memoRows === null ? undefined : memoRows[0] ? { comptes: memoRows[0].comptes && typeof memoRows[0].comptes === 'object' ? memoRows[0].comptes : {} } : null;
  const parUid = dernieresCaptures(caps);
  const lu = parUid === null ? undefined : Number.isFinite(parUid[u]) ? parUid[u] : null;
  const attente = cmds === null ? null : cmds.length;
  return { memo, lu, attente, prefs };
}

// Réserve la panne dans le mémo AVANT d'envoyer. true = à nous · false/null = rien n'est envoyé.
export async function reserverDeco(uid, maintenant) {
  const u = String(uid);
  const r = await modifierCas(MEMO_DECO, (d) => {
    const comptes = d && d.comptes && typeof d.comptes === 'object' ? { ...d.comptes } : {};
    const avant = comptes[u] && Number(comptes[u].at);
    if (avant && maintenant - avant < 60000) return undefined;   // deux appels au même instant : un seul
    comptes[u] = { at: maintenant };
    return { ...(d || {}), comptes };
  }).catch(() => null);
  return r === true;
}

// Le chemin complet : décide, réserve, et rend ce qu'il faut ajouter à la notification ({ discret, redaction… }).
// Rend { dire: false, raison } ou { dire: true, sonner, lu, attente, depuis }.
export async function preparerDeco(uid, maintenant = Date.now()) {
  const f = await faitsDeco(uid);
  const d = decisionDeco({ uid, prefs: f.prefs, memo: f.memo, lu: f.lu, attente: f.attente, maintenant });
  if (!d.dire) return d;
  if (!(await reserverDeco(uid, maintenant))) return { dire: false, raison: 'mémo non écrit — rien' };
  return { ...d, lu: f.lu, attente: f.attente, depuis: f.lu ? dureeDepuis(f.lu, maintenant) : '', depuisMs: f.lu ? Math.max(0, maintenant - f.lu) : null };
}

// Le texte français (repli ; la rédaction `verification` le refait dans la langue du compte) : le CONCRET.
export function texteDeco(nom, { depuis = '', attente = 0 } = {}) {
  const n = Number.isInteger(attente) && attente > 0 ? attente : 0;
  const quand = depuis ? `Pas relu depuis ${depuis}` : 'Pas relu';
  const quoi = n ? ` · ${n} action${n > 1 ? 's' : ''} en attente` : '';
  return { title: `Compte ${nom || 'Vinted'} déconnecté`, body: `${quand}${quoi} : reconnecte-toi sur vinted.fr.` };
}
