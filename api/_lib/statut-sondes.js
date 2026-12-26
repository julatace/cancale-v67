// ═══════════════════════════════════════════════════════════════════════════
// LES SONDES AUTOMATIQUES DE vrm.center/statut (9 nov.)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (« fais tout » — des vendeurs payants arrivent) : la page /statut ne
// doit plus attendre qu'on écrive un incident à la main. Toutes les 10 minutes
// (GitHub → `api/ship-reminders.js?moment=sondes`, PAS une 13ᵉ fonction ; et
// aussi aux deux crons Vercel du matin et du soir), le serveur vérifie six
// morceaux et range le résultat dans UNE ligne d'état :
//
//   base           une lecture courte de la base (deux scalaires, 4 s au plus) ;
//   connexion      le service de connexion (`/auth/v1/settings`, sans session) ;
//   emails         la réception : la clé posée, le collecteur, et le DERNIER
//                  e-mail rangé comparé à l'HISTORIQUE (le plus long silence
//                  normal des 14 derniers jours × 1,5, au moins 6 h) ;
//   envoi          l'envoi des e-mails : une vraie connexion au serveur SMTP
//                  (identifiants compris, aucun message envoyé), une fois par
//                  heure au plus ; pas configuré ⇒ « pas su » (pas en service) ;
//   notifications  la clé VAPID et la clé de service posées (sans elles rien ne
//                  part) — c'est une configuration, l'écran dit « configurées » ;
//   extension      le dernier signe de vie de N'IMPORTE QUELLE extension
//                  (`ext_appareil_*`, une date et rien d'autre), comparé à son
//                  historique comme les e-mails.
//
// TROIS ÉTATS, JAMAIS DEUX (CLAUDE.md §5) : 'ok' · 'degrade' · 'pas_su'.
//   Une sonde qui n'a pas répondu (délai, réseau) est 'pas_su' : ni une alerte,
//   ni un feu vert. Elle ne compte pas un échec, elle n'en efface pas un.
//   Un état rangé il y a plus de 45 min (les sondes se sont arrêtées) se lit
//   'pas_su' partout (`statutPublic`) : un vieux « ok » n'est pas un « ok ».
//
// LES INCIDENTS : deux sondes 'degrade' DE SUITE sur un morceau ⇒ un incident
// ouvert (daté de la PREMIÈRE des deux), et UNE notification au propriétaire de
// l'installation — le drapeau `notifie` est écrit AVANT d'envoyer (un drapeau
// pas écrit ⇒ rien n'est envoyé ; sinon la même notification repartirait toutes
// les 10 minutes). Une sonde 'ok' le ferme, avec sa durée. 'pas_su' ne ferme
// rien. Les incidents écrits à la main (`public/statut-incidents.json`) restent.
//
// LA LIGNE : `statut_sondes`, au propriétaire NEUTRE (00000000-…). Pourquoi pas
// au propriétaire de l'installation : c'est l'état de VRM, pas une donnée d'un
// vendeur ; elle doit survivre à un changement de `VRM_OWNER_UID` ; et une ligne
// neutre n'est lisible par AUCUNE session (RLS) — seul le serveur la lit, avec
// la clé de service, et `/api/sante` n'en rend que la projection `statutPublic`
// (des mots fixes, des dates, des durées : aucune donnée d'un vendeur).
// Écritures concurrentes (le cron Vercel et GitHub au même moment) :
// comparer-et-échanger sur `data.rev`. Une lecture ratée n'écrit RIEN.
// ⚠️ Une base TOUT À FAIT tombée ne peut pas s'écrire elle-même : la route
// répond 503, le workflow GitHub échoue (GitHub l'annonce par e-mail), et la
// page /statut dit « VRM ne répond pas » (elle sonde aussi en direct).
// ═══════════════════════════════════════════════════════════════════════════
import { changementsStatut } from './statut-abonnes.js';   // (24 déc.) prévenir les abonnés des pannes
import { sbCle } from './cle.js';
import { jourParis } from '../../src/mesuresTerrain.js';
import { etatEmails, regleEmails } from './etat-public.js';
import { fetchAvecDelai } from './fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai

export const ID_STATUT = 'statut_sondes';
export const NEUTRE = '00000000-0000-0000-0000-000000000000';
export const COMPOSANTS = Object.freeze(['base', 'connexion', 'emails', 'envoi', 'notifications', 'extension']);
export const ETATS = Object.freeze(['ok', 'degrade', 'pas_su']);
export const ECHECS_POUR_INCIDENT = 2;
export const MUETTES_POUR_ALERTE = 3;
export const SONDE_MS = 4000;
export const SMTP_TOUS_LES_MS = 55 * 60e3;
export const PERIME_MS = 45 * 60e3;
export const JOURS_GARDES = 31;
export const JOURS_AFFICHES = 30;
export const INCIDENTS_GARDES_MS = 30 * 864e5;
export const INCIDENTS_MAX = 60;
// Le silence « normal » : appris sur 14 jours.
export const SILENCE_PLANCHER_MS = 6 * 3600e3;
export const SILENCE_PLAFOND_MS = 7 * 864e5;
export const SILENCE_FACTEUR = 1.5;
export const SILENCE_RETENU_MS = 3600e3;          // un écart de moins d'une heure n'est pas un silence
export const HISTORIQUE_MIN_MS = 3 * 864e5;       // moins de 3 jours d'observation : pas de jugement « en retard »
export const HISTORIQUE_GARDE_MS = 14 * 864e5;
export const SILENCES_MAX = 200;

// Les raisons, en codes fixes (la page les dit en mots ; jamais un texte venu de la base).
export const RAISONS = Object.freeze({
  repond: 'ok', configure: 'ok', recent: 'ok',
  'erreur-http': 'degrade', 'cle-absente': 'degrade', silence: 'degrade', 'collecteur-arrete': 'degrade', 'identifiants-refuses': 'degrade', 'reponse-illisible': 'degrade',
  'sans-reponse': 'pas_su', dependance: 'pas_su', 'historique-court': 'pas_su', 'jamais-vu': 'pas_su', 'non-configure': 'pas_su', 'pas-sonde': 'pas_su', 'sondes-arretees': 'pas_su',
});

// La phrase d'un incident, par morceau : fixe, sans aucune donnée.
export const PHRASES = Object.freeze({
  base: 'La base de données répond mal : l’app peut ne pas afficher tes données. Rien de ce qui est enregistré n’est perdu.',
  connexion: 'La connexion à VRM est perturbée : tu peux ne pas réussir à te connecter.',
  emails: 'Les e-mails arrivent en retard : ventes, bordereaux et codes de retrait peuvent tarder à apparaître.',
  envoi: 'Les e-mails envoyés par VRM ne partent pas pour l’instant.',
  notifications: 'Les notifications ne partent pas pour l’instant.',
  extension: 'Aucune extension ne donne signe de vie : les lectures de Vinted peuvent être en retard.',
});
export const NOMS = Object.freeze({
  base: 'la base de données', connexion: 'la connexion', emails: 'la réception des e-mails',
  envoi: 'l’envoi des e-mails', notifications: 'les notifications', extension: 'l’extension',
});

const ms = (v) => { const t = typeof v === 'number' ? v : Date.parse(String(v || '')); return Number.isFinite(t) && t > 0 ? t : null; };
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const verdict = (raison, extra = {}) => ({ etat: RAISONS[raison] || 'pas_su', raison, ...extra });

// ── LE SILENCE ANORMAL (e-mails, extension) — pur ───────────────────────────
// `dernier` : la date de la dernière activité lue (ms) · null (aucune) · undefined (pas su).
// `hist` : { depuis, dernier, silences: [[finMs, dureeMs], …] } (rangé dans l'état).
export function jugerSilence({ dernier, hist, maintenant = Date.now() }) {
  const h = objet(hist);
  const depuis = ms(h.depuis) || maintenant;
  let vu = ms(h.dernier);
  let silences = Array.isArray(h.silences) ? h.silences.filter((s) => Array.isArray(s) && ms(s[0]) && Number(s[1]) > 0) : [];
  if (dernier === undefined) return { verdict: verdict('dependance'), hist: { depuis, dernier: vu, silences } };
  const lu = ms(dernier);
  if (lu && (!vu || lu > vu)) {
    if (vu && lu - vu >= SILENCE_RETENU_MS) silences.push([lu, lu - vu]);
    vu = lu;
  }
  silences = silences.filter((s) => maintenant - s[0] <= HISTORIQUE_GARDE_MS).slice(-SILENCES_MAX);
  const suite = { depuis, dernier: vu, silences };
  if (!vu) return { verdict: verdict('jamais-vu'), hist: suite };
  const silence = Math.max(0, maintenant - vu);
  const plusLong = silences.reduce((m, s) => Math.max(m, Number(s[1]) || 0), 0);
  const seuil = Math.min(SILENCE_PLAFOND_MS, Math.max(SILENCE_PLANCHER_MS, Math.round(plusLong * SILENCE_FACTEUR)));
  const heures = (x) => Math.round(x / 3600e3);
  if (silence <= SILENCE_PLANCHER_MS) return { verdict: verdict('recent', { silenceH: heures(silence), seuilH: heures(seuil) }), hist: suite };
  if (maintenant - depuis < HISTORIQUE_MIN_MS) return { verdict: verdict('historique-court', { silenceH: heures(silence) }), hist: suite };
  if (silence > seuil) return { verdict: verdict('silence', { silenceH: heures(silence), seuilH: heures(seuil) }), hist: suite };
  return { verdict: verdict('recent', { silenceH: heures(silence), seuilH: heures(seuil) }), hist: suite };
}

// ── UNE REQUÊTE BORNÉE : réponse lue · HTTP en erreur · pas de réponse ──────
async function demander(fetcher, url, opts = {}) {
  try {
    const r = await fetcher(url, { ...opts, signal: AbortSignal.timeout(SONDE_MS) });
    if (!r || typeof r.status !== 'number') return { reponse: false };
    if (!r.ok) return { reponse: true, ok: false, status: r.status };
    const j = await r.json().catch(() => undefined);
    return { reponse: true, ok: true, status: r.status, json: j };
  } catch (_) { return { reponse: false }; }
}

// ── LES SONDES (entrées injectées : `env`, `fetcher`, `pushPret`, `smtp`) ────
// Chaque sonde rend { etat, raison, … } ; `hist` (silences) pour e-mails/extension.
export async function sonder({ env = process.env, fetcher = fetchAvecDelai, pushPret = false, smtp = null, configSmtp = null, etat = {}, maintenant = Date.now() } = {}) {
  const url = env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
  const service = env.SUPABASE_SERVICE_KEY || '';
  const H = service ? sbCle(service) : {};
  const anon = env.SUPABASE_KEY || service;
  const comp = objet(etat.composants), act = objet(etat.activite);
  const out = {};

  // base : deux scalaires de la ligne du collecteur (propriétaire neutre).
  const b = await demander(fetcher, `${url}/rest/v1/app_data?owner=eq.${NEUTRE}&id=in.(vrm_email_collecteur_passage,vrm_email_collecteur_succes)&select=id,at:data->>at,etat:data->>etat&limit=2`, { headers: H });
  const baseLignes = b.reponse && b.ok && Array.isArray(b.json) ? b.json : null;
  out.base = !service ? verdict('cle-absente') : !b.reponse ? verdict('sans-reponse') : !b.ok ? verdict('erreur-http', { http: b.status }) : baseLignes ? verdict('repond') : verdict('reponse-illisible');
  const baseOk = out.base.etat === 'ok';

  // connexion : le service d'authentification, sans session.
  const a = await demander(fetcher, `${url}/auth/v1/settings`, { headers: anon ? sbCle(anon) : {} });
  out.connexion = !a.reponse ? verdict('sans-reponse') : !a.ok ? verdict('erreur-http', { http: a.status }) : (a.json && typeof a.json === 'object' && 'external' in a.json) ? verdict('repond') : verdict('reponse-illisible');

  // e-mails reçus : la clé, le collecteur, et le dernier e-mail RANGÉ (pas un « erreur »).
  let dernierEmail;
  if (baseOk) {
    const depuis = new Date(maintenant - 30 * 864e5).toISOString();
    const e = await demander(fetcher, `${url}/rest/v1/app_data?id=like.email_reception_*&meta->>etat=in.(integre,a-verifier)&meta->>at=gte.${encodeURIComponent(depuis)}&select=at:meta->>at&order=meta->>at.desc&limit=1`, { headers: H });
    dernierEmail = e.reponse && e.ok && Array.isArray(e.json) ? (e.json[0] ? ms(e.json[0].at) : null) : undefined;
  }
  const silenceEmails = jugerSilence({ dernier: dernierEmail, hist: act.emails, maintenant });
  // (22 déc.) Le dernier e-mail RANGÉ départage « un message refusé à chaque passage » (`reessai` : le
  // collecteur passe, la réception range, ce message reste dans Gmail et sera rejoué — dit à côté, jamais un
  // incident) de « le collecteur est arrêté » (aucun e-mail rangé depuis le dernier succès ⇒ incident).
  const collecteur = baseLignes ? etatEmails({ secret: !!env.EMAIL_INBOUND_SECRET, lignes: baseLignes, maintenant, dernierRange: typeof dernierEmail === 'number' ? dernierEmail : undefined }) : 'inconnu';
  // (22 déc.) LA règle des e-mails, la même que `/api/sante` (api/_lib/etat-public.js `regleEmails`).
  out.emails = regleEmails({ secret: !!env.EMAIL_INBOUND_SECRET, collecteur, silence: silenceEmails.verdict });
  out.emails.hist = silenceEmails.hist;

  // envoi des e-mails : une vraie connexion SMTP, une fois par heure au plus.
  const prec = objet(comp.envoi);
  const cfg = configSmtp || { pret: false };
  if (!cfg.pret) out.envoi = verdict('non-configure');
  else if (prec.sondeA && maintenant - ms(prec.sondeA) < SMTP_TOUS_LES_MS && ETATS.includes(prec.etat) && prec.raison !== 'non-configure') {
    out.envoi = { etat: prec.etat, raison: prec.raison, garde: true };   // pas resondé : ni compté, ni effacé
  } else if (typeof smtp !== 'function') out.envoi = verdict('pas-sonde');
  else {
    let r = null;
    try { r = await smtp(); } catch (_) { r = null; }
    // Le serveur a RÉPONDU un refus (code SMTP) ⇒ dégradé ; aucune réponse (délai, réseau) ⇒ pas su.
    out.envoi = r && r.issue === 'connecte' ? verdict('repond')
      : r && r.issue === 'refuse' && r.etape === 'identifiants' ? verdict('identifiants-refuses')
      : r && r.issue === 'refuse' && Number(r.code) >= 400 ? verdict('erreur-http', { http: Number(r.code) })
      : verdict('sans-reponse');
    out.envoi.sondeA = new Date(maintenant).toISOString();
  }

  // notifications : la configuration (VAPID + clé de service).
  out.notifications = pushPret && service ? verdict('configure') : verdict('cle-absente');

  // extension : le dernier signe de vie, toutes extensions confondues (une date).
  let dernierExt;
  if (baseOk) {
    const depuis = new Date(maintenant - 30 * 864e5).toISOString();
    const x = await demander(fetcher, `${url}/rest/v1/app_data?id=like.ext_appareil_*&meta->>at=gte.${encodeURIComponent(depuis)}&select=at:meta->>at&order=meta->>at.desc&limit=1`, { headers: H });
    dernierExt = x.reponse && x.ok && Array.isArray(x.json) ? (x.json[0] ? ms(x.json[0].at) : null) : undefined;
  }
  const silenceExt = jugerSilence({ dernier: dernierExt, hist: act.extension, maintenant });
  out.extension = { ...silenceExt.verdict, hist: silenceExt.hist };
  return out;
}

// ── (23 déc., lancement) LES SITES : Vinted, eBay — « répond / ne répond pas » ─
// Mesuré SANS AUCUN appel au nom d'un vendeur : une requête HEAD anonyme sur la page d'accueil publique (aucun cookie,
// aucun jeton, aucune session ; redirection non suivie), une fois par passage. Ce sont LEURS services, pas ceux de VRM :
// rangés à part (`externes`), jamais un incident de VRM, jamais une notification, jamais dans « Tout fonctionne ».
//   2xx, 3xx, 4xx (le site a répondu, même par un refus aux robots) ⇒ 'ok' « répond » ;
//   5xx ⇒ 'degrade' « ne répond pas bien » ;
//   pas de réponse (délai, réseau) ⇒ 'pas_su' (« — » sur la page : ni panne ni feu vert).
export const EXTERNES = Object.freeze(['vinted', 'ebay']);
export const ADRESSES_EXTERNES = Object.freeze({ vinted: 'https://www.vinted.fr/', ebay: 'https://www.ebay.fr/' });
export function jugerExterne(r) {
  const st = r && Number(r.status);
  if (!st) return verdict('sans-reponse');
  return st >= 500 ? verdict('erreur-http', { http: st }) : verdict('repond');
}
export async function sonderExternes({ fetcher = fetchAvecDelai } = {}) {
  const out = {};
  for (const c of EXTERNES) {
    let r = null;
    try {
      r = await fetcher(ADRESSES_EXTERNES[c], { method: 'HEAD', redirect: 'manual', credentials: 'omit', cache: 'no-store', headers: { 'User-Agent': 'vrm-statut/1 (+https://vrm.center/statut)', Accept: 'text/html' }, signal: AbortSignal.timeout(SONDE_MS) }, SONDE_MS);
    } catch (_) { r = null; }
    // `redirect: 'manual'` : une redirection se lit status 0 + type 'opaqueredirect' dans un navigateur, 3xx sous Node.
    out[c] = r && r.type === 'opaqueredirect' ? verdict('repond') : jugerExterne(r);
  }
  return out;
}
export function externesApres(precedent, resultats, maintenant = Date.now()) {
  const avant = objet(objet(precedent).externes);
  const at = new Date(maintenant).toISOString();
  const out = {};
  for (const c of EXTERNES) {
    const r = objet(objet(resultats)[c]);
    const etat = ETATS.includes(r.etat) ? r.etat : 'pas_su';
    const raison = RAISONS[r.raison] ? r.raison : 'pas-sonde';
    const a = objet(avant[c]);
    out[c] = { etat, raison, at, ...(etat === 'ok' ? { okA: at } : a.okA ? { okA: a.okA } : {}) };
  }
  return out;
}

// ── L'ÉTAT APRÈS UNE SONDE — pur : compteurs, incidents, jours ───────────────
// Rend { etat, aNotifier: [composant…] } ; les notifications ne partent qu'après
// l'écriture confirmée de `etat` (où `notifie` est déjà vrai).
export function etatApres(precedent, resultats, maintenant = Date.now()) {
  const p = objet(precedent);
  const at = new Date(maintenant).toISOString();
  const jour = jourParis(maintenant);
  const composants = {}, activite = { ...objet(p.activite) };
  const jours = { ...objet(p.jours) };
  const jourCourant = { ...objet(jours[jour]) };
  let incidents = Array.isArray(p.incidents) ? p.incidents.filter((x) => x && COMPOSANTS.includes(x.composant) && ms(x.debut) && ms(x.fin)) : [];
  const aNotifier = [], muettes = [];
  for (const c of COMPOSANTS) {
    const avant = objet(objet(p.composants)[c]);
    const r = objet(resultats[c]);
    const etat = ETATS.includes(r.etat) ? r.etat : 'pas_su';
    const garde = r.garde === true;
    let echecs = Number(avant.echecs) || 0;
    let premierEchec = avant.premierEchec || null;
    let incident = avant.incident && ms(avant.incident.debut) ? { ...avant.incident } : null;
    if (!garde) {
      if (etat === 'degrade') {
        echecs += 1;
        if (!premierEchec) premierEchec = at;
        if (echecs >= ECHECS_POUR_INCIDENT && !incident) incident = { debut: premierEchec, notifie: false };
      } else if (etat === 'ok') {
        if (incident) incidents.push({ composant: c, debut: incident.debut, fin: at, dureeMin: Math.max(1, Math.round((maintenant - ms(incident.debut)) / 60e3)) });
        echecs = 0; premierEchec = null; incident = null;
      }
      // 'pas_su' : ni compté, ni effacé.
    }
    if (incident && !incident.notifie) { incident.notifie = true; aNotifier.push(c); }
    // (11 nov.) MUETTE : la sonde n'a pas répondu (« sans-reponse ») ; 3 de suite
    // ⇒ dit UNE fois, comme « pas de réponse » (jamais une panne). Une réponse
    // (ok, dégradé, ou une autre raison) remet à zéro.
    let muette = Number(avant.muette) || 0;
    let muetteDite = !!avant.muetteDite;
    if (!garde) {
      if (r.raison === 'sans-reponse') muette += 1; else { muette = 0; muetteDite = false; }
      if (muette >= MUETTES_POUR_ALERTE && !muetteDite) { muetteDite = true; muettes.push(c); }
    }
    const x = { etat, raison: RAISONS[r.raison] ? r.raison : 'pas-sonde', at: garde ? (avant.at || at) : at, echecs, premierEchec, incident };
    if (muette) x.muette = muette;
    if (muetteDite) x.muetteDite = true;
    if (r.sondeA || avant.sondeA) x.sondeA = r.sondeA || avant.sondeA;
    for (const k of ['http', 'silenceH', 'seuilH']) if (Number.isFinite(r[k])) x[k] = r[k];
    if (r.reessai === true) x.reessai = true;
    composants[c] = x;
    if (r.hist) activite[c] = r.hist;
    // Le jour : [ok, dégradé, pas su, incident].
    const j = Array.isArray(jourCourant[c]) ? jourCourant[c].slice(0, 4) : [0, 0, 0, 0];
    if (!garde) j[ETATS.indexOf(etat)] = (Number(j[ETATS.indexOf(etat)]) || 0) + 1;
    if (incident) j[3] = 1;
    jourCourant[c] = j;
  }
  jours[jour] = jourCourant;
  const gardes = Object.keys(jours).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort().slice(-JOURS_GARDES);
  incidents = incidents.filter((x) => maintenant - ms(x.fin) <= INCIDENTS_GARDES_MS).slice(-INCIDENTS_MAX);
  return {
    etat: { v: 1, rev: (Number(p.rev) || 0) + 1, at, composants, activite, jours: Object.fromEntries(gardes.map((k) => [k, jours[k]])), incidents, ...(resultats.externes ? { externes: externesApres(p, resultats.externes, maintenant) } : p.externes ? { externes: p.externes } : {}) },
    aNotifier, muettes,
  };
}

// La notification d'un incident ouvert (au propriétaire seul).
export function texteIncident(composants, etat) {
  const liste = (composants || []).filter((c) => PHRASES[c]);
  if (!liste.length) return null;
  const heure = (iso) => { try { return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
  const debut = liste.map((c) => objet(objet(objet(etat).composants)[c]).incident).filter(Boolean).map((i) => i.debut).sort()[0];
  const noms = liste.map((c) => NOMS[c]);
  const titre = liste.length === 1 ? `VRM : panne sur ${noms[0]}` : `VRM : panne sur ${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`;
  return { title: titre, body: `Deux vérifications de suite ont échoué${debut ? ` (depuis ${heure(debut)})` : ''}. La page vrm.center/statut le dit aux vendeurs.`, url: '/statut', tag: 'vrm-statut-' + liste.join('-') };
}

// ── LA PROJECTION PUBLIQUE (pour /api/sante → /statut et le bandeau de l'app) ──
// Seulement des mots fixes, des dates, des durées. Un état périmé ⇒ 'pas_su'.
export function statutPublic(data, maintenant = Date.now()) {
  const d = objet(data);
  const at = ms(d.at);
  if (!at) return null;
  const perime = maintenant - at > PERIME_MS;
  const composants = {};
  for (const c of COMPOSANTS) {
    const x = objet(objet(d.composants)[c]);
    const etat = perime ? 'pas_su' : (ETATS.includes(x.etat) ? x.etat : 'pas_su');
    const raison = perime ? 'sondes-arretees' : (RAISONS[x.raison] ? x.raison : 'pas-sonde');
    const y = { etat, raison };
    if (!perime) for (const k of ['silenceH', 'seuilH']) if (Number.isFinite(x[k])) y[k] = x[k];
    if (!perime && x.reessai === true) y.reessai = true;
    if (!perime && ms(x.at)) y.at = new Date(ms(x.at)).toISOString();
    composants[c] = y;
  }
  const jours = [];
  for (let i = JOURS_AFFICHES - 1; i >= 0; i--) {
    const j = jourParis(maintenant - i * 864e5);
    const brut = objet(objet(d.jours)[j]);
    const ligne = { jour: j };
    for (const c of COMPOSANTS) {
      const v = Array.isArray(brut[c]) ? brut[c] : [0, 0, 0, 0];
      ligne[c] = Number(v[3]) ? 'degrade' : Number(v[0]) > 0 ? 'ok' : 'pas_su';
    }
    jours.push(ligne);
  }
  const iso = (t) => new Date(t).toISOString();
  const incidents = [];
  for (const c of COMPOSANTS) {
    const inc = objet(objet(d.composants)[c]).incident;
    if (inc && ms(inc.debut)) incidents.push({ composant: c, debut: iso(ms(inc.debut)), fin: null, dureeMin: Math.max(1, Math.round((maintenant - ms(inc.debut)) / 60e3)), phrase: PHRASES[c] });
  }
  for (const x of Array.isArray(d.incidents) ? d.incidents : []) {
    if (!x || !COMPOSANTS.includes(x.composant) || !ms(x.debut) || !ms(x.fin)) continue;
    if (maintenant - ms(x.fin) > INCIDENTS_GARDES_MS) continue;
    incidents.push({ composant: x.composant, debut: iso(ms(x.debut)), fin: iso(ms(x.fin)), dureeMin: Math.max(1, Math.round((ms(x.fin) - ms(x.debut)) / 60e3)), phrase: PHRASES[x.composant] });
  }
  incidents.sort((a, b) => ((b.fin == null) - (a.fin == null)) || Date.parse(b.debut) - Date.parse(a.debut));
  // (23 déc.) Les sites (Vinted, eBay) : périmé ⇒ « pas su » comme le reste ; des mots fixes et des dates, rien d'autre.
  const externes = {};
  for (const c of EXTERNES) {
    const x = objet(objet(d.externes)[c]);
    const etat = perime ? 'pas_su' : (ETATS.includes(x.etat) ? x.etat : 'pas_su');
    const y = { etat, raison: perime ? 'sondes-arretees' : (RAISONS[x.raison] ? x.raison : 'pas-sonde') };
    if (ms(x.okA)) y.okA = iso(ms(x.okA));
    externes[c] = y;
  }
  return { at: iso(at), perime, composants, jours, incidents: incidents.slice(0, 40), externes };
}

// ── LA LIGNE D'ÉTAT : lecture (trois états) et écriture comparée sur `rev` ───
export async function lireEtat({ url, headers, fetcher = fetchAvecDelai }) {
  try {
    const r = await fetcher(`${url}/rest/v1/app_data?owner=eq.${NEUTRE}&id=eq.${ID_STATUT}&select=data&limit=1`, { headers, signal: AbortSignal.timeout(SONDE_MS) });
    if (!r.ok) return undefined;
    const j = await r.json().catch(() => undefined);
    if (!Array.isArray(j)) return undefined;
    return (j[0] && j[0].data) || null;
  } catch (_) { return undefined; }
}
export async function ecrireEtat({ url, headers, fetcher = fetchAvecDelai, precedent, etat }) {
  try {
    if (precedent) {
      // Comparer-et-échanger : seulement si `rev` n'a pas bougé depuis la lecture.
      const filtre = precedent.rev != null && Number.isFinite(Number(precedent.rev)) ? `data->>rev=eq.${Number(precedent.rev)}` : 'data->>rev=is.null';
      const r = await fetcher(`${url}/rest/v1/app_data?owner=eq.${NEUTRE}&id=eq.${ID_STATUT}&${filtre}&select=id`, {
        method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify({ data: etat, updated_at: new Date().toISOString() }), signal: AbortSignal.timeout(SONDE_MS),
      });
      if (!r.ok) return false;
      const j = await r.json().catch(() => null);
      return Array.isArray(j) && j.length === 1;
    }
    // Ligne absente : une insertion SANS fusion — un autre passage arrivé avant
    // ⇒ conflit (409) ⇒ rien d'écrit (il a déjà sondé).
    const r = await fetcher(`${url}/rest/v1/app_data`, {
      method: 'POST', headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify([{ owner: NEUTRE, id: ID_STATUT, data: etat, updated_at: new Date().toISOString() }]),
      signal: AbortSignal.timeout(SONDE_MS),
    });
    return !!(r && r.ok);
  } catch (_) { return false; }
}

// ── CE QUE /api/sante EN REND (public) : la projection, gardée 30 s par instance ──
// Ligne absente ⇒ null (pas encore sondé) ; illisible ⇒ null aussi : la page dit
// « pas su », jamais « tout va bien ».
let memoPublic = null;
export async function statutPourSante({ env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() } = {}) {
  if (memoPublic && maintenant - memoPublic.t < 30e3) return memoPublic.v;
  const service = env.SUPABASE_SERVICE_KEY || '';
  let v = null;
  if (service) {
    const d = await lireEtat({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', headers: sbCle(service), fetcher });
    v = d ? statutPublic(d, maintenant) : null;
  }
  memoPublic = { t: maintenant, v };
  return v;
}
export const oublierStatutPublic = () => { memoPublic = null; };

// ── (14 nov., fiabilité prod) LES SONDES RELANCÉES PAR CELUI QUI REGARDE ────────
// Mesuré (GitHub, `gh run list --workflow sondes-statut.yml`) : le planificateur de
// GitHub ne lance la tâche « toutes les 10 min » que 3 à 4 fois PAR JOUR (17 passages
// du 9 au 14 nov., au lieu de ~700). Entre deux, l'état a plus de 45 min et
// vrm.center/statut dit « pas su — sondes arrêtées » sur les six morceaux, presque
// toute la journée (relevé le 14 nov. à 08:13 : dernier passage 05:37).
// /api/sante (la page /statut, le bandeau de l'app) relance donc lui-même le passage
// quand l'état rangé a plus de 15 min : un appel à la route du cron
// (`/api/ship-reminders?moment=sondes`, PAS une 13ᵉ fonction), avec SON secret, vers
// l'adresse FIXE du site (jamais l'en-tête Host d'une requête : le secret n'irait
// nulle part ailleurs). Au plus une relance par 10 min et par instance ; la route
// garde ses règles (comparer-et-échanger sur `rev`, incidents, « prévenu » écrit avant
// d'envoyer) : deux relances simultanées n'écrivent qu'une fois. Sans CRON_SECRET ni
// clé de service ⇒ rien n'est relancé (et rien n'est inventé : l'état reste « pas su »).
export const RELANCE_APRES_MS = 15 * 60e3;
export const RELANCE_ESPACE_MS = 10 * 60e3;
export const RELANCE_DELAI_MS = 8000;
export const ORIGINE_SITE = 'https://vrm.center';
let _relanceAt = 0;
export const oublierRelance = () => { _relanceAt = 0; };
// (22 déc.) `divergence` : la sonde rangée ne dit plus ce que dit la règle des e-mails maintenant (api/_lib/etat-public.js
// `emailsUniques`) — relancée dès qu'elle a une minute, au plus une fois par 2 min et par instance.
export const RELANCE_DIVERGENCE_APRES_MS = 60e3;
export const RELANCE_DIVERGENCE_ESPACE_MS = 2 * 60e3;
export async function relancerSondesSiVieilles({ statut, divergence = false, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() } = {}) {
  const secret = String(env.CRON_SECRET || '');
  if (!secret || !env.SUPABASE_SERVICE_KEY) return { relance: false, raison: 'non-configure' };
  const at = statut && typeof statut === 'object' ? ms(statut.at) : null;
  if (at && maintenant - at < (divergence ? RELANCE_DIVERGENCE_APRES_MS : RELANCE_APRES_MS)) return { relance: false, raison: 'frais' };
  if (_relanceAt && maintenant - _relanceAt < (divergence ? RELANCE_DIVERGENCE_ESPACE_MS : RELANCE_ESPACE_MS)) return { relance: false, raison: 'deja' };
  _relanceAt = maintenant;
  try {
    const r = await fetcher(`${ORIGINE_SITE}/api/ship-reminders?moment=sondes`, { headers: { Authorization: `Bearer ${secret}` } }, RELANCE_DELAI_MS);
    return { relance: true, ok: !!(r && r.ok), status: (r && r.status) || 0 };
  } catch (_) { return { relance: true, ok: false, status: 0 }; }
}

// ── LE PASSAGE COMPLET (le cron le branche ; l'audit le joue sur une fausse base) ──
//   envoyer(notif) → résultat de l'envoi (au propriétaire seul).
// (11 nov.) `alerter(signaux)` : le journal des alertes de production
// (api/_lib/alertes-production.js — interrupteurs, regroupement, 30 jours).
// Donné, c'est LUI qui prévient ; sinon l'envoi direct d'avant.
export function signauxSondes({ aNotifier = [], muettes = [] }, etat) {
  const out = [];
  for (const c of aNotifier) {
    const t = texteIncident([c], etat);
    if (t) out.push({ type: c === 'emails' ? 'emails' : 'sante', cle: 'sonde:' + c, titre: t.title, corps: t.body, tag: t.tag });
  }
  for (const c of muettes) if (NOMS[c]) out.push({ type: c === 'emails' ? 'emails' : 'sante', cle: 'muette:' + c, nature: 'muette', titre: `Pas de réponse : ${NOMS[c]}`.slice(0, 60), corps: `${MUETTES_POUR_ALERTE} vérifications de suite sans réponse. Pas su : ce n’est pas une panne prouvée.` });
  return out;
}
export async function passageSondes({ env = process.env, fetcher = fetchAvecDelai, pushPret = false, smtp = null, configSmtp = null, envoyer = null, alerter = null, proprietaire = '', prevenir = null, maintenant = Date.now() } = {}) {
  const url = env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
  const service = env.SUPABASE_SERVICE_KEY || '';
  if (!service) return { fait: false, raison: 'clé de service absente : rien sondé, rien écrit' };
  const headers = sbCle(service);
  const precedent = await lireEtat({ url, headers, fetcher });
  if (precedent === undefined) return { fait: false, raison: 'état illisible : rien écrit, rien envoyé (« rien lu » ne vaut pas « rien »)' };
  const resultats = await sonder({ env, fetcher, pushPret, smtp, configSmtp, etat: precedent || {}, maintenant });
  resultats.externes = await sonderExternes({ fetcher });   // (23 déc.) Vinted, eBay : à part, jamais un incident de VRM
  const { etat, aNotifier, muettes } = etatApres(precedent, resultats, maintenant);
  const ecrit = await ecrireEtat({ url, headers, fetcher, precedent, etat });
  const resume = Object.fromEntries(COMPOSANTS.map((c) => [c, etat.composants[c].etat]));
  if (!ecrit) return { fait: false, raison: 'état pas écrit (un autre passage, ou la base) : rien envoyé', etats: resume };
  let envoi = null;
  if (typeof alerter === 'function') {
    try { envoi = await alerter(signauxSondes({ aNotifier, muettes }, etat)); } catch (e) { envoi = { fait: false, erreur: String((e && e.message) || e).slice(0, 120) }; }
  }
  // Le journal n'a pas pu écrire (base, propriétaire) : l'incident est déjà marqué
  // « dit » dans l'état — l'envoi direct d'avant le dit quand même (jamais perdu).
  if ((typeof alerter !== 'function' || !(envoi && envoi.fait)) && aNotifier.length) {
    const notif = texteIncident(aNotifier, etat);
    if (!proprietaire || typeof envoyer !== 'function') envoi = { envoye: false, raison: 'VRM_OWNER_UID absent : personne à prévenir' };
    else { try { envoi = { envoye: true, r: await envoyer(notif) }; } catch (e) { envoi = { envoye: false, erreur: String((e && e.message) || e).slice(0, 120) }; } }
  }
  // (24 déc., lot comptes-confiance) Les vendeurs qui ont demandé à être prévenus (api/_lib/statut-abonnes.js) : au DÉBUT et à
  // la FIN d'un incident, vus par CE passage seul (l'état vient d'être écrit par comparer-et-échanger : jamais deux fois).
  let abonnes = null;
  if (typeof prevenir === 'function') {
    const ch = changementsStatut(precedent, etat);
    if (ch.debut.length || ch.fin.length) { try { abonnes = await prevenir(ch); } catch (e) { abonnes = { erreur: String((e && e.message) || e).slice(0, 120) }; } }
  }
  return { fait: true, etats: resume, ouverts: aNotifier, muettes, envoi, abonnes, incidentsOuverts: COMPOSANTS.filter((c) => etat.composants[c].incident) };
}
