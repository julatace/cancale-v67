// api/_lib/arret-extension-notif.js
// ────────────────────────────────────────────────────────────────────────────
// (23 déc., ext. 5.779 `arretpush`, idée 5 validée par Julien) « PRÉVIENS-MOI SUR LE TÉLÉPHONE QUAND L'EXTENSION S'ARRÊTE ».
// Ce qui existait déjà (et ne bouge pas, on ne le double PAS) :
//   · la VÉRIFICATION (captcha) et la DÉCONNEXION : action `verification` (api/_lib/verification-vinted.js, deco-notif.js) ;
//   · le robot de l'extension dit chaque arrêt une fois DANS le panneau (5.670), sans téléphone.
// Ce qui manquait, ici (action `arret` de /api/push, aucune nouvelle fonction) :
//   · FREIN de Vinted (403/429) LONG : la pause de l'extension a atteint le palier de 2 h ou plus (paliers 15, 30, 60, 120,
//     240 min). Une pause courte se répare seule : jamais dite. Le geste : ne rien relancer (VRM reprend seul à l'heure dite) ;
//   · PAGE CHANGÉE (le détecteur de forme) : une page de Vinted n'a plus la forme que VRM lit, depuis 30 min ou plus, et
//     encore vue dans les 2 dernières heures. Le geste : installer la mise à jour quand VRM la propose ;
//   · « TOUT ARRÊTER » resté posé : SON arrêt d'urgence est toujours là 2 h après (il l'a peut-être oublié, rien ne part).
//     Le geste : Reprendre. Posé il y a moins de 2 h : c'est son geste du moment, rien n'est dit.
// LA PREUVE vient de SES lignes, relues ici avec la clé de service au nom du vendeur de la session — jamais du corps :
//   · `actions_compte_{uid}_{nav}` (publiées par l'extension) : `frein` { h: fin, n: palier, d: depuis } et `ta` { on, at } ;
//   · `harvest_{uid}_forme_inconnue` : `formes[type].depuis` / `vuLe`.
// UNE FOIS PAR ARRÊT : la clé de l'arrêt (frein:depuis · forme:type:depuis · urgence:at) est RÉSERVÉE dans le mémo
// `vrm_arret_dit` (écrit par le serveur seul, comparer-et-échanger) AVANT d'envoyer ; déjà là ⇒ rien, quel que soit le
// navigateur qui demande. Le même arrêt ne sonne jamais deux fois ; un nouvel arrêt (autre `depuis`) est un autre arrêt.
// « PAS SU » (une lecture ratée, un mémo illisible) ⇒ rien n'est envoyé. La nuit (22 h – 8 h, Paris) : rangée dans la
// cloche sans sonner. Famille `capture` (son interrupteur de Réglages → Notifications vaut ici aussi).
// ────────────────────────────────────────────────────────────────────────────
import { proprietaireCourant } from './owner.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { modifierCas } from './suivi-vinted.js';
import { sendPushToAll, instantNotif } from './push.js';
import { DESTINATIONS } from './lien-notif.js';
import { prefixeLike } from '../../src/motifLike.js';
import { estNuitParis } from './deco-notif.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const cle = () => process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || '';
const RE_UID = /^\d{1,20}$/;
export const MEMO_ARRET = 'vrm_arret_dit';
export const ARRETS_DITS = ['frein', 'forme', 'urgence'];
export const FREIN_PALIER_MIN = 4;                 // 4e palier = 120 min (15, 30, 60, 120, 240) : une pause plus courte se répare seule
export const FORME_APRES_MS = 30 * 60000;          // une page changée depuis 30 min au moins…
export const FORME_VUE_MS = 2 * 3600000;           // …et encore vue dans les 2 dernières heures
export const URGENCE_APRES_MS = 2 * 3600000;       // « Tout arrêter » encore posé 2 h après
export const MEMO_MAX = 200;

const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const dateMs = (v) => { if (v == null || v === '') return 0; const n = typeof v === 'number' ? v : Date.parse(String(v)); return Number.isFinite(n) ? n : 0; };

// PUR. L'arrêt EN COURS de ce compte, prouvé par ses lignes, ou null.
//   lignes : [{ id, frein, ta }] (actions_compte_{uid}_*) ; formes : objet `formes` de la ligne forme (null si absente).
// Rend { quoi, cle, heure? (fin du frein, ms), type? } ou null.
export function arretProuve({ uid, quoi, lignes, formes, maintenant = Date.now() }) {
  const u = String(uid || '');
  if (!RE_UID.test(u) || !ARRETS_DITS.includes(quoi)) return null;
  const miennes = (Array.isArray(lignes) ? lignes : []).filter((r) => r && new RegExp(`^actions_compte_${u}_[0-9a-f]{16}$`).test(String(r.id || '')));
  if (quoi === 'frein') {
    let best = null;
    for (const r of miennes) {
      const f = r.frein && typeof r.frein === 'object' ? r.frein : null;
      if (!f) continue;
      const h = num(f.h), n = num(f.n), d = num(f.d);
      if (h > maintenant && n >= FREIN_PALIER_MIN && d > 0 && d <= maintenant + 60000 && (!best || d > best.d)) best = { h, n, d };
    }
    return best ? { quoi, cle: `frein:${u}:${best.d}`, heure: best.h, palier: best.n } : null;
  }
  if (quoi === 'urgence') {
    // La plus récente des lignes fait foi (une levée posée par un autre Chrome est plus récente).
    let der = null;
    for (const r of miennes) { const t = r.ta && typeof r.ta === 'object' ? r.ta : null; if (t && num(t.at) > 0 && (!der || num(t.at) > num(der.at))) der = t; }
    if (!der || der.on !== true) return null;
    const at = num(der.at);
    if (!(at <= maintenant + 60000) || maintenant - at < URGENCE_APRES_MS) return null;
    return { quoi, cle: `urgence:${at}` };
  }
  // forme
  if (!formes || typeof formes !== 'object' || Array.isArray(formes)) return null;
  let best = null;
  for (const [type, f] of Object.entries(formes)) {
    if (!f || typeof f !== 'object' || !/^[a-z_]{1,40}$/i.test(type)) continue;
    const depuis = dateMs(f.depuis), vu = dateMs(f.vuLe);
    if (!(depuis > 0) || maintenant - depuis < FORME_APRES_MS || !(vu > 0) || maintenant - vu > FORME_VUE_MS) continue;
    if (!best || depuis < best.depuis) best = { type, depuis };
  }
  return best ? { quoi, cle: `forme:${u}:${best.type}:${best.depuis}`, type: best.type } : null;
}

// PUR. Rend { dire:false, raison } ou { dire:true, sonner, arret }.
// (23 déc.) `horloge` décide la nuit (sonner ou pas) : l'horloge des notifications (`instantNotif`, api/_lib/push.js — l'heure
// réelle en production, fixée par les bancs), comme toutes les heures calmes ; `maintenant` juge l'arrêt (ses preuves).
export function decisionArret({ uid, quoi, lignes, formes, memo, maintenant = Date.now(), horloge = maintenant }) {
  if (!RE_UID.test(String(uid || ''))) return { dire: false, raison: 'compte invalide' };
  if (!ARRETS_DITS.includes(quoi)) return { dire: false, raison: 'arrêt inconnu' };
  if (lignes === null || (quoi === 'forme' && formes === undefined)) return { dire: false, raison: 'lignes illisibles — rien' };
  const a = arretProuve({ uid, quoi, lignes, formes, maintenant });
  if (!a) return { dire: false, raison: 'aucun arrêt prouvé' };
  if (memo === undefined) return { dire: false, raison: 'mémo illisible — rien' };
  if (memo && memo.dits && memo.dits[a.cle]) return { dire: false, raison: 'même arrêt, déjà dit' };
  return { dire: true, sonner: !estNuitParis(horloge), arret: a };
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

// Réserve la clé AVANT d'envoyer. true = à nous ; sinon rien n'est envoyé.
export async function reserverArret(cleArret, maintenant) {
  let deja = false;
  const r = await modifierCas(MEMO_ARRET, (d) => {
    const dits = d && d.dits && typeof d.dits === 'object' ? { ...d.dits } : {};
    if (dits[cleArret]) { deja = true; return undefined; }
    dits[cleArret] = maintenant;
    const garde = Object.entries(dits).sort((x, y) => num(y[1]) - num(x[1])).slice(0, MEMO_MAX);
    return { ...(d || {}), dits: Object.fromEntries(garde) };
  }).catch(() => null);
  return r === true && !deja;
}

const heureParis = (t) => { try { return new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).format(new Date(t)); } catch (_) { return ''; } };

// Le texte français (repli ; la rédaction `arret` le refait dans la langue du compte).
export function texteArret(nom, a) {
  const n = nom ? `${nom} : ` : '';
  if (a.quoi === 'frein') return { title: 'Pause de prudence', body: `${n}Vinted a demandé de ralentir : reprise à ${heureParis(a.heure) || '—'}, rien à faire.` };   // 28 déc. (robot-limites) : la même phrase que le robot, jamais « freine » ; courte, pour que le NOM du compte tienne (90 caractères)
  if (a.quoi === 'forme') return { title: 'Une page Vinted n’est plus lue', body: `${n}VRM ne lit plus cette page ; installe la mise à jour dès que VRM la propose.` };
  return { title: 'Tout est encore arrêté', body: `${n}aucun geste automatique ; touche Reprendre dans VRM.` };
}

// Rend { status, envoye, raison } — jamais d'exception.
export async function notifierArretExtension(body, { maintenant = Date.now() } = {}) {
  const uid = String(body && body.uid != null ? body.uid : '');
  const quoi = String(body && body.quoi != null ? body.quoi : '');
  if (!RE_UID.test(uid)) return { status: 400, envoye: false, raison: 'compte invalide' };
  if (!ARRETS_DITS.includes(quoi)) return { status: 400, envoye: false, raison: 'arrêt inconnu' };
  if (!proprietaireCourant()) return { status: 401, envoye: false, raison: 'vendeur inconnu' };
  const [lignes, formesRows, memoRows] = await Promise.all([
    quoi === 'forme' ? Promise.resolve([]) : lire(`app_data?id=like.${prefixeLike(`actions_compte_${uid}_`)}&select=id,frein:data->frein,ta:data->ta`),
    quoi === 'forme' ? lire(`app_data?id=eq.harvest_${uid}_forme_inconnue&select=f:data->formes`) : Promise.resolve([]),
    lire(`app_data?id=eq.${MEMO_ARRET}&select=dits:data->dits`),
  ]);
  if (lignes === null || formesRows === null) return { status: 503, envoye: false, raison: 'lignes illisibles — rien envoyé' };
  const formes = quoi === 'forme' ? ((formesRows[0] && formesRows[0].f) || null) : null;
  const memo = memoRows === null ? undefined : memoRows[0] ? { dits: memoRows[0].dits && typeof memoRows[0].dits === 'object' ? memoRows[0].dits : {} } : null;
  const d = decisionArret({ uid, quoi, lignes, formes, memo, maintenant, horloge: instantNotif() });
  if (!d.dire) return { status: d.raison.includes('illisible') ? 503 : 200, envoye: false, raison: d.raison };
  if (!(await reserverArret(d.arret.cle, maintenant))) return { status: 200, envoye: false, raison: 'mémo non écrit ou déjà dit — rien' };
  const comptes = await lire(`vinted_accounts?vinted_user_id=eq.${uid}&select=login`);
  const nom = Array.isArray(comptes) && comptes[0] && typeof comptes[0].login === 'string' ? comptes[0].login.slice(0, 40) : '';
  const envoi = await sendPushToAll({ cat: 'capture', ...(d.sonner ? {} : { discret: true }), ...texteArret(nom, d.arret), tag: `vrm-arret-${d.arret.cle}`, cle: `arret:${d.arret.cle}`,
    url: DESTINATIONS.comptes(),
    redaction: { sorte: 'arret', quoi, compte: nom, heure: quoi === 'frein' ? heureParis(d.arret.heure) : '' } });
  return { status: 200, envoye: !!(envoi && envoi.sent), sonne: d.sonner, raison: (envoi && (envoi.coupe || envoi.erreur || (envoi.calme ? 'heures calmes' : ''))) || '' };
}
