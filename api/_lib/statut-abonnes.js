// api/_lib/statut-abonnes.js
// ════════════════════════════════════════════════════════════════════════════
// ÊTRE PRÉVENU DES PANNES DE LA PAGE STATUT (24 déc., lot comptes-confiance — Julien, proposition 76)
// ════════════════════════════════════════════════════════════════════════════
// Pendant une panne, le vendeur sait que c'est connu et que ça revient, et n'écrit pas au support.
//   · OPT-IN : éteint pour tout le monde ; il l'allume LUI-MÊME (Paramètres → Notifications, où mène le lien de
//     vrm.center/statut — la page publique ne lit aucune session, elle le reste). La ligne `statut_abonnement`
//     ({ abonne: true|false, at }) est à LUI (owner = son compte), écrite par le serveur sur SA session ;
//   · deux e-mails par panne, pas plus : au DÉBUT (l'incident vient de s'ouvrir : deux vérifications de suite ont
//     échoué, api/_lib/statut-sondes.js) et à la FIN (la sonde redit « ok »). Ils partent du passage qui a écrit
//     l'état (comparer-et-échanger sur `rev`) : un changement n'est vu qu'une fois, jamais renvoyé ;
//   · DÉSINSCRIPTION EN UN CLIC : chaque e-mail porte un lien signé (HMAC sur la clé de service, jamais une clé
//     publique) qui ne désinscrit que CE compte, de CES e-mails ; `List-Unsubscribe` + `List-Unsubscribe-Post`
//     (RFC 8058) : le bouton « se désabonner » de la messagerie le fait sans page ;
//   · seulement à une adresse CONFIRMÉE (`adresseDuCompte` : état « ok ») ; jamais au propriétaire NEUTRE ;
//     « pas su » (liste, adresse illisibles) ⇒ rien ne part, et c'est dit dans le résumé ;
//   · aucune fonction `api/` de plus : les routes vivent dans api/compte.js, l'envoi dans le passage des sondes.
// Module PUR (dépendances passées en paramètres) : exécuté par scripts/audit-comptes-confiance.cjs.
import crypto from 'node:crypto';
import { tm, langueMail } from './mail-textes.js';

export const ID_ABONNEMENT = 'statut_abonnement';
export const SITE = 'https://vrm.center';
export const MAX_PAR_PASSAGE = 200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const COMPOSANTS = ['base', 'connexion', 'emails', 'envoi', 'notifications', 'extension'];
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// ── Le lien signé ─────────────────────────────────────────────────────────────
const b64url = (b) => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function cle(service) { return service ? crypto.createHmac('sha256', String(service)).update('vrm-statut-abonnes-v1').digest() : null; }
export function jetonDesabonnement(owner, service) {
  const k = cle(service);
  if (!k || !UUID.test(String(owner || ''))) return null;
  const o = String(owner).toLowerCase();
  return `${o}.${b64url(crypto.createHmac('sha256', k).update(o).digest()).slice(0, 32)}`;
}
export function lireJetonDesabonnement(t, service) {
  const m = /^([0-9a-f-]{36})\.([A-Za-z0-9_-]{32})$/.exec(String(t || '').trim());
  if (!m || !UUID.test(m[1])) return null;
  const attendu = jetonDesabonnement(m[1], service);
  if (!attendu) return null;
  const a = Buffer.from(attendu), b = Buffer.from(`${m[1].toLowerCase()}.${m[2]}`);
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? m[1].toLowerCase() : null;
}
export const lienDesabonnement = (owner, service) => { const t = jetonDesabonnement(owner, service); return t ? `${SITE}/api/compte?mode=statut-desabonner&d=${t}` : null; };

// ── Ce qui a changé entre deux états des sondes ──────────────────────────────
// début : un incident qui vient de s'ouvrir (absent avant, présent après) ; fin : présent avant, absent après.
export function changementsStatut(precedent, etat) {
  const avant = objet(objet(precedent).composants), apres = objet(objet(etat).composants);
  const debut = [], fin = [];
  for (const c of COMPOSANTS) {
    const a = objet(avant[c]).incident, b = objet(apres[c]).incident;
    if (!a && b && b.debut) debut.push({ composant: c, at: b.debut });
    else if (a && a.debut && !b) {
      const ferme = (Array.isArray(objet(etat).incidents) ? etat.incidents : []).filter((x) => x && x.composant === c && x.debut === a.debut).pop();
      fin.push({ composant: c, at: (ferme && ferme.fin) || objet(apres[c]).at || null });
    }
  }
  return { debut, fin };
}

// ── L'e-mail ──────────────────────────────────────────────────────────────────
const heure = (iso, L) => { try { return new Date(iso).toLocaleTimeString({ fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' }[L], { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
export function mailStatut(sens, liste, { langue = 'fr', lien = '' } = {}) {
  const L = langueMail(langue);
  const l = (Array.isArray(liste) ? liste : []).filter((x) => x && COMPOSANTS.includes(x.composant));
  if (!l.length || !lien || (sens !== 'debut' && sens !== 'fin')) return null;
  const noms = l.map((x) => tm(L, `statut.nom.${x.composant}`));
  const n = noms.length === 1 ? noms[0] : noms.slice(0, -1).join(', ') + tm(L, 'statut.et') + noms[noms.length - 1];
  const at = l.map((x) => x.at).filter(Boolean).sort()[sens === 'debut' ? 0 : l.length - 1] || '';
  const vars = { noms: n, heure: heure(at, L), page: `${SITE}/statut` };
  const sujet = tm(L, sens === 'debut' ? 'statut.sujetDebut' : 'statut.sujetFin', vars);
  const texte = [tm(L, sens === 'debut' ? 'statut.texteDebut' : 'statut.texteFin', vars), '', tm(L, 'statut.desinscrire', { lien })].join('\n');
  return { sujet, texte, entetes: { 'Auto-Submitted': 'auto-generated', 'List-Unsubscribe': `<${lien}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } };
}

// ── Prévenir les abonnés d'un passage ─────────────────────────────────────────
// deps : lister() ⇒ [owner] des comptes abonnés | null (pas su) ; adresse(owner) ⇒ { etat, email, langue } ;
//        envoyer({ a, sujet, texte, entetes }) ⇒ { issue } ; service : la clé qui signe les liens ; pret : envoi configuré.
export async function prevenirAbonnes({ debut = [], fin = [] } = {}, deps = {}) {
  const resume = { envoyes: 0, ignores: {} };
  const ignore = (r) => { resume.ignores[r] = (resume.ignores[r] || 0) + 1; };
  if (!debut.length && !fin.length) return { ...resume, raison: 'aucun changement' };
  if (!deps.pret) return { ...resume, raison: 'envoi non configuré' };
  if (!deps.service) return { ...resume, raison: 'clé de service absente' };
  let owners;
  try { owners = await deps.lister(); } catch (_) { owners = null; }
  if (!Array.isArray(owners)) return { ...resume, raison: 'abonnés pas lus : rien envoyé' };
  for (const owner of [...new Set(owners.map((o) => String(o || '').toLowerCase()))].filter((o) => UUID.test(o) && o !== NEUTRE).slice(0, MAX_PAR_PASSAGE)) {
    let adr = null;
    try { adr = await deps.adresse(owner); } catch (_) { adr = null; }
    if (!adr || adr.etat !== 'ok' || !adr.email) { ignore(`adresse ${adr ? adr.etat : 'pas su'}`); continue; }
    const lien = lienDesabonnement(owner, deps.service);
    for (const [sens, liste] of [['debut', debut], ['fin', fin]]) {
      if (!liste.length) continue;
      const m = mailStatut(sens, liste, { langue: adr.langue, lien });
      if (!m) { ignore('texte impossible'); continue; }
      let r = null;
      try { r = await deps.envoyer({ a: adr.email, sujet: m.sujet, texte: m.texte, entetes: m.entetes }); } catch (_) { r = null; }
      if (r && r.issue === 'envoye') resume.envoyes++; else ignore((r && r.issue) || 'incertain');
    }
  }
  return resume;
}

// ── Les routes (api/compte.js) ───────────────────────────────────────────────
// GET  ?mode=statut-abonnement (session)           ⇒ { ok, abonne: true|false|null, configure }
// POST ?mode=statut-abonnement (session) {abonne}  ⇒ son choix
// deps : utilisateurDe(req) ⇒ user | null | undefined ; lire(owner) ⇒ data | {} | null ; ecrire(owner, data) ⇒ bool ; pret
export async function routeStatutAbonnement(req, corps, deps) {
  const u = await deps.utilisateurDe(req);
  if (u === undefined) return { code: 503, corps: { ok: false, raison: 'connexion-injoignable' } };
  if (!u || !u.id) return { code: 401, corps: { ok: false, raison: 'session' } };
  if (req.method === 'POST') {
    if (!corps || typeof corps.abonne !== 'boolean') return { code: 400, corps: { ok: false, raison: 'corps' } };
    const ok = await deps.ecrire(u.id, { abonne: corps.abonne, at: new Date().toISOString() });
    return { code: ok ? 200 : 503, corps: { ok: !!ok, abonne: ok ? corps.abonne : undefined } };
  }
  const d = await deps.lire(u.id);
  return { code: 200, corps: { ok: true, abonne: d == null ? null : d.abonne === true, configure: !!deps.pret } };
}
