// ═══════════════════════════════════════════════════════════════════════════
// LE SUPPORT, SUITE — LE SERVEUR (24 déc., propositions 55, 58 et 75 validées par Julien)
// ═══════════════════════════════════════════════════════════════════════════
// La règle : src/supportRegle.js (la MÊME que l'app). Route : api/compte.js `mode=aide` (aucune fonction ajoutée).
//
// 55 · LA RÉPONSE DANS VRM. Le PROPRIÉTAIRE répond depuis « Demandes d'aide reçues » : la réponse est rangée chez le
//      CLIENT (`aide_reponse_<AAAAMMJJHH_k>`, owner = lui, écrite avec la clé de service, SCELLÉE comme une demande —
//      une ligne posée à la main par le client n'est pas une réponse) ; la demande passe « Traitée » ; le client est
//      prévenu (notification, et e-mail si l'envoi est configuré). Le client lit ses demandes et leurs réponses
//      (`vue=miennes`) : seulement SES lignes, sceaux vérifiés.
// 75 · L'ACCÈS DU SUPPORT EN LECTURE SEULE. Le CLIENT l'ouvre (son clic, sa session) : la ligne `support_acces`, chez
//      lui, scellée par le serveur, dit début et fin (30 min au plus) ; il la ferme quand il veut (`acces-fermer`).
//      Le PROPRIÉTAIRE seul (403 sinon) lit pendant ce temps : la liste des lignes du client (scalaires seulement) et
//      une ligne entière à la fois (jamais une ligne lourde, §4.4). ⚠️ Chaque lecture est d'abord ÉCRITE dans le journal
//      du client (comparer-et-échanger, l'accès revérifié DANS l'écriture) : journal pas écrit ⇒ rien n'est lu (503).
//      ⚠️ AUCUNE écriture dans les données du client : la seule écriture de ce chemin est son journal.
// ═══════════════════════════════════════════════════════════════════════════
import crypto from 'node:crypto';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { modifierLigneCas } from './cas.js';
import { proprietaireInstallation } from './signalement.js';
import { sceauValable, lireJson, exigerProprio, adresseCompte, marquerDemandeTraitee, SELECT_LISTE } from './demande-aide.js';
import { normaliserDemandeAide, PREFIXE_AIDE, ID_AIDE, CHAMPS_AIDE } from '../../src/demandeAide.js';
import { PREFIXE_REPONSE, REPONSES_PAR_FIL, normaliserReponse, delaiReponse, ID_ACCES, DUREE_ACCES_MS, accesOuvert, journalPropre, JOURNAL_MAX, LIGNE_LOURDE, LIGNE_SECRETE, TAILLE_LIGNE_MAX } from '../../src/supportRegle.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ID_LIGNE = /^[a-z0-9_.:-]{1,120}$/i;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });
const b64url = (x) => x.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const iso = (v) => { const t = Date.parse(String(v || '')); return Number.isFinite(t) ? new Date(t).toISOString() : null; };
const ownerDe = (u) => String((u && u.id) || '').toLowerCase();
export const idReponse = (idDemande) => PREFIXE_REPONSE + String(idDemande).slice(PREFIXE_AIDE.length);

// Un sceau par usage (le libellé sépare les familles : un sceau de réponse ne vaut pas pour un accès).
export function sceauSupport(libelle, parties, service) {
  if (!service) return null;
  const cle = crypto.createHmac('sha256', String(service)).update('vrm-support-' + libelle + '-v1').digest();
  return b64url(crypto.createHmac('sha256', cle).update(parties.map((p) => String(p == null ? '' : p)).join('\u0001')).digest()).slice(0, 32);
}
const egal = (a, b) => { const x = String(a || ''), y = String(b || ''); return !!x && x.length === y.length && crypto.timingSafeEqual(Buffer.from(x), Buffer.from(y)); };
const filPropre = (fil) => (Array.isArray(fil) ? fil : []).filter((m) => m && normaliserReponse(m.texte) && iso(m.at)).map((m) => ({ texte: normaliserReponse(m.texte), at: iso(m.at) })).slice(-REPONSES_PAR_FIL);
const sceauFil = (owner, id, fil, service) => sceauSupport('reponse', [owner, id, JSON.stringify(filPropre(fil))], service);

// ── 55 · LE PROPRIÉTAIRE RÉPOND ─────────────────────────────────────────────
// POST { action:'repondre', de, id, texte } — `pousser(notif, owner)` et `mailer(m)` : fournis par la route (tentés,
// jamais une raison de dire « pas envoyé » : la réponse est rangée).
export async function repondreDemande({ utilisateur, corps, env = process.env, fetcher = fetchAvecDelai, pousser = null, mailer = null, maintenant = Date.now() }) {
  const p = await exigerProprio({ utilisateur, env, fetcher });
  if (!p.proprio) return p;
  const de = String((corps && corps.de) || '').toLowerCase(), id = String((corps && corps.id) || '');
  if (!UUID.test(de) || !ID_AIDE.test(id)) return { code: 400, corps: { ok: false, raison: 'id' } };
  const texte = normaliserReponse(corps.texte);
  if (!texte) return { code: 400, corps: { ok: false, raison: 'texte' } };
  const { url, service } = cfg(env);
  const h = sbCle(service);
  // La demande doit exister chez CE client, scellée (on ne répond pas à une ligne posée à la main).
  const rows = await lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${de}&id=eq.${id}&select=${SELECT_LISTE}&limit=1`, h);
  if (!rows) return { code: 503, corps: { ok: false, raison: 'base' } };
  const x = rows[0];
  const brut = x ? Object.fromEntries([...CHAMPS_AIDE, 'at', 'sceau'].map((c) => [c, x[c] == null ? null : x[c]])) : null;
  if (!x || !sceauValable(de, id, brut, service)) return { code: 404, corps: { ok: false, raison: 'demande' } };
  const at = new Date(maintenant).toISOString();
  const idR = idReponse(id);
  const r = await modifierLigneCas({ url, entetes: h, owner: de, id: idR, fetcher, modifier: (d) => {
    const fil = [...filPropre(d && sceauValableFil(de, idR, d, service) ? d.fil : []), { texte, at }].slice(-REPONSES_PAR_FIL);
    return { demande: id, fil, sceau: sceauFil(de, idR, fil, service) };
  } });
  if (r !== true) return { code: 503, corps: { ok: false, raison: 'base' } };
  // Répondue ⇒ traitée (tentée : la réponse est déjà rangée).
  const traitee = await marquerDemandeTraitee({ utilisateur, corps: { de, id, traitee: true }, env, fetcher, maintenant }).then((t) => t.code === 200).catch(() => false);
  let notifie = null, mail = null;
  if (pousser) {
    try { const n = await pousser({ cat: 'signalement', title: '🛟 VRM t’a répondu', body: texte.length > 90 ? texte.slice(0, 89) + '…' : texte, tag: `aide-reponse-${id.slice(-12)}`, url: '/?tab=settings&reglage=mes-demandes' }, de); notifie = !!(n && n.sent > 0); } catch (_) { notifie = false; }
  }
  if (mailer) {
    try {
      const a = await adresseCompte(de, { env, fetcher });
      mail = a ? await mailer({ a, sujet: 'VRM t’a répondu', texte: `${texte}\n\n—\nTa demande et la réponse sont aussi dans VRM : https://vrm.center/?tab=settings&reglage=mes-demandes` }) : null;
    } catch (_) { mail = false; }
  }
  return { code: 200, corps: { ok: true, de, id, at, traitee, notifie, mail } };
}
function sceauValableFil(owner, idR, d, service) { return !!d && egal(sceauFil(owner, idR, d.fil, service), d.sceau); }

// Les réponses rangées, jointes à la liste du propriétaire.
// ⚠️ (24 déc., revue sécurité) Le client peut poser des lignes `aide_reponse_*` à la main (RLS) et les gonfler : on ne balaie
// plus le préfixe. Seules les lignes de réponse des demandes LISTÉES (déjà scellées) sont lues, par paires (owner, id) exactes,
// 40 par requête ; une réponse posée à côté n'est jamais lue.
const PAIRES_PAR_LECTURE = 40;
export async function joindreReponses(demandes, { env = process.env, fetcher = fetchAvecDelai } = {}) {
  const { url, service } = cfg(env);
  const liste = Array.isArray(demandes) ? demandes : [];
  const paires = [...new Map(liste.filter((d) => d && UUID.test(String(d.de || '')) && ID_AIDE.test(String(d.id || '')))
    .map((d) => { const o = String(d.de).toLowerCase(), i = idReponse(d.id); return [`${o}:${i}`, [o, i]]; })).values()];
  const par = new Map();
  let lu = true;
  for (let k = 0; k < paires.length; k += PAIRES_PAR_LECTURE) {
    const ou = paires.slice(k, k + PAIRES_PAR_LECTURE).map(([o, i]) => `and(owner.eq.${o},id.eq.${encodeURIComponent(i)})`).join(',');
    const rows = await lireJson(fetcher, `${url}/rest/v1/app_data?or=(${ou})&select=owner,id,fil:data->fil,sceau:data->>sceau&limit=${PAIRES_PAR_LECTURE}`, sbCle(service));
    if (!rows) { lu = false; break; }
    for (const x of rows) {
      const o = String(x.owner || '').toLowerCase();
      if (UUID.test(o) && sceauValableFil(o, x.id, x, service)) par.set(`${o}:${x.id}`, filPropre(x.fil));
    }
  }
  return liste.map((d) => ({ ...d, reponses: lu ? (par.get(`${String(d.de || '').toLowerCase()}:${idReponse(d.id)}`) || []) : null }));
}

// ── 55 + 56 · LE CLIENT LIT SES DEMANDES ET LEURS RÉPONSES ─────────────────────
export async function mesDemandes({ utilisateur, env = process.env, fetcher = fetchAvecDelai }) {
  const { url, service } = cfg(env);
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const owner = ownerDe(utilisateur);
  if (!UUID.test(owner)) return { code: 401, corps: { ok: false, raison: 'session' } };
  const h = sbCle(service);
  const [dem, rep] = await Promise.all([
    lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${owner}&id=like.${PREFIXE_AIDE}*&select=${SELECT_LISTE}&order=data->>at.desc&limit=50`, h),
    lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${owner}&id=like.${PREFIXE_REPONSE}*&select=owner,id,fil:data->fil,sceau:data->>sceau&limit=100`, h),
  ]);
  if (!dem || !rep) return { code: 503, corps: { ok: false, raison: 'base' } };
  const fils = new Map(rep.filter((x) => sceauValableFil(owner, x.id, x, service)).map((x) => [x.id, filPropre(x.fil)]));
  const demandes = [];
  for (const x of dem) {
    if (!ID_AIDE.test(String(x.id || ''))) continue;
    const brut = Object.fromEntries([...CHAMPS_AIDE, 'at', 'sceau'].map((c) => [c, x[c] == null ? null : x[c]]));
    if (!sceauValable(owner, x.id, brut, service)) continue;
    const d = normaliserDemandeAide(brut);
    if (!d) continue;
    const at = iso(x.at);
    demandes.push({ id: x.id, texte: d.texte, ecran: d.ecran, at, delai: delaiReponse(at), reponses: fils.get(idReponse(x.id)) || [] });
  }
  return { code: 200, corps: { ok: true, demandes } };
}

// ── 75 · L'ACCÈS DU SUPPORT ─────────────────────────────────────────────────
const sceauAcces = (owner, d, service) => sceauSupport('acces', [owner, iso(d.ouvertLe), iso(d.finLe)], service);
export function accesValable(owner, d, service, maintenant = Date.now()) {
  return !!d && egal(sceauAcces(owner, d, service), d.sceau) && accesOuvert(d, maintenant);
}
const vueAcces = (owner, d, service, maintenant) => ({
  ouvert: accesValable(owner, d, service, maintenant),
  ouvertLe: d ? iso(d.ouvertLe) : null, finLe: d ? iso(d.finLe) : null, fermeLe: d ? iso(d.fermeLe) : null,
  journal: d ? journalPropre(d.journal).reverse() : [],
});

// Le CLIENT ouvre (ou rouvre : 30 min de plus à partir de maintenant).
export async function ouvrirAcces({ utilisateur, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const { url, service } = cfg(env);
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const owner = ownerDe(utilisateur);
  if (!UUID.test(owner)) return { code: 401, corps: { ok: false, raison: 'session' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (proprio && proprio === owner) return { code: 400, corps: { ok: false, raison: 'proprietaire' } };
  const at = new Date(maintenant).toISOString();
  let vu = null;
  const r = await modifierLigneCas({ url, entetes: sbCle(service), owner, id: ID_ACCES, fetcher, modifier: (d) => {
    const n = { ouvertLe: at, finLe: new Date(maintenant + DUREE_ACCES_MS).toISOString(), fermeLe: null, journal: [...journalPropre(d && d.journal), { at, quoi: 'ouvert' }].slice(-JOURNAL_MAX) };
    n.sceau = sceauAcces(owner, n, service);
    vu = n;
    return n;
  } });
  if (r !== true) return { code: 503, corps: { ok: false, raison: 'base' } };
  return { code: 200, corps: { ok: true, ...vueAcces(owner, vu, service, maintenant) } };
}

// Le CLIENT ferme (révoque) : l'accès s'arrête à l'instant.
export async function fermerAcces({ utilisateur, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const { url, service } = cfg(env);
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const owner = ownerDe(utilisateur);
  if (!UUID.test(owner)) return { code: 401, corps: { ok: false, raison: 'session' } };
  const at = new Date(maintenant).toISOString();
  let vu = null;
  const r = await modifierLigneCas({ url, entetes: sbCle(service), owner, id: ID_ACCES, fetcher, modifier: (d) => {
    if (!d) return undefined;
    vu = { ...d, fermeLe: at, journal: [...journalPropre(d.journal), { at, quoi: 'ferme' }].slice(-JOURNAL_MAX) };
    return vu;
  } });
  if (r === false) return { code: 200, corps: { ok: true, ouvert: false, journal: [] } };
  if (r !== true) return { code: 503, corps: { ok: false, raison: 'base' } };
  return { code: 200, corps: { ok: true, ...vueAcces(owner, vu, service, maintenant) } };
}

// Le CLIENT lit l'état de SON accès et SON journal.
export async function monAcces({ utilisateur, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const { url, service } = cfg(env);
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const owner = ownerDe(utilisateur);
  if (!UUID.test(owner)) return { code: 401, corps: { ok: false, raison: 'session' } };
  const rows = await lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${owner}&id=eq.${ID_ACCES}&select=data&limit=1`, sbCle(service));
  if (!rows) return { code: 503, corps: { ok: false, raison: 'base' } };
  return { code: 200, corps: { ok: true, ...vueAcces(owner, rows[0] && rows[0].data, service, maintenant) } };
}

// Le PROPRIÉTAIRE : les accès ouverts en ce moment (scalaires seulement).
export async function accesOuverts({ utilisateur, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now(), adresseDe = null }) {
  const p = await exigerProprio({ utilisateur, env, fetcher });
  if (!p.proprio) return p;
  const { url, service } = cfg(env);
  const rows = await lireJson(fetcher, `${url}/rest/v1/app_data?id=eq.${ID_ACCES}&select=owner,ouvertLe:data->>ouvertLe,finLe:data->>finLe,fermeLe:data->>fermeLe,sceau:data->>sceau&limit=200`, sbCle(service));
  if (!rows) return { code: 503, corps: { ok: false, raison: 'base' } };
  const ouverts = rows.filter((x) => UUID.test(String(x.owner || '')) && accesValable(String(x.owner).toLowerCase(), x, service, maintenant))
    .map((x) => ({ de: String(x.owner).toLowerCase(), ouvertLe: iso(x.ouvertLe), finLe: iso(x.finLe) }));
  const lecteur = adresseDe || ((o) => adresseCompte(o, { env, fetcher }));
  for (const a of ouverts.slice(0, 50)) a.adresse = await lecteur(a.de).catch(() => null);
  return { code: 200, corps: { ok: true, acces: ouverts } };
}

// Le PROPRIÉTAIRE lit, pendant l'accès : `ligne` absente ⇒ la liste des lignes ; sinon CETTE ligne.
// D'ABORD le journal (accès revérifié dans l'écriture), ENSUITE la lecture. Rien d'autre n'est écrit.
export async function lireCommeSupport({ utilisateur, de, ligne = null, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const p = await exigerProprio({ utilisateur, env, fetcher });
  if (!p.proprio) return p;
  const owner = String(de || '').toLowerCase();
  if (!UUID.test(owner) || owner === p.proprio) return { code: 400, corps: { ok: false, raison: 'id' } };
  const id = ligne == null || ligne === '' ? null : String(ligne);
  if (id !== null && (!ID_LIGNE.test(id) || LIGNE_LOURDE.test(id))) return { code: 400, corps: { ok: false, raison: id && ID_LIGNE.test(id) ? 'lourde' : 'id' } };
  // (24 déc., revue sécurité) Les jetons eBay du client (058 les cache à SA propre session) : jamais lus, refusés AVANT le journal.
  if (id !== null && LIGNE_SECRETE.test(id)) return { code: 403, corps: { ok: false, raison: 'secrete' } };
  const { url, service } = cfg(env);
  const h = sbCle(service);
  const at = new Date(maintenant).toISOString();
  let ferme = false;
  const j = await modifierLigneCas({ url, entetes: h, owner, id: ID_ACCES, fetcher, modifier: (d) => {
    if (!accesValable(owner, d, service, maintenant)) { ferme = true; return undefined; }
    return { ...d, journal: [...journalPropre(d.journal), { at, quoi: id ? 'ligne' : 'liste', ...(id ? { id } : {}) }].slice(-JOURNAL_MAX) };
  } });
  if (ferme || j === false) return { code: 403, corps: { ok: false, raison: 'acces-ferme' } };
  if (j !== true) return { code: 503, corps: { ok: false, raison: 'journal' } };
  if (id === null) {
    const rows = await lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${owner}&select=id,updated_at,capturedAt:data->>capturedAt,n:data->>nItems&order=id.asc&limit=1000`, h);
    if (!rows) return { code: 503, corps: { ok: false, raison: 'base' } };
    return { code: 200, corps: { ok: true, lignes: rows.filter((x) => x.id !== ID_ACCES && !LIGNE_SECRETE.test(String(x.id || ''))).map((x) => ({ id: String(x.id), lourde: LIGNE_LOURDE.test(String(x.id)), capturedAt: iso(x.capturedAt) || null, n: x.n == null ? null : Number(x.n), creeeLe: iso(x.updated_at) })) } };
  }
  const rows = await lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${owner}&id=eq.${encodeURIComponent(id)}&select=data&limit=1`, h);
  if (!rows) return { code: 503, corps: { ok: false, raison: 'base' } };
  if (!rows[0]) return { code: 404, corps: { ok: false, raison: 'absente' } };
  const texte = JSON.stringify(rows[0].data);
  if (texte.length > TAILLE_LIGNE_MAX) return { code: 200, corps: { ok: true, id, trop: true, taille: texte.length } };
  return { code: 200, corps: { ok: true, id, data: rows[0].data } };
}
