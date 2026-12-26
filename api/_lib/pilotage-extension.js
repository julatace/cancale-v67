// ════════════════════════════════════════════════════════════════════════════
//  LE PILOTAGE DE L'EXTENSION CHEZ LES CLIENTS — LE SERVEUR (23 déc. 2026, idées 2 à 5 validées : « Lance les 8 idées »)
// ════════════════════════════════════════════════════════════════════════════
// Récit : docs/passation/2026-12-23-ext-pilotage.md. La règle (pure) : src/extension/pilotageRegle.js.
//
// QUATRE PORTES, toutes dans api/compte.js (aucune 13e fonction) :
//   · GET  /api/compte?mode=config-extension — la configuration signée d'avant, et À CÔTÉ (champ frère, jamais dans
//     `charge` : `formeConfig` des versions publiées refuse une clé inconnue) la liste SIGNÉE des fonctions coupées,
//     `coupees: { cle, charge, sig }`, format fixé avec l'extension 5.774 (passation ext-solide §6). Lue par
//     `rafraichirCoupees` ; sans liste ⇒ rien de coupé ; état pas lu ⇒ 503 (l'extension ne change RIEN).
//   · GET  /api/compte?mode=config-extension&quoi=pilotage — PUBLIQUE, lue par l'app (src/MajExtension.jsx) : les coupures et la
//     version proposée à tous / le retour. Signée (ECDSA, la clé de la configuration distante) quand la clé est posée,
//     `sig: null` sinon. Aucune donnée d'un vendeur. Lecture ratée ⇒ 503 (et l'extension ne coupe RIEN).
//   · GET/POST /api/compte?mode=pilotage&quoi=extension — le PROPRIÉTAIRE de l'installation seul (403 sinon) : l'état, le
//     journal, les pannes des 7 jours ; les gestes (couper, rétablir, proposer à tous, automatique, revenir, fin du retour).
//   · POST /api/compte?mode=rapport-extension&quoi=panne — une session VRM : des signaux ANONYMES (migration 070).
//
// OÙ C'EST RANGÉ : l'état dans UNE ligne `app_data` du propriétaire (`vrm_ext_pilotage`, owner = lui), écrite par
// comparer-et-échanger sur `data.rev` ; une lecture ratée n'écrit RIEN (503). Chaque geste entre au journal (100 derniers),
// et chacun est réversible (rétablir, fin du retour, retour à « sur mon clic »). Les pannes : la table `vrm_ext_pannes`
// (migration 070, PAS APPLIQUÉE par un agent) — absente ⇒ 503 `migration-070`, rien n'est rangé ailleurs.
import crypto from 'crypto';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { proprietaireInstallation } from './signalement.js';
import { clePriveeConfig, CONFIG_CLE_ID, enveloppeConfig } from './config-extension.js';
import { FONCTIONS_EXT, raisonCourte, versionOk, cmpVersion, deploiementEffectif, COUPEES_DUREE_MS, COUPEES_NOM, normaliserPannes, grouperPannes, PANNES_PAR_HEURE } from '../../src/extension/pilotageRegle.js';

export const ID_PILOTAGE = 'vrm_ext_pilotage';
export const JOURNAL_MAX = 100;
export const CACHE_PUBLIC_MS = 60 * 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });
const objet = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});

// L'état rangé, relu tel qu'on accepte de le servir (une clé inconnue tombe).
export function normaliserEtat(d0) {
  const d = objet(d0);
  const coupures = {};
  for (const f of FONCTIONS_EXT) {
    const c = objet(objet(d.coupures)[f]);
    if (c.coupee === true) coupures[f] = { coupee: true, raison: raisonCourte(c.raison), at: String(c.at || '') || null };
  }
  const dp = objet(d.deploiement);
  const deploiement = {
    tous: versionOk(dp.tous) ? dp.tous : null,
    nouvelle: versionOk(dp.nouvelle) ? dp.nouvelle : null,
    nouvelleDepuis: Number.isFinite(Date.parse(String(dp.nouvelleDepuis || ''))) ? dp.nouvelleDepuis : null,
    auto: dp.auto === true,
    retour: versionOk(dp.retour) ? dp.retour : null,
    retourAt: dp.retourAt || null,
  };
  const journal = (Array.isArray(d.journal) ? d.journal : []).filter((x) => x && typeof x === 'object').slice(-JOURNAL_MAX)
    .map((x) => ({ at: String(x.at || ''), quoi: String(x.quoi || '').slice(0, 20), ...(x.f ? { f: String(x.f).slice(0, 32) } : {}), ...(x.v ? { v: String(x.v).slice(0, 20) } : {}), ...(x.raison ? { raison: raisonCourte(x.raison) } : {}) }));
  return { rev: Number.isInteger(Number(d.rev)) ? Number(d.rev) : 0, coupures, deploiement, journal };
}

// Ce que la porte PUBLIQUE dit (format 1, lu par l'extension — voir la passation, « Format ») : jamais le journal.
export function chargePublique(etat, { pannesNouvelle = null, maintenant = Date.now() } = {}) {
  const e = normaliserEtat(etat);
  const eff = deploiementEffectif(e.deploiement, { pannesNouvelle, maintenant });
  const coupures = {};
  for (const [f, c] of Object.entries(e.coupures)) coupures[f] = { raison: c.raison, depuis: c.at };
  return { format: 1, nom: 'vrm-pilotage-extension', emise: new Date(maintenant).toISOString(), coupures, deploiement: { tous: eff.tous, retour: eff.retour } };
}
export function enveloppePilotage(charge, cle = clePriveeConfig()) {
  const texte = JSON.stringify(charge);
  const sig = cle ? crypto.sign('sha256', Buffer.from(texte, 'utf8'), { key: cle, dsaEncoding: 'ieee-p1363' }).toString('base64') : null;
  return { format: 1, cle: cle ? CONFIG_CLE_ID : null, charge: texte, sig };
}

// La ligne du propriétaire : { proprio, ligne } ; `ligne` null = pas encore écrite ; undefined = lecture ratée.
async function lireEtat({ env, fetcher, proprio }) {
  const { url, service } = cfg(env);
  try {
    const r = await fetcher(`${url}/rest/v1/app_data?owner=eq.${proprio}&id=eq.${ID_PILOTAGE}&select=data&limit=1`, { headers: sbCle(service) });
    if (!r || !r.ok) return undefined;
    const j = await r.json().catch(() => null);
    return Array.isArray(j) ? (j[0] || null) : undefined;
  } catch (_) { return undefined; }
}

// Le nombre de signaux de panne sur une version depuis une date : nombre, ou null (pas su, table absente comprise).
async function pannesDepuis({ env, fetcher, version, depuis }) {
  const { url, service } = cfg(env);
  if (!versionOk(version) || !depuis) return null;
  try {
    const r = await fetcher(`${url}/rest/v1/vrm_ext_pannes?version=eq.${version}&heure=gte.${encodeURIComponent(new Date(Date.parse(depuis) - 3600e3).toISOString())}&select=n&limit=1`, { headers: sbCle(service) });
    if (!r || !r.ok) return null;
    const j = await r.json().catch(() => null);
    return Array.isArray(j) ? j.length : null;
  } catch (_) { return null; }
}

// La liste SIGNÉE des fonctions coupées (format de l'extension 5.774) : null sans coupure ou sans clé (une liste non
// signée serait refusée par l'extension : ne rien servir plutôt qu'un faux « coupé »).
export function coupeesSignees(etat, { cle = clePriveeConfig(), maintenant = Date.now() } = {}) {
  const f = Object.keys(normaliserEtat(etat).coupures);
  if (!f.length || !cle) return null;
  const charge = JSON.stringify({ format: 1, nom: COUPEES_NOM, emise: maintenant, jusqua: maintenant + COUPEES_DUREE_MS, f: f.slice(0, 20) });
  const sig = crypto.sign('sha256', Buffer.from(charge, 'utf8'), { key: cle, dsaEncoding: 'ieee-p1363' }).toString('base64');
  return { cle: CONFIG_CLE_ID, charge, sig };
}

// GET ?mode=config-extension : la configuration d'avant + `coupees`. Sans clé : 503 `cle_absente` (comme avant). Sans base
// configurée : la configuration seule (rien n'a pu être coupé). Propriétaire ou état pas lus : 503 — JAMAIS la
// configuration sans `coupees`, que l'extension lirait « plus rien de coupé ».
let _memoConfig = null;
export function oublierConfigCoupees() { _memoConfig = null; }
// (24 déc., fusion du canal test du 22 déc.) `config` : la configuration à signer quand l'extension demande `&canal=1`
// (api/_lib/config-extension.js `configAvecCanal`) ; absente ⇒ celle d'avant. Le mémo de 60 s ne garde que celle d'avant
// (la version « canal » a son propre mémo de 30 s, `canalMemo`) : jamais l'une servie à la place de l'autre.
export async function routeConfigAvecCoupees({ env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now(), cle, config } = {}) {
  const k = cle === undefined ? clePriveeConfig(env) : cle;
  const base = enveloppeConfig(config, k);
  if (!base) return { code: 503, corps: { ok: false, raison: 'cle_absente' } };
  const memoOk = config === undefined;
  if (memoOk && _memoConfig && maintenant - _memoConfig.at < CACHE_PUBLIC_MS) return { code: 200, corps: _memoConfig.corps };
  const { service } = cfg(env);
  if (!service) return { code: 200, corps: base };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return { code: 503, corps: { ok: false, raison: 'proprietaire' } };
  const ligne = await lireEtat({ env, fetcher, proprio });
  if (ligne === undefined) return { code: 503, corps: { ok: false, raison: 'base' } };
  const coupees = coupeesSignees(ligne && ligne.data, { cle: k, maintenant });
  const corps = coupees ? { ...base, coupees } : base;
  if (memoOk) _memoConfig = { at: maintenant, corps };
  return { code: 200, corps };
}

let _memo = null;   // { at, corps } — 60 s : la porte publique est lue par chaque extension
export function oublierPilotagePublic() { _memo = null; _memoConfig = null; }
export async function routePilotagePublic({ env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now(), cle } = {}) {
  if (_memo && maintenant - _memo.at < CACHE_PUBLIC_MS) return { code: 200, corps: _memo.corps };
  const { service } = cfg(env);
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return { code: 503, corps: { ok: false, raison: 'proprietaire' } };
  const ligne = await lireEtat({ env, fetcher, proprio });
  if (ligne === undefined) return { code: 503, corps: { ok: false, raison: 'base' } };
  const etat = normaliserEtat(ligne && ligne.data);
  const dp = etat.deploiement;
  const pannes = dp.auto && dp.nouvelle ? await pannesDepuis({ env, fetcher, version: dp.nouvelle, depuis: dp.nouvelleDepuis }) : null;
  const corps = enveloppePilotage(chargePublique(etat, { pannesNouvelle: pannes, maintenant }), cle === undefined ? clePriveeConfig(env) : cle);
  _memo = { at: maintenant, corps };
  return { code: 200, corps };
}

// ── LES PANNES (migration 070) ────────────────────────────────────────────────────────────────────────────────────────
// L'empreinte d'un vendeur : HMAC à clé secrète, propre aux pannes (jamais rendue, ni à lui ni au propriétaire).
export function empreinteVendeur(uid, env = process.env) {
  const cle = String(env.VRM_USAGE_SEL || '') || ('vrm-pannes|' + cfg(env).service);
  if (!cle || cle === 'vrm-pannes|' || !UUID.test(String(uid || ''))) return '';
  return crypto.createHmac('sha256', cle).update('vrm-pannes-v1|' + String(uid).toLowerCase()).digest('hex').slice(0, 32);
}
const recus = new Map();   // empreinte → [instants] (mémoire de la fonction ; la base tient aussi le plafond)
export function oublierPlafondsPannes() { recus.clear(); }
function sousPlafond(emp, nb, maintenant) {
  const l = (recus.get(emp) || []).filter((t) => maintenant - t < 3600e3);
  if (l.length + nb > PANNES_PAR_HEURE) { recus.set(emp, l); return false; }
  for (let k = 0; k < nb; k++) l.push(maintenant);
  recus.set(emp, l);
  if (recus.size > 5000) recus.delete(recus.keys().next().value);
  return true;
}
export async function recevoirPannes({ utilisateur, corps, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const { url, service } = cfg(env);
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  if (!utilisateur || !UUID.test(String(utilisateur.id || ''))) return { code: 401, corps: { ok: false, raison: 'session' } };
  const lignes = normaliserPannes(corps);
  if (!lignes) return { code: 400, corps: { ok: false, raison: 'forme' } };
  const emp = empreinteVendeur(utilisateur.id, env);
  if (!emp) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  if (!sousPlafond(emp, lignes.length, maintenant)) return { code: 429, corps: { ok: false, raison: 'plafond', max: PANNES_PAR_HEURE } };
  let r;
  try { r = await fetcher(`${url}/rest/v1/rpc/vrm_ext_pannes_ajouter`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json' }, body: JSON.stringify({ p_vendeur: emp, p_lignes: lignes }) }); } catch (_) { return { code: 503, corps: { ok: false, raison: 'base' } }; }
  if (r && r.status === 404) return { code: 503, corps: { ok: false, raison: 'migration-070', disponible: false } };
  if (!r || !r.ok) return { code: 503, corps: { ok: false, raison: 'base' } };
  const n = await r.json().catch(() => null);
  return { code: 200, corps: { ok: true, ranges: Number.isInteger(n) ? n : null } };
}
// Les lignes brutes des 7 jours (24 déc., erreurs-du-jour : la carte « Erreurs du jour » les relit sur 24 h ET 7 j) :
// { etat: 'lu', lignes } · { etat: 'migration-070' } · { etat: 'pas-su' }. Une page ratée ⇒ « pas su » (jamais une partie).
export async function lirePannesLignes7j({ env, fetcher, maintenant = Date.now() }) {
  const { url, service } = cfg(env);
  if (!service) return { etat: 'pas-su' };
  const depuis = new Date(maintenant - 7 * 864e5).toISOString();
  const out = [];
  for (let p = 0; p < 50; p++) {
    let r;
    try { r = await fetcher(`${url}/rest/v1/vrm_ext_pannes?heure=gte.${encodeURIComponent(depuis)}&select=heure,vendeur,fonction,version,type,champ,n&order=heure.asc,vendeur.asc,fonction.asc,version.asc,type.asc,champ.asc`, { headers: { ...sbCle(service), 'Range-Unit': 'items', Range: `${p * 1000}-${p * 1000 + 999}` } }); } catch (_) { return { etat: 'pas-su' }; }
    if (r && r.status === 404) return { etat: 'migration-070' };
    if (r && r.status === 416 && p > 0) break;
    if (!r || !(r.ok || r.status === 206)) return { etat: 'pas-su' };
    const j = await r.json().catch(() => null);
    if (!Array.isArray(j)) return { etat: 'pas-su' };
    out.push(...j);
    if (j.length < 1000) return { etat: 'lu', lignes: out };
  }
  return out.length ? { etat: 'lu', lignes: out } : { etat: 'pas-su' };
}
// Les pannes des 7 jours, groupées : { etat: 'lu', groupes } · { etat: 'migration-070' } · { etat: 'pas-su' }.
export async function lirePannes7j({ env, fetcher, maintenant = Date.now() }) {
  const l = await lirePannesLignes7j({ env, fetcher, maintenant });
  return l.etat === 'lu' ? { etat: 'lu', groupes: grouperPannes(l.lignes, { maintenant }) } : l;
}

// ── L'ADMINISTRATION (propriétaire seul) ──────────────────────────────────────────────────────────────────────────────
// Un geste appliqué à l'état ⇒ le nouvel état, ou { erreur }. Pure (jugée par scripts/audit-ext-pilotage.cjs).
export function appliquerGeste(etat0, geste, { maintenant = Date.now() } = {}) {
  const e = normaliserEtat(etat0);
  const g = objet(geste);
  const at = new Date(maintenant).toISOString();
  const noter = (x) => { e.journal = [...e.journal, { at, ...x }].slice(-JOURNAL_MAX); };
  const dp = e.deploiement;
  switch (g.quoi) {
    case 'couper': {
      if (!FONCTIONS_EXT.includes(g.f)) return { erreur: 'fonction' };
      const raison = raisonCourte(g.raison);
      e.coupures[g.f] = { coupee: true, raison, at }; noter({ quoi: 'couper', f: g.f, raison }); break;
    }
    case 'retablir': {
      if (!FONCTIONS_EXT.includes(g.f)) return { erreur: 'fonction' };
      if (!e.coupures[g.f]) return { erreur: 'pas-coupee' };
      delete e.coupures[g.f]; noter({ quoi: 'retablir', f: g.f }); break;
    }
    case 'vue': {   // l'Administration a vu la version de SON app (`build`) : arme le déploiement, note une nouvelle version
      if (!versionOk(g.build)) return { erreur: 'version' };
      if (!dp.tous) { dp.tous = g.build; noter({ quoi: 'armer', v: g.build }); break; }
      if (cmpVersion(g.build, dp.tous) > 0 && dp.nouvelle !== g.build && !(dp.nouvelle && cmpVersion(dp.nouvelle, g.build) > 0)) { dp.nouvelle = g.build; dp.nouvelleDepuis = at; noter({ quoi: 'nouvelle', v: g.build }); break; }
      return { inchange: true };
    }
    case 'proposer-tous': {
      if (!versionOk(g.v) || !dp.nouvelle || g.v !== dp.nouvelle) return { erreur: 'version' };
      dp.tous = g.v; noter({ quoi: 'proposer-tous', v: g.v }); break;
    }
    case 'auto': {
      dp.auto = g.on === true; noter({ quoi: dp.auto ? 'auto-on' : 'auto-off' }); break;
    }
    case 'avance-auto': {   // l'Administration constate l'avancée automatique (24 h sans panne lue) : écrite au journal
      if (!versionOk(g.v) || g.v !== dp.nouvelle) return { erreur: 'version' };
      dp.tous = g.v; noter({ quoi: 'auto', v: g.v }); break;
    }
    case 'revenir': {
      if (!versionOk(g.v) || (dp.tous && cmpVersion(g.v, dp.nouvelle && cmpVersion(dp.nouvelle, dp.tous) > 0 ? dp.nouvelle : dp.tous) >= 0)) return { erreur: 'version' };
      dp.retour = g.v; dp.retourAt = at; noter({ quoi: 'revenir', v: g.v }); break;
    }
    case 'fin-retour': {
      if (!dp.retour) return { erreur: 'pas-de-retour' };
      noter({ quoi: 'fin-retour', v: dp.retour }); dp.retour = null; dp.retourAt = null; break;
    }
    default: return { erreur: 'geste' };
  }
  e.rev += 1;
  return { etat: e };
}

async function ecrireEtat({ env, fetcher, proprio, ligne, etat, revAvant, maintenant }) {
  const { url, service } = cfg(env);
  const data = { v: 1, rev: etat.rev, coupures: etat.coupures, deploiement: etat.deploiement, journal: etat.journal };
  const corps = { data, updated_at: new Date(maintenant).toISOString() };
  let r;
  try {
    r = ligne
      ? await fetcher(`${url}/rest/v1/app_data?owner=eq.${proprio}&id=eq.${ID_PILOTAGE}&data->>rev=eq.${revAvant}`, { method: 'PATCH', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify(corps) })
      : await fetcher(`${url}/rest/v1/app_data?on_conflict=owner,id`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify([{ owner: proprio, id: ID_PILOTAGE, ...corps }]) });
  } catch (_) { return null; }
  if (!r || !r.ok) return null;
  const j = await r.json().catch(() => null);
  if (!Array.isArray(j)) return null;
  return j.length === 1 ? 'ok' : 'concurrence';
}

export async function routePilotageAdmin({ utilisateur, methode = 'GET', corps = null, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const { service } = cfg(env);
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const moi = String(utilisateur && utilisateur.id || '').toLowerCase();
  if (!UUID.test(moi)) return { code: 401, corps: { ok: false, raison: 'session' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio || proprio !== moi) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
  if (methode === 'POST') {
    for (let essai = 0; essai < 3; essai++) {
      const ligne = await lireEtat({ env, fetcher, proprio });
      if (ligne === undefined) return { code: 503, corps: { ok: false, raison: 'base' } };   // lecture ratée : rien d'écrit
      const avant = normaliserEtat(ligne && ligne.data);
      const r = appliquerGeste(avant, corps, { maintenant });
      if (r.erreur) return { code: 400, corps: { ok: false, raison: r.erreur } };
      if (r.inchange) return { code: 200, corps: { ok: true, inchange: true, etat: avant } };
      const w = await ecrireEtat({ env, fetcher, proprio, ligne, etat: r.etat, revAvant: avant.rev, maintenant });
      if (w === null) return { code: 503, corps: { ok: false, raison: 'base' } };
      if (w === 'concurrence') continue;
      oublierPilotagePublic();
      return { code: 200, corps: { ok: true, etat: r.etat } };
    }
    return { code: 503, corps: { ok: false, raison: 'concurrence' } };
  }
  const ligne = await lireEtat({ env, fetcher, proprio });
  if (ligne === undefined) return { code: 503, corps: { ok: false, raison: 'base' } };
  const etat = normaliserEtat(ligne && ligne.data);
  const pannes = await lirePannes7j({ env, fetcher, maintenant });
  const dp = etat.deploiement;
  const pannesNouvelle = dp.nouvelle && dp.nouvelleDepuis ? await pannesDepuis({ env, fetcher, version: dp.nouvelle, depuis: dp.nouvelleDepuis }) : null;
  const eff = deploiementEffectif(dp, { pannesNouvelle, maintenant });
  return { code: 200, corps: { ok: true, etat, effectif: eff, pannesNouvelle, pannes, fonctions: FONCTIONS_EXT, signee: !!clePriveeConfig(env) } };
}
