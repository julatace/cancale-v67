// ═══════════════════════════════════════════════════════════════════════════
// « ÉCRIRE AU SUPPORT » — LE SERVEUR (13 nov., lot 55)
// ═══════════════════════════════════════════════════════════════════════════
// La règle (les champs, le masquage, l'aperçu) : src/demandeAide.js, la MÊME
// que l'app. Ici : où c'est rangé, l'anti-abus, la notification, la liste du
// propriétaire, « Traitée ».
//
// OÙ ÇA VIT : une ligne PAR DEMANDE dans `app_data` DU VENDEUR (owner = lui,
// écrite par le serveur avec la clé de service) — `demande_aide_<AAAAMMJJHH>_<k>`.
// Ses demandes sont donc à lui : « Supprimer mon compte » les efface, l'export
// RGPD les rend. Le PROPRIÉTAIRE de l'installation les lit (clé de service,
// PROJETÉES champ par champ, §4.4) dans Réglages → Aide → « Demandes d'aide » ;
// tout autre compte : 403. (Le même chemin que les rapports de l'extension,
// api/_lib/rapport-extension.js.)
// ⚠️ LE SCEAU : le vendeur peut écrire ses propres lignes `app_data` (RLS). Pour
//    qu'une ligne posée à la main ne passe pas pour une demande (ni ne contourne
//    les 5 par heure), chaque demande porte un `sceau` (HMAC dérivé de la clé de
//    service, sur owner · id · heure · champs). Sans sceau valable, la ligne
//    n'est pas montrée au propriétaire (et le nombre écarté est dit).
// ⚠️ « TRAITÉE » s'écrit chez le PROPRIÉTAIRE (`demandes_aide_suivi`, comparer-
//    et-échanger sur `rev`) — jamais dans la ligne du vendeur.
// ⚠️ L'ADRESSE OÙ RÉPONDRE n'est jamais rangée : elle est lue chez Supabase
//    Auth (le compte du vendeur) au moment où le propriétaire ouvre la liste.
// ANTI-ABUS : 5 demandes par heure et par compte, tenues PAR LA BASE (cinq
// identifiants possibles par heure, chacun réservé « si absent »).
// ═══════════════════════════════════════════════════════════════════════════
import crypto from 'node:crypto';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { proprietaireInstallation } from './signalement.js';
import { modifierLigneCas } from './cas.js';
import { normaliserDemandeAide, PREFIXE_AIDE, DEMANDES_PAR_HEURE, DEMANDES_PAR_JOUR, ID_AIDE, CHAMPS_AIDE, CHAMPS_AIDE_V1, CHAMPS_DIAG, PREFIXE_CAPTURE, estCaptureValable } from '../../src/demandeAide.js';
import { envoyerSmtp } from './smtp.js';
import { gabaritMail, SITE } from './mail-gabarit.js';   // (23 déc.) LE gabarit des e-mails (audit-gabarit-email G1)
import { configurationRelances } from './relances-essai.js';

export const ID_SUIVI = 'demandes_aide_suivi';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FORME_EMAIL = /^[^@\s<>"']+@[^@\s<>"']+\.[^@\s<>"']+$/;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });
const heureDe = (t) => new Date(t).toISOString().slice(0, 13).replace(/\D/g, '');   // AAAAMMJJHH (UTC)
export const idDemande = (t, k) => `${PREFIXE_AIDE}${heureDe(t)}_${k}`;
const dateIso = (v) => { const t = Date.parse(String(v || '')); return Number.isFinite(t) ? new Date(t).toISOString() : null; };

// ── LE SCEAU ─────────────────────────────────────────────────────────────────
const b64url = (x) => x.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function sceauDemande(owner, id, d, service) {
  if (!service || !d) return null;
  const cle = crypto.createHmac('sha256', String(service)).update('vrm-demande-aide-v1').digest();
  // (23 déc., lancement) Les champs de diagnostic n'entrent dans le sceau que s'ils sont remplis : une demande d'avant
  // (sans eux) garde son sceau valable.
  const diag = CHAMPS_DIAG.filter((c) => d[c] != null && d[c] !== '').map((c) => `${c}=${d[c]}`);
  const corps = [String(owner).toLowerCase(), id, d.at || '', ...CHAMPS_AIDE_V1.map((c) => (d[c] == null ? '' : String(d[c]))), ...diag].join('\u0001');
  return b64url(crypto.createHmac('sha256', cle).update(corps).digest()).slice(0, 32);
}
export function sceauValable(owner, id, d, service) {
  const attendu = sceauDemande(owner, id, d, service);
  const lu = String((d && d.sceau) || '');
  if (!attendu || lu.length !== attendu.length) return false;
  return crypto.timingSafeEqual(Buffer.from(attendu), Buffer.from(lu));
}

// ── (1er déc., lot aide-question) DISCORD : la communauté et le salon du propriétaire ─────────────────────────────
// · `VRM_DISCORD_AIDE` (Vercel, PUBLIC : un lien d'invitation discord.gg/… ou un salon discord.com/channels/…) : le bouton
//   « Demander à la communauté » l'ouvre. Absent ou mal formé ⇒ le bouton n'existe pas.
// · `DISCORD_WEBHOOK_AIDE` (Vercel, SECRET : l'adresse d'un webhook d'un salon PRIVÉ du propriétaire) : une demande dont le
//   vendeur a coché « Aussi sur le salon Discord de VRM » y est relayée — le texte DÉJÀ masqué, l'écran, la version de l'app,
//   les 4 derniers caractères de son identifiant de demande. Jamais l'e-mail, l'identifiant du compte, le navigateur.
//   Absent ⇒ rien n'est relayé, la case n'est pas proposée. L'adresse du webhook n'est JAMAIS rendue au navigateur.
export const DISCORD_INVITE_RE = /^https:\/\/(discord\.gg\/[A-Za-z0-9-]{2,32}|(www\.)?discord\.com\/(invite\/[A-Za-z0-9-]{2,32}|channels\/[0-9]{15,25}(\/[0-9]{15,25})?))\/?$/;
export const DISCORD_WEBHOOK_RE = /^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\/[0-9]{15,25}\/[A-Za-z0-9_-]{30,100}$/;
export const inviteAide = (env = process.env) => { const v = String(env.VRM_DISCORD_AIDE || '').trim(); return DISCORD_INVITE_RE.test(v) ? v : null; };
const webhookAide = (env = process.env) => { const v = String(env.DISCORD_WEBHOOK_AIDE || '').trim(); return DISCORD_WEBHOOK_RE.test(v) ? v : null; };
// Ce que l'app peut savoir : le lien public, et un oui/non pour le relais (jamais l'adresse du webhook).
export const configAide = (env = process.env) => ({ ok: true, communaute: inviteAide(env), relais: !!webhookAide(env) });
// Le message relayé : des faits bornés, le texte déjà masqué (normaliserDemandeAide), aucune mention (@everyone neutralisé).
export function messageDiscordAide(d, id) {
  const tete = `Demande d’aide · ${d.ecran || 'écran inconnu'} · VRM ${d.version || '?'}${d.extension ? ` · ext. ${d.extension}` : ''} · n° …${String(id || '').slice(-4)}`;
  const corps = String(d.texte || '').replace(/@/g, '@\u200b').slice(0, 1700);
  return { content: `${tete}\n> ${corps.replace(/\n/g, '\n> ')}`, allowed_mentions: { parse: [] } };
}
async function relayerDiscord(d, id, { env, fetcher }) {
  const url = webhookAide(env);
  if (!url) return null;
  try { const r = await fetcher(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(messageDiscordAide(d, id)) }); return !!r.ok; }
  catch (_) { return false; }
}

// ── POST (session) : envoyer ────────────────────────────────────────────────
// `utilisateur` = SA session (api/_lib/session.js) ; `pousser(notif, proprio)`
// ouvre le contexte du propriétaire (la route le fournit).
export async function envoyerDemandeAide({ utilisateur, corps, env = process.env, fetcher = fetchAvecDelai, pousser = null, mailer = null, maintenant = Date.now() }) {
  const { url, service } = cfg(env);
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const owner = String((utilisateur && utilisateur.id) || '').toLowerCase();
  if (!UUID.test(owner)) return { code: 401, corps: { ok: false, raison: 'session' } };
  const d = normaliserDemandeAide(corps);
  if (!d) return { code: 400, corps: { ok: false, raison: 'texte' } };
  // (23 déc.) « jointe » seulement si l'image est là et valable (jamais sur le seul mot du corps).
  const image = estCaptureValable(corps.capture) ? corps.capture : null;
  d.capture = image ? 'oui' : '';
  const at = new Date(maintenant).toISOString();
  // (23 déc., lancement) 10 par jour et par compte, comme « Signaler » : compté sur SES lignes du jour (UTC).
  const jour = heureDe(maintenant).slice(0, 8);
  let duJour;
  try {
    const rj = await fetcher(`${url}/rest/v1/app_data?owner=eq.${owner}&id=like.${PREFIXE_AIDE}${jour}*&select=id&limit=${DEMANDES_PAR_JOUR + 1}`, { headers: sbCle(service) });
    duJour = rj.ok ? await rj.json().catch(() => null) : null;
  } catch (_) { duJour = null; }
  if (!Array.isArray(duJour)) return { code: 503, corps: { ok: false, raison: 'base' } };
  if (duJour.length >= DEMANDES_PAR_JOUR) return { code: 429, corps: { ok: false, raison: 'jour', max: DEMANDES_PAR_JOUR } };
  let id = null;
  for (let k = 1; k <= DEMANDES_PAR_HEURE && !id; k++) {
    const essai = idDemande(maintenant, k);
    const data = { ...d, at };
    data.sceau = sceauDemande(owner, essai, data, service);
    let r;
    try {
      r = await fetcher(`${url}/rest/v1/app_data?on_conflict=owner,id`, {
        method: 'POST',
        headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' },
        body: JSON.stringify([{ owner, id: essai, data, updated_at: at }]),
      });
    } catch (_) { return { code: 503, corps: { ok: false, raison: 'base' } }; }
    if (!r.ok) return { code: 503, corps: { ok: false, raison: 'base' } };
    const j = await r.json().catch(() => null);
    if (!Array.isArray(j)) return { code: 503, corps: { ok: false, raison: 'base' } };
    if (j.length === 1) id = essai;            // la place était libre : écrite (sinon : prise, la suivante)
  }
  if (!id) return { code: 429, corps: { ok: false, raison: 'trop', max: DEMANDES_PAR_HEURE, reessayerDans: 60 - new Date(maintenant).getUTCMinutes() } };
  // (23 déc.) La capture, rangée À PART chez lui (même suffixe que la demande) : tentée ; un échec ne retire pas la demande.
  let captureRangee = null;
  if (image) {
    try {
      const rc = await fetcher(`${url}/rest/v1/app_data?on_conflict=owner,id`, {
        method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify([{ owner, id: idCapture(id), data: { image, at, demande: id }, updated_at: at }]),
      });
      captureRangee = !!rc.ok;
    } catch (_) { captureRangee = false; }
  }
  // (23 déc.) L'e-mail au propriétaire, si l'envoi est configuré : tenté, jamais une raison de dire « pas envoyé ».
  let mail = null;
  if (mailer) {
    try {
      const proprio = await proprietaireInstallation({ env, fetcher });
      const a = proprio ? await adresseCompte(proprio, { env, fetcher }) : null;
      mail = a ? await mailer(mailDemandeAide(d, id, a)) : null;
    } catch (_) { mail = false; }
  }
  // La notification au propriétaire : tentée, jamais une raison de dire « pas envoyé ».
  let notifie = null;
  if (pousser) {
    try {
      const proprio = await proprietaireInstallation({ env, fetcher });
      if (proprio) {
        const extrait = d.texte.length > 90 ? d.texte.slice(0, 89) + '…' : d.texte;
        const r = await pousser({ cat: 'signalement', title: '🛟 Demande d’aide', body: `${d.ecran ? d.ecran + ' · ' : ''}« ${extrait} »`, tag: `aide-${owner.slice(0, 8)}-${id.slice(-12)}`, url: '/?tab=settings&section=demandesaide' }, proprio);
        notifie = !!(r && r.sent > 0);
      }
    } catch (_) { notifie = false; }
  }
  // (1er déc.) Le salon Discord du propriétaire : SEULEMENT sur SA case cochée (`corps.discord === true`) ; une panne de
  // Discord ne fait jamais dire « pas envoyé » (la demande est rangée).
  const discord = corps && corps.discord === true ? await relayerDiscord(d, id, { env, fetcher }) : null;
  return { code: 200, corps: { ok: true, id, at, notifie, discord, capture: captureRangee, mail } };
}

export const idCapture = (id) => PREFIXE_CAPTURE + String(id).slice(PREFIXE_AIDE.length);
// L'e-mail au propriétaire : le texte DÉJÀ masqué et les faits de diagnostic ; jamais la capture (elle reste dans VRM).
export function mailDemandeAide(d, id, a) {
  const lignes = [
    `Une demande d’aide est arrivée dans VRM (n° …${String(id).slice(-4)}).`, '',
    d.texte, '',
    `Écran : ${d.ecran || '—'} · app ${d.version || '—'} · extension ${d.extension || '—'}${d.extEtat ? ` (${d.extEtat})` : ''}`,
    `Navigateur : ${d.navigateur} · langue : ${d.langue || '—'} · offre : ${d.plan || '—'}${d.capture === 'oui' ? ' · capture jointe dans VRM' : ''}`, '',
    'Lire et répondre : https://vrm.center/?tab=administration&onglet=demandes',
  ];
  // (23 déc.) Au propriétaire, par LE gabarit (HTML échappé par lui) ; le texte brut reste celui d'avant, mot pour mot.
  const { html } = gabaritMail({
    titre: 'Une demande d’aide est arrivée', surtitre: 'Demande', langue: 'fr',
    paras: [lignes[0], d.texte], suite: [lignes[4], lignes[5]],
    bouton: { mot: 'Lire et répondre', url: `${SITE}/?tab=administration&onglet=demandes` },
  });
  return { a, sujet: `Demande d’aide VRM · ${d.ecran || 'écran inconnu'}`, texte: lignes.join('\n'), html };
}
// Le vrai envoi (la route le passe) : l'adresse d'envoi des relances, sinon rien (null : pas configuré).
export function mailerSmtp(env = process.env, envoyer = envoyerSmtp) {
  const cfgM = configurationRelances(env);
  if (!cfgM.pret) return null;
  return async (m) => {
    const v = await envoyer({ hote: env.RELANCES_SMTP_HOTE, port: cfgM.port, utilisateur: env.RELANCES_SMTP_UTILISATEUR, motDePasse: env.RELANCES_SMTP_MOT_DE_PASSE,
      de: env.RELANCES_EXPEDITEUR, nomDe: 'VRM', a: m.a, sujet: m.sujet, texte: m.texte, html: m.html, entetes: { 'Auto-Submitted': 'auto-generated' } });
    return !!(v && v.issue === 'envoye');
  };
}

// ── GET capture=<de>:<id> (PROPRIÉTAIRE seulement) : l'image d'une demande ────
export async function lireCaptureAide({ utilisateur, cle, env = process.env, fetcher = fetchAvecDelai }) {
  const p = await exigerProprio({ utilisateur, env, fetcher });
  if (!p.proprio) return p;
  const [de, id] = String(cle || '').split(':');
  if (!UUID.test(String(de || '')) || !ID_AIDE.test(String(id || ''))) return { code: 400, corps: { ok: false, raison: 'id' } };
  const { url, service } = cfg(env);
  const rows = await lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${de.toLowerCase()}&id=eq.${idCapture(id)}&select=image:data->>image&limit=1`, sbCle(service));
  if (!rows) return { code: 503, corps: { ok: false, raison: 'base' } };
  const image = rows[0] && rows[0].image;
  if (!estCaptureValable(image)) return { code: 404, corps: { ok: false, raison: 'absente' } };
  return { code: 200, corps: { ok: true, image } };
}

// L'adresse du compte d'un vendeur (Supabase Auth admin), pour « Répondre ».
// `null` = pas su ou pas d'adresse : le propriétaire le voit écrit.
export async function adresseCompte(owner, { env = process.env, fetcher = fetchAvecDelai } = {}) {
  const { url, service } = cfg(env);
  if (!service || !UUID.test(String(owner))) return null;
  try {
    const r = await fetcher(`${url}/auth/v1/admin/users/${encodeURIComponent(owner)}`, { headers: sbCle(service) });
    if (!r.ok) return null;
    const u = await r.json().catch(() => null);
    const e = String((u && u.email) || '').trim().toLowerCase();
    return FORME_EMAIL.test(e) ? e : null;
  } catch (_) { return null; }
}

export async function lireJson(fetcher, adresse, entetes) {
  try { const r = await fetcher(adresse, { headers: entetes }); if (!r.ok) return null; const j = await r.json().catch(() => null); return Array.isArray(j) ? j : null; }
  catch (_) { return null; }
}
export async function exigerProprio({ utilisateur, env, fetcher }) {
  if (!cfg(env).service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return { code: 503, corps: { ok: false, raison: 'destinataire-inconnu' } };
  if (String((utilisateur && utilisateur.id) || '').toLowerCase() !== proprio) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
  return { proprio };
}

// ── GET (session, PROPRIÉTAIRE seulement) : la liste ─────────────────────────
export const SELECT_LISTE = ['owner', 'id', ...CHAMPS_AIDE.map((c) => `${c}:data->>${c}`), 'at:data->>at', 'sceau:data->>sceau'].join(',');
export async function listerDemandesAide({ utilisateur, env = process.env, fetcher = fetchAvecDelai, adresseDe = null }) {
  const p = await exigerProprio({ utilisateur, env, fetcher });
  if (!p.proprio) return p;
  const { url, service } = cfg(env);
  const h = sbCle(service);
  const [rows, suivi] = await Promise.all([
    lireJson(fetcher, `${url}/rest/v1/app_data?id=like.${PREFIXE_AIDE}*&select=${SELECT_LISTE}&order=data->>at.desc&limit=200`, h),
    lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${p.proprio}&id=eq.${ID_SUIVI}&select=data&limit=1`, h),
  ]);
  if (!rows || !suivi) return { code: 503, corps: { ok: false, raison: 'base' } };
  const traitees = (suivi[0] && suivi[0].data && suivi[0].data.traitees && typeof suivi[0].data.traitees === 'object') ? suivi[0].data.traitees : {};
  let ecartees = 0;
  const demandes = [];
  for (const x of rows) {
    const owner = String((x && x.owner) || '').toLowerCase();
    if (!UUID.test(owner) || !ID_AIDE.test(String(x.id || ''))) { ecartees++; continue; }
    const brut = Object.fromEntries([...CHAMPS_AIDE, 'at', 'sceau'].map((c) => [c, x[c] == null ? null : x[c]]));
    if (!sceauValable(owner, x.id, brut, service)) { ecartees++; continue; }
    const d = normaliserDemandeAide(brut);
    if (!d) { ecartees++; continue; }
    const cle = `${owner}:${x.id}`;
    demandes.push({ de: owner, id: x.id, ...d, at: dateIso(x.at), traitee: !!traitees[cle], traiteeLe: dateIso(traitees[cle]) });
  }
  // L'adresse où répondre : une lecture par compte (au plus 50 comptes par liste).
  const lecteur = adresseDe || ((o) => adresseCompte(o, { env, fetcher }));
  const comptes = [...new Set(demandes.map((x) => x.de))].slice(0, 50);
  const adresses = new Map(await Promise.all(comptes.map(async (o) => [o, await lecteur(o).catch(() => null)])));
  for (const x of demandes) x.repondre = adresses.get(x.de) || null;
  return { code: 200, corps: { ok: true, demandes, nonTraitees: demandes.filter((x) => !x.traitee).length, ecartees } };
}

// ── POST {action:'traitee', de, id, traitee} (PROPRIÉTAIRE seulement) ────────
export async function marquerDemandeTraitee({ utilisateur, corps, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const p = await exigerProprio({ utilisateur, env, fetcher });
  if (!p.proprio) return p;
  const de = String((corps && corps.de) || '').toLowerCase(), id = String((corps && corps.id) || '');
  if (!UUID.test(de) || !ID_AIDE.test(id)) return { code: 400, corps: { ok: false, raison: 'id' } };
  const traitee = corps.traitee !== false;
  const { url, service } = cfg(env);
  const r = await modifierLigneCas({ url, entetes: sbCle(service), owner: p.proprio, id: ID_SUIVI, fetcher, modifier: (d) => {
    const t = { ...((d && d.traitees && typeof d.traitees === 'object') ? d.traitees : {}) };
    if (traitee) t[`${de}:${id}`] = new Date(maintenant).toISOString(); else delete t[`${de}:${id}`];
    return { traitees: t };
  } });
  if (r !== true) return { code: 503, corps: { ok: false, raison: 'base' } };
  return { code: 200, corps: { ok: true, de, id, traitee } };
}
