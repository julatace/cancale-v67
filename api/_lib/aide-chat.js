// ═══════════════════════════════════════════════════════════════════════════
// LE CHAT D'AIDE — LE SERVEUR (18 déc. 2026, lot chat-aide)
// ═══════════════════════════════════════════════════════════════════════════
// La forme d'un message : src/aideChat.js (la MÊME que l'app). Le filtre de
// politesse : src/aideChatPolitesse.js. Ici : où c'est rangé, qui lit quoi,
// l'anti-abus, les notifications.
//
// OÙ ÇA VIT (aucune table neuve, aucune migration à appliquer) :
//   · chaque message est UNE ligne `app_data` DU VENDEUR (owner = lui), écrite
//     par le serveur (clé de service) : `aide_msg_v_<AAAAMMJJHH>_<k>` pour lui,
//     `aide_msg_j_<ms>_<hex>` pour une réponse de VRM. « Supprimer mon compte »
//     les efface (toutes ses lignes), l'export RGPD les rend ;
//   · `aide_chat_vu` chez le vendeur : jusqu'où il a lu les réponses ;
//   · `aide_chat_suivi` chez le PROPRIÉTAIRE : par vendeur, lu / résolu, les
//     messages bloqués (compteur), les délais de réponse mesurés, les réponses
//     rapides (comparer-et-échanger sur `rev`).
// QUI LIT : un vendeur, SON fil seulement (l'owner vient de SA session, jamais
//   du corps ni de l'adresse) ; le PROPRIÉTAIRE de l'installation (vérifié ICI,
//   `exigerProprio`), tous les fils. Tout autre compte : 403.
// ⚠️ LE SCEAU : un vendeur peut écrire ses propres lignes `app_data` (RLS). Pour
//   qu'une ligne posée à la main ne passe ni pour une réponse de VRM, ni pour un
//   message (contournant les 20 par heure ou le filtre), chaque message porte
//   deux sceaux HMAC dérivés de la clé de service : `sceau` (tous les champs,
//   l'empreinte de l'image comprise) et `sceauTete` (de, heure, extrait : la
//   boîte du propriétaire ne lit QUE ces scalaires). Sans sceau valable : écarté
//   (le nombre est dit).
// ⚠️ JAMAIS `select=data` sur un message (il peut porter une capture) : chaque
//   lecture PROJETTE ses champs ; l'image ne se lit qu'à la demande, une à la fois.
// ANTI-ABUS : 20 messages par heure et par compte, tenus PAR LA BASE (vingt
//   identifiants possibles par heure, chacun réservé « si absent ») ; texte
//   ≤ 2 000 caractères ; capture ≤ 400 000 caractères ; 3 messages insultants
//   dans l'heure ⇒ envoi suspendu une heure (compté ici, jamais par l'appareil).
// PAS D'IA (Julien, 18 déc.) : il répond lui-même ; rien n'est envoyé seul.
// ═══════════════════════════════════════════════════════════════════════════
import crypto from 'node:crypto';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { proprietaireInstallation } from './signalement.js';
import { modifierLigneCas } from './cas.js';
import { adresseCompte } from './demande-aide.js';
import {
  PREFIXE_MSG, ID_MSG, ID_MSG_VENDEUR, ID_MSG_VRM, ID_VU, ID_SUIVI_CHAT, MESSAGES_PAR_HEURE, CHAMPS_MSG, CHAMPS_TETE,
  normaliserMessage, imageValide, octetsImage, texteChat, extraitDe, delaiHabituel, statutFil, nonLuPar, rapidesPropres,
} from '../../src/aideChat.js';
import { jugerPolitesse, finDePause, PAUSE_MS } from '../../src/aideChatPolitesse.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });
const heureDe = (t) => new Date(t).toISOString().slice(0, 13).replace(/\D/g, '');                 // AAAAMMJJHH (UTC)
const msDe = (t) => new Date(t).toISOString().replace(/\D/g, '').slice(0, 17);                      // AAAAMMJJHHMMSSmmm
export const idMsgVendeur = (t, k) => `${PREFIXE_MSG}v_${heureDe(t)}_${k}`;
export const idMsgVrm = (t, hex) => `${PREFIXE_MSG}j_${msDe(t)}_${hex}`;
const dateIso = (v) => { const t = Date.parse(String(v || '')); return Number.isFinite(t) ? new Date(t).toISOString() : null; };
const DELAIS_GARDES = 50;
const BOITE_FENETRE = 600;
const FIL_MAX = 400;

// ── LES SCEAUX ───────────────────────────────────────────────────────────────
const b64url = (x) => x.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function hmac(service, sorte, owner, id, d, champs) {
  const cle = crypto.createHmac('sha256', String(service)).update(`vrm-aide-chat-v1:${sorte}`).digest();
  const corps = [String(owner).toLowerCase(), id, ...champs.map((c) => (d[c] == null ? '' : String(d[c])))].join('\u0001');
  return b64url(crypto.createHmac('sha256', cle).update(corps).digest()).slice(0, 32);
}
export const sceauMessage = (owner, id, d, service) => (service && d ? hmac(service, 'msg', owner, id, d, CHAMPS_MSG) : null);
export const sceauTete = (owner, id, d, service) => (service && d ? hmac(service, 'tete', owner, id, d, CHAMPS_TETE) : null);
const egal = (a, b) => !!a && !!b && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const empreinteImage = (s) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 32);

// ── LECTURES / ÉCRITURES ─────────────────────────────────────────────────────
async function lireJson(fetcher, adresse, entetes) {
  try { const r = await fetcher(adresse, { headers: entetes }); if (!r.ok) return null; const j = await r.json().catch(() => null); return Array.isArray(j) ? j : null; }
  catch (_) { return null; }
}
async function exigerProprio({ utilisateur, env, fetcher }) {
  if (!cfg(env).service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return { code: 503, corps: { ok: false, raison: 'base' } };
  if (String((utilisateur && utilisateur.id) || '').toLowerCase() !== proprio) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
  return { proprio };
}
const ownerDe = (utilisateur) => { const o = String((utilisateur && utilisateur.id) || '').toLowerCase(); return UUID.test(o) ? o : null; };

// Les champs projetés d'un message (jamais l'image).
const SELECT_FIL = ['id', ...CHAMPS_MSG.map((c) => `${c}:data->>${c}`), 'sceau:data->>sceau'].join(',');
// La forme rendue à l'app : des champs nommés, l'image seulement « il y en a une » (lue à part).
function messagePublic(x) {
  return {
    id: x.id, de: x.de === 'vrm' ? 'vrm' : 'vendeur', at: dateIso(x.at), texte: String(x.texte || ''),
    image: Number(x.imageOctets) > 0 ? { octets: Number(x.imageOctets) } : null,
    contexte: x.de === 'vendeur' ? { version: x.version || '', extension: x.extension || null, ecran: x.ecran || '', navigateur: x.navigateur || 'inconnu', appareil: x.appareil || 'inconnu', systeme: x.systeme || 'autre' } : null,
  };
}
// Le fil d'un vendeur, sceaux vérifiés, du plus ancien au plus récent.
async function lireFilDe(owner, { url, service, fetcher }) {
  const rows = await lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${owner}&id=like.${PREFIXE_MSG}*&select=${SELECT_FIL}&order=data->>at.desc&limit=${FIL_MAX}`, sbCle(service));
  if (!rows) return null;
  let ecartes = 0;
  const msgs = [];
  for (const x of rows) {
    const id = String((x && x.id) || '');
    const bonId = (x.de === 'vendeur' && ID_MSG_VENDEUR.test(id)) || (x.de === 'vrm' && ID_MSG_VRM.test(id));
    if (!bonId || !egal(sceauMessage(owner, id, x, service), String(x.sceau || ''))) { ecartes++; continue; }
    msgs.push(messagePublic(x));
  }
  msgs.sort((a, b) => String(a.at).localeCompare(String(b.at)) || a.id.localeCompare(b.id));
  return { messages: msgs, ecartes };
}
// La ligne de suivi du propriétaire (petite : des dates et des nombres), projetée sur ce qu'on demande.
async function lireSuivi(proprio, select, { url, service, fetcher }) {
  const rows = await lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${proprio}&id=eq.${ID_SUIVI_CHAT}&select=${select}&limit=1`, sbCle(service));
  if (!rows) return null;
  return rows[0] || {};
}
const modifierSuivi = (proprio, modifier, { url, service, fetcher }) => modifierLigneCas({ url, entetes: sbCle(service), owner: proprio, id: ID_SUIVI_CHAT, fetcher, modifier });
// Une clé JSON qui est un identifiant (tirets) : entre guillemets, comme PostgREST l'exige (api/_lib/securite-compte.js).
const cleJson = (k) => encodeURIComponent('"' + k + '"');
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// ── VENDEUR · POST : envoyer un message ──────────────────────────────────────
// `pousser(notif, proprio)` : la route ouvre le contexte du propriétaire (sa notification).
export async function envoyerMessageChat({ utilisateur, corps, env = process.env, fetcher = fetchAvecDelai, pousser = null, maintenant = Date.now() }) {
  const { url, service } = cfg(env);
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const owner = ownerDe(utilisateur);
  if (!owner) return { code: 401, corps: { ok: false, raison: 'session' } };
  const c = objet(corps);
  let image = null;
  if (c.image != null && c.image !== '') { image = imageValide(c.image); if (!image) return { code: 400, corps: { ok: false, raison: 'image' } }; }
  const d = normaliserMessage(c, { image: !!image });
  if (!d) return { code: 400, corps: { ok: false, raison: 'texte' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return { code: 503, corps: { ok: false, raison: 'base' } };
  const ctx = { url, service, fetcher };
  // 1. Une pause en cours (insultes répétées) : rien ne part. « Pas su » n'envoie rien non plus.
  const s = await lireSuivi(proprio, `b:data->bloques->${cleJson(owner)}`, ctx);
  if (!s) return { code: 503, corps: { ok: false, raison: 'base' } };
  const finAvant = finDePause(objet(s.b).recents, maintenant);
  if (finAvant) return { code: 429, corps: { ok: false, raison: 'pause', jusqua: new Date(finAvant).toISOString() } };
  // 2. Le filtre de politesse : refusé, compté chez le propriétaire ; à la 3e fois dans l'heure, la pause.
  if (jugerPolitesse(d.texte).insultant) {
    let fin = 0;
    await modifierSuivi(proprio, (x) => {
      const t = { ...objet(x) };
      const bl = { ...objet(t.bloques) };
      const moi = objet(bl[owner]);
      const recents = [...(Array.isArray(moi.recents) ? moi.recents : []).filter((r) => Date.parse(r) > maintenant - PAUSE_MS), new Date(maintenant).toISOString()].slice(-10);
      fin = finDePause(recents, maintenant);
      bl[owner] = { total: (Number(moi.total) || 0) + 1, dernier: new Date(maintenant).toISOString(), recents };
      t.bloques = bl;
      return t;
    }, ctx);
    return { code: 422, corps: { ok: false, raison: fin ? 'pause' : 'courtois', jusqua: fin ? new Date(fin).toISOString() : null } };
  }
  // 3. Une place parmi les 20 de l'heure, réservée par la base.
  const at = new Date(maintenant).toISOString();
  const data = { de: 'vendeur', at, ...d, imageOctets: image ? octetsImage(image) : null, imageEmpreinte: image ? empreinteImage(image) : null };
  let id = null;
  for (let k = 1; k <= MESSAGES_PAR_HEURE && !id; k++) {
    const essai = idMsgVendeur(maintenant, k);
    const ligne = { ...data, sceau: sceauMessage(owner, essai, data, service), sceauTete: sceauTete(owner, essai, data, service), ...(image ? { image } : {}) };
    let r;
    try {
      r = await fetcher(`${url}/rest/v1/app_data?on_conflict=owner,id`, {
        method: 'POST',
        headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' },
        body: JSON.stringify([{ owner, id: essai, data: ligne, updated_at: at }]),
      });
    } catch (_) { return { code: 503, corps: { ok: false, raison: 'base' } }; }
    if (!r.ok) return { code: 503, corps: { ok: false, raison: 'base' } };
    const j = await r.json().catch(() => null);
    if (!Array.isArray(j)) return { code: 503, corps: { ok: false, raison: 'base' } };
    if (j.length === 1) id = essai;
  }
  if (!id) return { code: 429, corps: { ok: false, raison: 'trop', max: MESSAGES_PAR_HEURE, reessayerDans: 60 - new Date(maintenant).getUTCMinutes() } };
  // 4. Le propriétaire prévenu (tenté ; jamais une raison de dire « pas envoyé »).
  let notifie = null;
  if (pousser) {
    try {
      const corpsNotif = d.extrait.length > 90 ? d.extrait.slice(0, 89) + '…' : d.extrait;
      const r = await pousser({ cat: 'signalement', title: '💬 Nouveau message d’aide', body: corpsNotif, tag: `aide-chat-${owner.slice(0, 8)}`, url: '/?tab=settings&section=aideboite' }, proprio);
      notifie = !!(r && r.sent > 0);
    } catch (_) { notifie = false; }
  }
  return { code: 200, corps: { ok: true, message: messagePublic({ id, ...data }), notifie } };
}

// ── VENDEUR · GET vue=fil : SON fil, l'habitude de réponse, la pause éventuelle ─
export async function filVendeur({ utilisateur, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const { url, service } = cfg(env);
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const owner = ownerDe(utilisateur);
  if (!owner) return { code: 401, corps: { ok: false, raison: 'session' } };
  const ctx = { url, service, fetcher };
  const proprio = await proprietaireInstallation({ env, fetcher });
  const [fil, vu, s] = await Promise.all([
    lireFilDe(owner, ctx),
    lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${owner}&id=eq.${ID_VU}&select=vu:data->>vu&limit=1`, sbCle(service)),
    proprio ? lireSuivi(proprio, `delais:data->delais,b:data->bloques->${cleJson(owner)}`, ctx) : Promise.resolve(null),
  ]);
  if (!fil) return { code: 503, corps: { ok: false, raison: 'base' } };
  const fin = s ? finDePause(objet(s.b).recents, maintenant) : 0;
  return { code: 200, corps: {
    ok: true, messages: fil.messages, ecartes: fil.ecartes,
    vu: vu && vu[0] ? dateIso(vu[0].vu) : null,
    delaiHeures: s ? delaiHabituel(s.delais) : null,
    pause: fin ? new Date(fin).toISOString() : null,
  } };
}
// ── VENDEUR · GET vue=etat : combien de réponses il n'a pas lues (léger : deux scalaires par réponse) ─
export async function etatVendeur({ utilisateur, env = process.env, fetcher = fetchAvecDelai }) {
  const { url, service } = cfg(env);
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const owner = ownerDe(utilisateur);
  if (!owner) return { code: 401, corps: { ok: false, raison: 'session' } };
  const [rep, vu] = await Promise.all([
    lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${owner}&id=like.${PREFIXE_MSG}j_*&select=id,${CHAMPS_TETE.map((c) => `${c}:data->>${c}`).join(',')},sceauTete:data->>sceauTete&order=data->>at.desc&limit=50`, sbCle(service)),
    lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${owner}&id=eq.${ID_VU}&select=vu:data->>vu&limit=1`, sbCle(service)),
  ]);
  if (!rep || !vu) return { code: 503, corps: { ok: false, raison: 'base' } };
  const l = Date.parse((vu[0] && vu[0].vu) || '');
  const valides = rep.filter((x) => x.de === 'vrm' && ID_MSG_VRM.test(String(x.id || '')) && egal(sceauTete(owner, x.id, x, service), String(x.sceauTete || '')));
  return { code: 200, corps: { ok: true, nonLus: valides.filter((x) => !Number.isFinite(l) || Date.parse(x.at) > l).length } };
}
// ── VENDEUR · POST {action:'vu'} : il a lu jusqu'à maintenant ────────────────
export async function marquerVuVendeur({ utilisateur, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const { url, service } = cfg(env);
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const owner = ownerDe(utilisateur);
  if (!owner) return { code: 401, corps: { ok: false, raison: 'session' } };
  const at = new Date(maintenant).toISOString();
  try {
    const r = await fetcher(`${url}/rest/v1/app_data?on_conflict=owner,id`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([{ owner, id: ID_VU, data: { vu: at }, updated_at: at }]) });
    if (!r.ok) return { code: 503, corps: { ok: false, raison: 'base' } };
  } catch (_) { return { code: 503, corps: { ok: false, raison: 'base' } }; }
  return { code: 200, corps: { ok: true, vu: at } };
}

// ── GET vue=image&id=…[&de=…] : une capture, une à la fois ─────────────────
// Le vendeur : SA capture seulement (`de` ignoré) ; le propriétaire : celle de n'importe quel fil.
export async function imageChat({ utilisateur, query, env = process.env, fetcher = fetchAvecDelai }) {
  const { url, service } = cfg(env);
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const moi = ownerDe(utilisateur);
  if (!moi) return { code: 401, corps: { ok: false, raison: 'session' } };
  const q = objet(query);
  const id = String(q.id || '');
  if (!ID_MSG.test(id)) return { code: 400, corps: { ok: false, raison: 'id' } };
  let owner = moi;
  const de = String(q.de || '').toLowerCase();
  if (de && de !== moi) {
    const p = await exigerProprio({ utilisateur, env, fetcher });
    if (!p.proprio) return p;
    if (!UUID.test(de)) return { code: 400, corps: { ok: false, raison: 'id' } };
    owner = de;
  }
  const rows = await lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${owner}&id=eq.${id}&select=${SELECT_FIL},image:data->>image&limit=1`, sbCle(service));
  if (!rows) return { code: 503, corps: { ok: false, raison: 'base' } };
  const x = rows[0];
  if (!x || !x.image || !egal(sceauMessage(owner, id, x, service), String(x.sceau || '')) || empreinteImage(x.image) !== x.imageEmpreinte || !imageValide(x.image)) return { code: 404, corps: { ok: false, raison: 'absente' } };
  return { code: 200, corps: { ok: true, id, image: x.image } };
}

// ── PROPRIÉTAIRE · GET vue=boite[&q=…] : toutes les conversations ────────────
const motRecherche = (q) => String(q || '').replace(/[*%,()"'\\:.]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
export async function boiteProprio({ utilisateur, query, env = process.env, fetcher = fetchAvecDelai, adresseDe = null }) {
  const p = await exigerProprio({ utilisateur, env, fetcher });
  if (!p.proprio) return p;
  const { url, service } = cfg(env);
  const ctx = { url, service, fetcher };
  const q = motRecherche(objet(query).q);
  const filtre = q ? `&data->>texte=ilike.${encodeURIComponent(`*${q}*`)}` : '';
  const [rows, suivi] = await Promise.all([
    lireJson(fetcher, `${url}/rest/v1/app_data?id=like.${PREFIXE_MSG}*${filtre}&select=owner,id,${CHAMPS_TETE.map((c) => `${c}:data->>${c}`).join(',')},sceauTete:data->>sceauTete&order=data->>at.desc&limit=${BOITE_FENETRE}`, sbCle(service)),
    lireSuivi(p.proprio, 'conv:data->conv,bloques:data->bloques,rapides:data->rapides,delais:data->delais', ctx),
  ]);
  if (!rows || !suivi) return { code: 503, corps: { ok: false, raison: 'base' } };
  const conv = objet(suivi.conv), bloques = objet(suivi.bloques);
  const fils = new Map();
  let ecartes = 0;
  for (const x of rows) {
    const owner = String((x && x.owner) || '').toLowerCase(), id = String((x && x.id) || '');
    const bonId = (x.de === 'vendeur' && ID_MSG_VENDEUR.test(id)) || (x.de === 'vrm' && ID_MSG_VRM.test(id));
    if (!UUID.test(owner) || !bonId || !egal(sceauTete(owner, id, x, service), String(x.sceauTete || ''))) { ecartes++; continue; }
    const f = fils.get(owner) || { de: owner, dernier: null, dernierVendeur: null, messages: 0 };
    f.messages++;
    if (!f.dernier) f.dernier = { de: x.de, at: dateIso(x.at), extrait: String(x.extrait || '') };
    if (x.de === 'vendeur' && !f.dernierVendeur) f.dernierVendeur = dateIso(x.at);
    fils.set(owner, f);
  }
  // Un vendeur bloqué sans message rangé (toutes ses tentatives refusées) : visible aussi, pour son compteur.
  if (!q) for (const [o, b] of Object.entries(bloques)) if (UUID.test(o) && !fils.has(o) && Number(objet(b).total) > 0) fils.set(o, { de: o, dernier: null, dernierVendeur: null, messages: 0 });
  const liste = [...fils.values()].map((f) => {
    const c = objet(conv[f.de]), b = objet(bloques[f.de]);
    return { ...f, statut: statutFil({ resoluLe: c.resoluLe, dernierVendeur: f.dernierVendeur }), nonLu: nonLuPar({ lu: c.lu, dernier: f.dernierVendeur }), bloques: Number(b.total) || 0, bloqueLe: dateIso(b.dernier) };
  });
  liste.sort((a, b) => (Number(b.nonLu) - Number(a.nonLu)) || String((b.dernier && b.dernier.at) || '').localeCompare(String((a.dernier && a.dernier.at) || '')));
  const lecteur = adresseDe || ((o) => adresseCompte(o, { env, fetcher }));
  const adresses = new Map(await Promise.all(liste.slice(0, 60).map(async (f) => [f.de, await lecteur(f.de).catch(() => null)])));
  for (const f of liste) f.email = adresses.get(f.de) || null;
  return { code: 200, corps: { ok: true, fils: liste, nonLus: liste.filter((f) => f.nonLu).length, ecartes, rapides: rapidesPropres(suivi.rapides), delaiHeures: delaiHabituel(suivi.delais), recherche: q || null } };
}
// ── PROPRIÉTAIRE · GET vue=fil&de=… : un fil entier ─────────────────────────
export async function filProprio({ utilisateur, query, env = process.env, fetcher = fetchAvecDelai, adresseDe = null }) {
  const p = await exigerProprio({ utilisateur, env, fetcher });
  if (!p.proprio) return p;
  const de = String(objet(query).de || '').toLowerCase();
  if (!UUID.test(de)) return { code: 400, corps: { ok: false, raison: 'id' } };
  const { url, service } = cfg(env);
  const ctx = { url, service, fetcher };
  const [fil, s] = await Promise.all([lireFilDe(de, ctx), lireSuivi(p.proprio, `c:data->conv->${cleJson(de)},b:data->bloques->${cleJson(de)},rapides:data->rapides`, ctx)]);
  if (!fil || !s) return { code: 503, corps: { ok: false, raison: 'base' } };
  const c = objet(s.c), b = objet(s.b);
  const dernierVendeur = [...fil.messages].reverse().find((m) => m.de === 'vendeur');
  const email = await (adresseDe || ((o) => adresseCompte(o, { env, fetcher })))(de).catch(() => null);
  return { code: 200, corps: { ok: true, de, email: email || null, messages: fil.messages, ecartes: fil.ecartes, statut: statutFil({ resoluLe: c.resoluLe, dernierVendeur: dernierVendeur && dernierVendeur.at }), bloques: Number(b.total) || 0, rapides: rapidesPropres(s.rapides) } };
}
// ── PROPRIÉTAIRE · POST {action:'repondre', de, texte} ──────────────────────
export async function repondreChat({ utilisateur, corps, env = process.env, fetcher = fetchAvecDelai, pousser = null, maintenant = Date.now(), hasard = () => crypto.randomBytes(3).toString('hex') }) {
  const p = await exigerProprio({ utilisateur, env, fetcher });
  if (!p.proprio) return p;
  const c = objet(corps);
  const de = String(c.de || '').toLowerCase();
  if (!UUID.test(de)) return { code: 400, corps: { ok: false, raison: 'id' } };
  const texte = texteChat(c.texte);
  if (texte.length < 1) return { code: 400, corps: { ok: false, raison: 'texte' } };
  const { url, service } = cfg(env);
  const ctx = { url, service, fetcher };
  // Le délai de cette réponse : depuis le PREMIER message du vendeur resté sans réponse (lu avant d'écrire).
  // (Seules les lignes SCELLÉES comptent : une « réponse » posée à la main ne fausse pas la mesure.)
  const tetes = await lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${de}&id=like.${PREFIXE_MSG}*&select=id,${CHAMPS_TETE.map((k) => `${k}:data->>${k}`).join(',')},sceauTete:data->>sceauTete&order=data->>at.desc&limit=100`, sbCle(service));
  if (!tetes) return { code: 503, corps: { ok: false, raison: 'base' } };
  let attente = null;
  for (const x of tetes) {
    if (!ID_MSG.test(String(x.id || '')) || !egal(sceauTete(de, x.id, x, service), String(x.sceauTete || ''))) continue;
    if (x.de === 'vrm') break;
    if (x.de === 'vendeur') attente = x.at;
  }
  const at = new Date(maintenant).toISOString();
  const id = idMsgVrm(maintenant, String(hasard()).replace(/[^0-9a-f]/g, '').padEnd(6, '0').slice(0, 6));
  const data = { de: 'vrm', at, texte, extrait: extraitDe(texte, false), version: '', extension: null, ecran: '', navigateur: '', appareil: '', systeme: '', imageOctets: null, imageEmpreinte: null };
  const ligne = { ...data, sceau: sceauMessage(de, id, data, service), sceauTete: sceauTete(de, id, data, service) };
  try {
    const r = await fetcher(`${url}/rest/v1/app_data`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify([{ owner: de, id, data: ligne, updated_at: at }]) });
    if (!r.ok) return { code: 503, corps: { ok: false, raison: 'base' } };
  } catch (_) { return { code: 503, corps: { ok: false, raison: 'base' } }; }
  // Lu, et le délai mesuré (tenté : la réponse est rangée, c'est ce qui compte).
  const minutes = attente && Number.isFinite(Date.parse(attente)) ? Math.max(0, Math.round((maintenant - Date.parse(attente)) / 60000)) : null;
  await modifierSuivi(p.proprio, (x) => {
    const t = { ...objet(x) };
    const cv = { ...objet(t.conv) };
    cv[de] = { ...objet(cv[de]), lu: at };
    t.conv = cv;
    if (minutes != null) t.delais = [...(Array.isArray(t.delais) ? t.delais : []), minutes].slice(-DELAIS_GARDES);
    return t;
  }, ctx).catch(() => null);
  let notifie = null;
  if (pousser) {
    try {
      const corpsNotif = texte.length > 90 ? texte.slice(0, 89) + '…' : texte;
      const r = await pousser({ cat: 'signalement', title: '💬 VRM t’a répondu', body: corpsNotif, tag: 'vrm-aide-chat', url: '/?aide=chat' }, de);
      notifie = !!(r && r.sent > 0);
    } catch (_) { notifie = false; }
  }
  return { code: 200, corps: { ok: true, de, message: messagePublic({ id, ...data }), notifie, delaiMinutes: minutes } };
}
// ── PROPRIÉTAIRE · POST {action:'lu'|'statut'|'rapides', …} ─────────────────
export async function suiviChat({ utilisateur, corps, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const p = await exigerProprio({ utilisateur, env, fetcher });
  if (!p.proprio) return p;
  const c = objet(corps);
  const { url, service } = cfg(env);
  const at = new Date(maintenant).toISOString();
  let modifier;
  let rendu = {};
  if (c.action === 'rapides') {
    const rapides = rapidesPropres(c.rapides);
    modifier = (x) => ({ ...objet(x), rapides });
    rendu = { rapides };
  } else {
    const de = String(c.de || '').toLowerCase();
    if (!UUID.test(de)) return { code: 400, corps: { ok: false, raison: 'id' } };
    if (c.action === 'lu') { modifier = (x) => { const t = { ...objet(x) }; t.conv = { ...objet(t.conv), [de]: { ...objet(objet(t.conv)[de]), lu: at } }; return t; }; rendu = { de, lu: at }; }
    else if (c.action === 'statut' && (c.statut === 'resolu' || c.statut === 'ouvert')) {
      const resolu = c.statut === 'resolu';
      modifier = (x) => { const t = { ...objet(x) }; const cur = { ...objet(objet(t.conv)[de]) }; if (resolu) cur.resoluLe = at; else delete cur.resoluLe; t.conv = { ...objet(t.conv), [de]: cur }; return t; };
      rendu = { de, statut: c.statut };
    } else return { code: 400, corps: { ok: false, raison: 'action' } };
  }
  const r = await modifierSuivi(p.proprio, modifier, { url, service, fetcher });
  if (r !== true) return { code: 503, corps: { ok: false, raison: 'base' } };
  return { code: 200, corps: { ok: true, ...rendu } };
}

// ── LA ROUTE (api/compte.js `mode=aide-chat`) : qui fait quoi ───────────────
// GET  vue=fil (vendeur : SON fil ; propriétaire avec de= : un fil) · vue=etat · vue=image · vue=boite (propriétaire)
// POST {texte, image?, contexte…} (vendeur) · {action:'vu'} (vendeur) · {action:'repondre'|'lu'|'statut'|'rapides'} (propriétaire)
export async function routeAideChat({ methode, utilisateur, query, corps, env = process.env, fetcher = fetchAvecDelai, pousser = null, maintenant = Date.now(), adresseDe = null }) {
  const q = objet(query);
  if (methode === 'GET') {
    if (q.vue === 'boite') return boiteProprio({ utilisateur, query: q, env, fetcher, adresseDe });
    if (q.vue === 'image') return imageChat({ utilisateur, query: q, env, fetcher });
    if (q.vue === 'etat') return etatVendeur({ utilisateur, env, fetcher });
    if (q.de) return filProprio({ utilisateur, query: q, env, fetcher, adresseDe });
    return filVendeur({ utilisateur, env, fetcher, maintenant });
  }
  const c = objet(corps);
  if (c.action === 'vu') return marquerVuVendeur({ utilisateur, env, fetcher, maintenant });
  if (c.action === 'repondre') return repondreChat({ utilisateur, corps: c, env, fetcher, pousser, maintenant });
  if (c.action === 'lu' || c.action === 'statut' || c.action === 'rapides') return suiviChat({ utilisateur, corps: c, env, fetcher, maintenant });
  if (c.action) return { code: 400, corps: { ok: false, raison: 'action' } };
  return envoyerMessageChat({ utilisateur, corps: c, env, fetcher, pousser, maintenant });
}
