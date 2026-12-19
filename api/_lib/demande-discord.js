// ── « VEUX-TU M'AJOUTER SUR DISCORD ? » — LA ROUTE (18 déc., brouillon 066) ──
// Julien (18 déc.) : « les gens pouvaient se parler. Évite de faire ça. Mets
// simplement des messages genre "veux-tu m'ajouter sur Discord ?". Et après la
// personne dit oui ou non. Et après ça propose de s'ajouter sur Discord. »
//
// Actions de api/compte.js?mode=communaute (la SESSION de l'appelant, jamais la
// clé de service pour décider) :
//   POST { action: 'dd-lire' }                      → reçues, envoyées, contacts, bloqués
//   POST { action: 'dd-demander', pid }             → la phrase, aucun texte
//   POST { action: 'dd-repondre', id, oui }         → Oui / Non, une fois
//   POST { action: 'dd-bloquer', pid, oui }         → bloquer / débloquer
//   POST { action: 'dd-signaler', pid, raison }     → insulte | spam | arnaque | autre
// La BASE tient toutes les règles (une demande par paire, 10 par 24 h, seul celui
// qui reçoit répond, le Discord de l'autre SEULEMENT après le Oui). La route y
// ajoute le profil Discord VÉRIFIÉ (« Se connecter avec Discord ») d'un contact
// accepté, pour le bouton « Ouvrir dans Discord » — lu à la clé de service par
// une fonction qui ne rend QUE les contacts acceptés de l'appelant.
// Un signalement est aussi relayé, sans texte libre, dans le salon de modération
// de Julien si `DISCORD_WEBHOOK_MODERATION` est posé sur Vercel (sinon : rangé en
// base seulement, et dit). L'adresse du webhook n'est jamais rendue au navigateur.
import { rpcEquipe } from './equipe.js';
import { profilsDesAuteurs } from './coucou.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { DISCORD_WEBHOOK_RE } from './demande-aide.js';
import { sonnerDemandeDiscord } from './demande-discord-sonner.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
export const DEMANDE_DISCORD_NON_INSTALLE = 'Les demandes Discord ne sont pas encore activées sur ta base.';
const PAS_SU = "Je n'ai pas pu joindre la base — rien n'a changé. Réessaie dans un instant.";
export const MOTIFS_SIGNALEMENT = ['insulte', 'spam', 'arnaque', 'autre'];
export const RAISONS_DEMANDE = {
  session: 'Connecte-toi à VRM pour faire ça.',
  abonnement: "Ton abonnement n'est pas actif : la communauté est fermée pour l'instant.",
  invisible: 'Mets-toi d’abord sur la carte : on demande à quelqu’un qui peut te voir.',
  introuvable: "Cette personne n'est plus disponible.",
  soi: "C'est toi !",
  deja: 'Tu lui as déjà demandé.',
  'il-a-demande': 'Cette personne t’a déjà demandé : réponds-lui.',
  plafond: '10 demandes par jour au plus. Réessaie demain.',
  demande: 'Cette demande n’attend plus de réponse.',
  reponse: 'Réponds Oui ou Non.',
  motif: 'Choisis une raison dans la liste.',
};

const webhookModeration = (env = process.env) => { const v = String(env.DISCORD_WEBHOOK_MODERATION || '').trim(); return DISCORD_WEBHOOK_RE.test(v) ? v : null; };
// Le message relayé : le pseudo public de la carte et la raison choisie. Aucune mention
// (allowed_mentions vide), aucun texte tapé par quelqu'un, aucun compte, aucune adresse.
export function messageModeration(pseudo, motif) {
  const p = String(pseudo || '').replace(/[`*_~|>@<#\\]/g, '').slice(0, 30) || '?';
  const m = MOTIFS_SIGNALEMENT.includes(motif) ? motif : 'autre';
  return { content: `🚩 Signalement dans la Communauté VRM · « ${p} » · raison : ${m}`, allowed_mentions: { parse: [] } };
}
async function relayer(pseudo, motif, { env = process.env, fetcher = fetchAvecDelai } = {}) {
  const url = webhookModeration(env);
  if (!url) return null;
  try { const r = await fetcher(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(messageModeration(pseudo, motif)) }); return !!(r && r.ok); }
  catch (_) { return false; }
}

// La forme lue de la base, nettoyée : rien de plus que ce que la base a rendu.
export function demandesLues(d, ouverts = {}) {
  if (!objet(d) || !Array.isArray(d.recues) || !Array.isArray(d.contacts)) return null;
  const s = (x, n = 40) => String(x == null ? '' : x).slice(0, n);
  const id = (x) => UUID_RE.test(String(x || ''));
  return {
    plafond: Number(d.plafond) || 10, envoyees24h: Math.max(0, Number(d.envoyees24h) || 0),
    recues: d.recues.filter((r) => r && id(r.id) && id(r.pid)).map((r) => ({ id: r.id, pid: r.pid, pseudo: s(r.pseudo, 30), ville: s(r.ville, 80), le: r.le || null })),
    envoyees: (Array.isArray(d.envoyees) ? d.envoyees : []).filter((r) => r && id(r.id) && id(r.pid)).map((r) => ({ id: r.id, pid: r.pid, pseudo: s(r.pseudo, 30), etat: r.etat === 'non' ? 'non' : 'attente', le: r.le || null })),
    contacts: d.contacts.filter((r) => r && id(r.id) && id(r.pid)).map((r) => ({ id: r.id, pid: r.pid, pseudo: s(r.pseudo, 30), ville: s(r.ville, 80), discord: typeof r.discord === 'string' && r.discord ? s(r.discord, 32) : null, profil: ouverts[r.id] || null, le: r.le || null })),
    bloques: (Array.isArray(d.bloques) ? d.bloques : []).filter((r) => r && id(r.pid)).map((r) => ({ pid: r.pid, pseudo: s(r.pseudo, 30) })),
    deja: (Array.isArray(d.deja) ? d.deja : []).filter(id),
  };
}

export async function routeDemandeDiscord(req, res, { corps, qui, action, utilisateur = null, env = process.env, fetcher = fetchAvecDelai, sonner = sonnerDemandeDiscord }) {
  const dire = (code, c) => res.status(code).json(c);
  const nonInstalle = () => dire(503, { ok: false, erreur: 'non-installe', message: DEMANDE_DISCORD_NON_INSTALLE });
  const pasSu = () => dire(503, { ok: false, erreur: 'pas-su', message: PAS_SU });
  const refus = (raison, code = 400) => dire(raison === 'session' ? 401 : raison === 'abonnement' ? 403 : code,
    { ok: false, erreur: raison, message: RAISONS_DEMANDE[raison] || `La base a refusé (${raison}).` });
  const c = corps || {};
  const moi = utilisateur && UUID_RE.test(String(utilisateur.id || '')) ? utilisateur.id : '';
  if (action === 'dd-lire') {
    const r = await rpcEquipe('vrm_communaute_discord_demandes', {}, qui);
    if (r.etat === 'absent') return nonInstalle();
    if (r.etat !== 'ok') return pasSu();
    const d = objet(r.data);
    if (!d) return refus('session');
    if (d.acces === false) return refus('abonnement');
    const brut = demandesLues(d);
    if (!brut) return pasSu();
    // Le profil Discord vérifié des contacts ACCEPTÉS seulement (une panne ⇒ {} : on garde le pseudo).
    const ouverts = brut.contacts.length ? await profilsDesAuteurs(moi, 'vrm_communaute_discord_ouverts') : {};
    return dire(200, { ok: true, demandes: demandesLues(d, ouverts), moderation: !!webhookModeration(env) });
  }
  let nom, args;
  const pid = String(c.pid || '');
  if (action === 'dd-demander') {
    if (!UUID_RE.test(pid)) return refus('introuvable', 404);
    nom = 'vrm_communaute_discord_demander'; args = { p_pid: pid };
  } else if (action === 'dd-repondre') {
    const id = String(c.id || ''); if (!UUID_RE.test(id)) return refus('demande', 404);
    if (c.oui !== true && c.oui !== false) return refus('reponse');
    nom = 'vrm_communaute_discord_repondre'; args = { p_id: id, p_oui: c.oui };
  } else if (action === 'dd-bloquer') {
    if (!UUID_RE.test(pid)) return refus('introuvable', 404);
    nom = 'vrm_communaute_bloquer_pid'; args = { p_pid: pid, p_oui: c.oui !== false };
  } else if (action === 'dd-signaler') {
    if (!UUID_RE.test(pid)) return refus('introuvable', 404);
    const motif = String(c.raison || '');
    if (!MOTIFS_SIGNALEMENT.includes(motif)) return refus('motif');
    nom = 'vrm_communaute_signaler_pid'; args = { p_pid: pid, p_raison: motif };
  } else return dire(400, { ok: false, erreur: 'action', message: 'Action inconnue.' });
  const r = await rpcEquipe(nom, args, qui);
  if (r.etat === 'absent') return nonInstalle();
  if (r.etat !== 'ok' || !objet(r.data)) return pasSu();
  if (r.data.ok !== true) {
    const raison = String(r.data.raison || 'inconnue');
    return refus(raison, raison === 'introuvable' || raison === 'demande' ? 404 : raison === 'plafond' ? 429 : 409);
  }
  if (action === 'dd-signaler') {
    const relaye = r.data.deja === true ? null : await relayer(r.data.pseudo, args.p_raison, { env, fetcher });
    return dire(200, { ok: true, relaye });
  }
  // (18 déc., 068) Une notification chez celui qui reçoit, sans le pseudo de celui qui demande. Rien ne sonne ⇒ la demande reste faite.
  const sonne = action === 'dd-demander' && UUID_RE.test(String(r.data.id || '')) ? await sonner(r.data.id, moi).catch(() => false) : undefined;
  const { ok: _ok, pseudo: _p, ...reste } = r.data;
  return dire(200, { ok: true, ...reste, ...(sonne === undefined ? {} : { sonne }) });
}

export async function effacerDemandesDiscord(owner, SERVICE, sbCle) {
  if (!UUID_RE.test(String(owner || '')) || !SERVICE) return null;
  const r = await rpcEquipe('vrm_communaute_discord_effacer', { p_owner: owner }, sbCle(SERVICE));
  if (r.etat === 'absent') return 0;
  if (r.etat !== 'ok') return null;
  const n = Number(r.data);
  return Number.isFinite(n) ? n : null;
}
