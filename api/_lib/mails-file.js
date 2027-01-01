// api/_lib/mails-file.js
// ════════════════════════════════════════════════════════════════════════════
// LA FILE DES E-MAILS NON VITAUX, LE BUDGET DU JOUR ET LA RÈGLE PAR PERSONNE (24 déc., lot mails-lissage).
// Récit et inventaire : docs/passation/2026-12-24-emails-frequence.md.
// ════════════════════════════════════════════════════════════════════════════
// POURQUOI : Brevo (offre gratuite) plafonne à 300 e-mails par jour pour TOUT VRM, et porte aussi le code de connexion
// de Supabase — VITAL. Une soirée de 200 inscriptions (2 à 3 e-mails chacune) étouffait les codes. Et Julien (24 déc.) :
// « les personnes, elles reçoivent des mails constamment ».
//
// LA RÈGLE :
//   · un e-mail NON VITAL ne part jamais à l'instant où on le décide : il entre dans LA FILE de son destinataire
//     (`mails_file_<uid>`, propriétaire NEUTRE : aucune session ne la lit ni ne l'écrit), rendu, avec sa clé ;
//   · la file part au passage `?moment=groupe` du cron (toutes les 15 min, déjà en production), de 8 h à 21 h de Paris ;
//   · BUDGET DU JOUR (tout VRM) : `VRM_MAILS_BUDGET_JOUR` (200 par défaut, 300 − 200 = la marge des codes Supabase et
//     des e-mails vitaux), compté au serveur dans `mails_budget_<AAAAMMJJ>` (jour de Paris, neutre, comparer-et-
//     échanger). Budget atteint ⇒ la file attend le lendemain, rien n'est jeté, et la ligne du compteur le dit
//     (`attente`, `atteintA`) ;
//   · PAR PERSONNE (`mails_freq_<uid>`) : au plus 1 e-mail non vital par jour de Paris et 3 sur 7 jours glissants ;
//     plusieurs e-mails en file le même jour partent REGROUPÉS en UN seul ;
//   · tout e-mail non vital porte un lien de désinscription en un clic (`List-Unsubscribe` + `-Post`) ; sans lien, il
//     n'entre pas dans la file. Le choix est relu AU SERVEUR juste avant l'envoi (`choixId`) : désinscrit ⇒ retiré ;
//   · LES E-MAILS VITAUX NE PASSENT JAMAIS PAR ICI (ils partent tout de suite et ne comptent pas dans la règle par
//     personne) — `VITAUX` ci-dessous, vérifiés dans le code.
//
// ⚠️ « PAS SU » N'ENVOIE RIEN ET N'EFFACE RIEN (§5) : une lecture ratée de la file, du compteur du jour, du compteur de
//    la personne ou de son choix ⇒ rien ne part, la file reste telle quelle. Seul un ENVOI (« envoyé » ou « incertain »)
//    retire un e-mail de la file ; un refus SMTP avant le message le laisse et rend les deux compteurs.
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { PROPRIETAIRE_NEUTRE } from './proprietaire-email.js';
import { modifierNeutre as modifierNeutreReel } from './neutre-cas.js';
import { mailPermis } from './ouverture-paiements.js';
import { reserverMemo, modifierLigneCas } from './cas.js';
import { envoyerSmtp } from './smtp.js';
import { gabaritMail } from './mail-gabarit.js';
import { tm, langueMail } from './mail-textes.js';
import { configurationRelances, adresseDuCompte, lienDesinscription } from './relances-essai.js';

export const BUDGET_DEFAUT = 200;
export const MAX_PERSONNE_JOUR = 1;
export const MAX_PERSONNE_SEMAINE = 3;
export const MAX_FILE = 20;                      // e-mails en file par personne (au-delà : le plus ancien attend, rien n'entre)
export const MAX_PAR_PASSAGE = 60;
export const HEURES_ENVOI = [8 * 60, 21 * 60];   // minutes de Paris
export const JOURS_GARDE = 30;                   // un e-mail en file depuis 30 jours sans adresse confirmée : retiré, dit
const JOUR = 86400e3;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SUPABASE_URL = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const SERVICE = () => process.env.SUPABASE_SERVICE_KEY || '';

// ── LES E-MAILS VITAUX (jamais en file, jamais retenus par le budget ni par la règle par personne) ──────────────────
// Vérifiés dans le code le 24 déc. (inventaire : docs/passation/2026-12-24-emails-frequence.md).
export const VITAUX = new Set([
  'code-connexion',          // Supabase Auth (code / lien magique, confirmation d'adresse) — envoyé par Supabase, pas par VRM
  'reinitialisation',        // Supabase Auth (mot de passe oublié)
  'preuve-adresse',          // api/_lib/preuve-adresse.js (lien de preuve d'une adresse de réception)
  'facture-pro',             // api/_lib/facture-pro.js, factures-auto.js (depuis la boîte DU VENDEUR, pas Brevo)
  'recu', 'regle',           // cycle-mails.js : reçu / « c'est réglé » d'une facture Stripe
  'recu-premier', 'bienvenue-payee', 'offre-changee',   // cycle-mails.js : reçu de la 1re facture (accord au paiement), offre changée (train app 7)
  'essai-j3', 'renouvellement-j3', 'reprise-j3', 'essai-j3-resilie', 'essai-j1-resilie', 'essai-j1', 'essai-fini',
  'impaye-j0', 'impaye-j3', 'impaye-j7', 'impaye-apercu', 'carte-expire', 'resiliation',   // l'état de SON abonnement
  'retractation',            // cycle-mails.js : l'accusé de réception d'une rétractation (L221-21)
  'renouvellement-annuel',   // cycle-mails.js : l'avis légal avant un renouvellement annuel (L215-1)
  'rappel-prelevement',      // rappel-prelevement.js (3 jours avant un prélèvement)
  'appareil-nouveau',        // appareil-nouveau.js (sécurité)
  'suppression',             // suppression-differee.js, compte.js (demande et effacement du compte)
  'clients-partis', 'effacement-gratuits',   // préavis avant effacement des données
  'mail-essai',              // mail-essai.js : sur SON clic, 3/h
  'affiliation',             // compte.js `envoyerMailCompte` : préavis et versements d'un créateur partenaire
  'support', 'alerte-production', 'sondes',  // au propriétaire de l'installation seul
]);
export const estVital = (nature) => VITAUX.has(String(nature || ''));

// ── LES RÉGLAGES ET LES DATES ───────────────────────────────────────────────
export function budgetJour(env = process.env) {
  const v = String(env.VRM_MAILS_BUDGET_JOUR ?? '').trim();
  if (!/^\d{1,6}$/.test(v)) return BUDGET_DEFAUT;
  return Number(v);
}
export const jourParis = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
const minutesParis = (t) => { const [h, m] = new Date(t).toLocaleTimeString('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hour12: false }).split(':').map(Number); return (h % 24) * 60 + m; };
export const dansHeuresEnvoi = (t) => { const m = minutesParis(t); return m >= HEURES_ENVOI[0] && m < HEURES_ENVOI[1]; };
const hex = (owner) => String(owner).toLowerCase().replace(/-/g, '');
export const idFile = (owner) => `mails_file_${hex(owner)}`;
export const idFreq = (owner) => `mails_freq_${hex(owner)}`;
export const idBudget = (jour) => `mails_budget_${String(jour).replace(/-/g, '')}`;

// ── LES DÉCISIONS (pures : `d` = la ligne lue, null si absente) ──────────────
// La personne : au plus 1 non vital par jour de Paris, 3 sur 7 jours glissants.
export function deciderPersonne(d, maintenant) {
  const envois = (d && Array.isArray(d.envois) ? d.envois : []).map(Number).filter((t) => Number.isFinite(t) && t <= maintenant && maintenant - t < 8 * JOUR);
  const auj = jourParis(maintenant);
  if (envois.filter((t) => jourParis(t) === auj).length >= MAX_PERSONNE_JOUR) return { valeur: { ok: false, raison: 'jour' } };
  if (envois.filter((t) => maintenant - t < 7 * JOUR).length >= MAX_PERSONNE_SEMAINE) return { valeur: { ok: false, raison: 'semaine' } };
  return { data: { ...(d || {}), envois: [...envois, maintenant] }, valeur: { ok: true } };
}
export const deciderRendrePersonne = (maintenant) => (d) => {
  const envois = d && Array.isArray(d.envois) ? d.envois : [];
  if (!envois.map(Number).includes(maintenant)) return { valeur: true };
  return { data: { ...d, envois: envois.filter((t) => Number(t) !== maintenant) }, valeur: true };
};
// Le jour (tout VRM) : n e-mails non vitaux partis ; budget atteint ⇒ `attente` +1 (le compteur le dit).
export function deciderBudget(d, { maintenant, budget }) {
  const n = d && Number.isInteger(d.n) && d.n >= 0 ? d.n : 0;
  const base = { ...(d || {}), jour: jourParis(maintenant), n, budget };
  if (n >= budget) return { data: { ...base, attente: (Number(d && d.attente) || 0) + 1, atteintA: (d && d.atteintA) || new Date(maintenant).toISOString() }, valeur: { ok: false, n, budget } };
  return { data: { ...base, n: n + 1 }, valeur: { ok: true, n: n + 1, budget } };
}
export const deciderRendreBudget = (d) => (d && Number.isInteger(d.n) && d.n > 0 ? { data: { ...d, n: d.n - 1 }, valeur: true } : { valeur: true });
// La file : un e-mail entre une fois pour sa clé.
export function deciderEnfiler(d, owner, item, maintenant) {
  const items = d && Array.isArray(d.items) ? d.items : [];
  if (items.some((x) => x && x.cle === item.cle)) return { valeur: 'déjà en file' };
  if (items.length >= MAX_FILE) return { valeur: 'file pleine' };
  const tous = [...items, { ...item, depuis: maintenant }];
  return { data: { ...(d || {}), owner: String(owner).toLowerCase(), items: tous, n: tous.length }, valeur: 'en file' };
}
export const deciderRetirer = (cles) => (d) => {
  const items = d && Array.isArray(d.items) ? d.items : [];
  const reste = items.filter((x) => !(x && cles.includes(x.cle)));
  if (reste.length === items.length) return { valeur: true };
  return { data: { ...d, items: reste, n: reste.length }, valeur: true };
};
// (31 déc.) Un e-mail SANS registre d'origine (bilans) est marqué « tenté » dans la file AVANT l'envoi : une coupure entre
// l'envoi et son retrait ne le renvoie jamais le lendemain. `t` null : la marque est rendue (refus SMTP, rien n'est parti).
export const ENVOI_EN_COURS_MS = 10 * 60e3;
export const deciderTenter = (cles, t) => (d) => {
  const items = d && Array.isArray(d.items) ? d.items : [];
  if (!items.some((x) => x && cles.includes(x.cle))) return { valeur: true };
  return { data: { ...d, items: items.map((x) => { if (!x || !cles.includes(x.cle)) return x; const { tente, ...reste } = x; void tente; return t == null ? reste : { ...reste, tente: t }; }) }, valeur: true };
};

// ── METTRE EN FILE (appelé par les producteurs à la place de l'envoi) ────────
// item : { cle, nature, sujet, texte, html, lien?, bouton?, desinscription (URL https, OBLIGATOIRE), registre?: { id, cle },
//          choixId?, jusqua? (ms : au-delà, l'e-mail n'a plus de sens — retiré et dit) }.
// Rend 'en file' · 'déjà en file' · 'file pleine' · 'vital : jamais en file' · 'sans désinscription' · 'invalide' ·
// 'file pas sue' (la base n'a pas confirmé : RIEN n'est en file — l'appelant ne marque rien comme parti).
export async function enfilerMail(owner, item, { maintenant = Date.now(), modifier = modifierNeutreReel } = {}) {
  const o = String(owner || '').toLowerCase();
  if (!UUID.test(o) || !item || !item.cle || !item.sujet || !item.texte) return 'invalide';
  if (estVital(item.nature)) return 'vital : jamais en file';
  if (!/^https:\/\//.test(String(item.desinscription || ''))) return 'sans désinscription';
  const propre = {
    cle: String(item.cle).slice(0, 200), nature: String(item.nature || '').slice(0, 40),
    sujet: String(item.sujet).slice(0, 300), texte: String(item.texte).slice(0, 20000), html: String(item.html || '').slice(0, 120000),
    lien: /^https:\/\//.test(String(item.lien || '')) ? String(item.lien) : '', bouton: String(item.bouton || '').slice(0, 60),
    desinscription: String(item.desinscription), langue: langueMail(item.langue),
    ...(item.registre && /^[a-z0-9_]+$/i.test(String(item.registre.id || '')) && item.registre.cle ? { registre: { id: String(item.registre.id), cle: String(item.registre.cle) } } : {}),
    ...(/^[a-z0-9_]+$/i.test(String(item.choixId || '')) ? { choixId: String(item.choixId) } : {}),
    ...(Number.isFinite(item.jusqua) ? { jusqua: item.jusqua } : {}),
  };
  let r = null;
  try { r = await modifier(idFile(o), (d) => deciderEnfiler(d, o, propre, maintenant)); } catch (_) { r = null; }
  return r && typeof r.valeur === 'string' ? r.valeur : 'file pas sue';
}

// ── REGROUPER (plusieurs e-mails du jour ⇒ UN seul) ─────────────────────────
export function regrouper(items, { langue = 'fr', desinscription = '' } = {}) {
  const L = langueMail(langue), T = (k, v) => tm(L, k, v);
  if (!Array.isArray(items) || !items.length) return null;
  if (items.length === 1) return { sujet: items[0].sujet, texte: items[0].texte, html: items[0].html, desinscription: items[0].desinscription };
  const premier = items.find((x) => x.lien) || null;
  const { texte, html } = gabaritMail({
    titre: T('grp.titre', { n: items.length }), surtitre: T('g.st.compte'),
    paras: [T('grp.intro')],
    liste: items.map((x) => (x.lien ? `${x.sujet} — ${x.lien}` : x.sujet)),
    bouton: premier ? { mot: premier.bouton || T('g.ouvrir'), url: premier.lien } : null,
    pied: desinscription ? { texte: T('grp.pied'), lien: desinscription } : null,
    langue: L,
  });
  return { sujet: T('grp.sujet', { n: items.length }), texte, html, desinscription };
}

// ── LES DÉPENDANCES RÉELLES (les faux au banc) ──────────────────────────────
async function lire(chemin) {
  if (!SERVICE()) return undefined;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/${chemin}`, { headers: { ...sbCle(SERVICE()) } });
    if (!r.ok) return undefined;
    const j = await r.json();
    return Array.isArray(j) ? j : undefined;
  } catch (_) { return undefined; }
}
const fait = (envois, cle) => { const x = envois && envois[cle]; return !!(x && ['envoye', 'incertain', 'en-cours'].includes(x.issue)); };
export function depsFile(env = process.env) {
  const cfg = configurationRelances(env);
  const ligne = (owner, id) => ({ url: SUPABASE_URL(), entetes: sbCle(SERVICE()), owner, id });
  return {
    cfg,
    modifier: modifierNeutreReel,
    // Les files non vides : des SCALAIRES seulement (§4.4 : jamais `select=data` sur la liste).
    listerFiles: async () => {
      const r = await lire(`app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=like.mails_file_*&select=id,o:data->>owner,n:data->>n&order=id.asc&limit=1000`);
      return r === undefined ? null : r.filter((x) => Number(x.n) > 0 && UUID.test(String(x.o || ''))).map((x) => ({ owner: String(x.o).toLowerCase() }));
    },
    lireFile: async (owner) => { const r = await lire(`app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=eq.${idFile(owner)}&select=data&limit=1`); return r === undefined ? undefined : (r[0] && r[0].data) || null; },
    // Le choix de la personne (une ligne DE SON compte) : undefined = pas su ; null = jamais choisi.
    lireChoix: async (owner, id) => { const r = await lire(`app_data?owner=eq.${encodeURIComponent(owner)}&id=eq.${id}&select=data&limit=1`); return r === undefined ? undefined : (r[0] && r[0].data) || null; },
    adresse: adresseDuCompte,
    desinscription: (owner) => lienDesinscription(owner, env.SUPABASE_SERVICE_KEY || ''),
    reserverRegistre: (owner, reg, maintenant) => reserverMemo({ ...ligne(owner, reg.id),
      deja: (d) => fait(d && d.envois, reg.cle),
      nouveau: (d) => ({ ...(d || {}), envois: { ...((d && d.envois) || {}), [reg.cle]: { at: new Date(maintenant).toISOString(), issue: 'en-cours' } } }) }),
    conclureRegistre: (owner, reg, issue, maintenant) => modifierLigneCas({ ...ligne(owner, reg.id), modifier: (d) => {
      const envois = { ...((d && d.envois) || {}) };
      if (issue === 'refuse') delete envois[reg.cle]; else envois[reg.cle] = { at: new Date(maintenant).toISOString(), issue };
      return { ...(d || {}), envois };
    } }),
    envoyer: (m) => envoyerSmtp({ hote: env.RELANCES_SMTP_HOTE, port: cfg.port, utilisateur: env.RELANCES_SMTP_UTILISATEUR, motDePasse: env.RELANCES_SMTP_MOT_DE_PASSE,
      de: env.RELANCES_EXPEDITEUR, nomDe: 'VRM', ...m }),
  };
}

// Un choix qui dit « non » : la désinscription des relances (`desinscrit`) ou un réglage éteint (`actif: false`).
export const choixRefuse = (c) => !!(c && (c.desinscrit === true || c.actif === false));

// ── LE PASSAGE (api/ship-reminders.js, `?moment=groupe`) ────────────────────
// `heure` : l'instant qui décide des heures d'envoi (par défaut `maintenant`). Le cron passe `instantNotif()` : l'heure réelle
// en production, midi de Paris dans les bancs (VRM_NOTIF_HORLOGE, scripts/_horloge-notif.cjs) — un banc qui juge autre chose
// que les heures d'envoi ne doit pas être vert le jour et rouge le soir.
export async function passageFile({ maintenant = Date.now(), heure = maintenant, env = process.env, deps = depsFile(env), jusqua = Infinity, horloge = Date.now, toutesHeures = false } = {}) {
  if (!toutesHeures && !dansHeuresEnvoi(heure)) return { fait: true, saute: 'hors des heures d’envoi', envoyes: 0 };
  if (!deps.cfg.pret) return { fait: true, pret: false, envoyes: 0 };
  const budget = budgetJour(env);
  const jour = jourParis(maintenant);
  const files = await deps.listerFiles();
  if (!files) return { fait: false, raison: 'file pas sue', envoyes: 0 };
  const attente = {}; const att = (r) => { attente[r] = (attente[r] || 0) + 1; };
  let envoyes = 0, regroupes = 0, budgetAtteint = false, compteurPasSu = false, perimes = 0, desinscrits = 0;
  for (const { owner } of files) {
    if (envoyes >= MAX_PAR_PASSAGE) { att('plafond du passage'); continue; }
    if (horloge() >= jusqua) { att('temps du passage'); continue; }
    if (budgetAtteint || compteurPasSu) { att(budgetAtteint ? 'budget du jour' : 'compteur pas su'); continue; }
    const file = await deps.lireFile(owner);
    if (file === undefined) { att('file pas sue'); continue; }
    const items = file && Array.isArray(file.items) ? file.items : [];
    if (!items.length) continue;
    // Ce qui n'a plus de sens (passé sa date, ou 30 jours sans pouvoir partir) : retiré, et dit.
    // (1er janv. 2027) … et un e-mail qui vend, entré quand la caisse était ouverte, si elle est fermée depuis (`mailPermis`).
    const vieux = items.filter((x) => !mailPermis(x.nature, env) || (Number.isFinite(x.jusqua) && x.jusqua <= maintenant) || maintenant - Number(x.depuis || maintenant) > JOURS_GARDE * JOUR);
    let vivants = items.filter((x) => !vieux.includes(x));
    // Déjà tenté : un autre passage l'envoie en ce moment ⇒ on attend ; coupé depuis ⇒ il a PU partir, retiré, jamais renvoyé.
    const tentes = vivants.filter((x) => Number(x.tente) > 0);
    if (tentes.some((x) => maintenant - Number(x.tente) < ENVOI_EN_COURS_MS)) { att('envoi en cours'); continue; }
    vivants = vivants.filter((x) => !tentes.includes(x));
    // Le choix de la personne, relu au serveur juste avant : pas su ⇒ rien ne part, rien n'est retiré.
    const choixLus = new Map(); let choixPasSu = false;
    for (const id of new Set(vivants.map((x) => x.choixId).filter(Boolean))) {
      const c = await deps.lireChoix(owner, id);
      if (c === undefined) { choixPasSu = true; break; }
      choixLus.set(id, c);
    }
    if (choixPasSu) { att('choix pas su'); continue; }
    const refuses = vivants.filter((x) => x.choixId && choixRefuse(choixLus.get(x.choixId)));
    vivants = vivants.filter((x) => !refuses.includes(x));
    const aRetirer = [...vieux, ...tentes, ...refuses].map((x) => x.cle);
    perimes += vieux.length; desinscrits += refuses.length;
    if (!vivants.length) { if (aRetirer.length) await deps.modifier(idFile(owner), deciderRetirer(aRetirer)); continue; }
    const adr = await deps.adresse(owner);
    if (!adr || adr.etat !== 'ok') { att(`adresse ${adr ? adr.etat : 'pas su'}`); if (aRetirer.length) await deps.modifier(idFile(owner), deciderRetirer(aRetirer)); continue; }
    // La personne d'abord (1 par jour, 3 par semaine) : une personne qui attend ne coûte qu'une lecture par passage.
    // Une lecture ratée ⇒ rien ne part (et le passage s'arrête : le compteur est muet).
    const p = await deps.modifier(idFreq(owner), (d) => deciderPersonne(d, maintenant));
    if (!p) { compteurPasSu = true; att('compteur pas su'); continue; }
    if (!p.valeur || !p.valeur.ok) { att(`personne : ${p.valeur ? p.valeur.raison : 'pas su'}`); if (aRetirer.length) await deps.modifier(idFile(owner), deciderRetirer(aRetirer)); continue; }
    const rendrePersonne = () => deps.modifier(idFreq(owner), deciderRendrePersonne(maintenant));
    // Les registres d'origine (déjà parti ailleurs ⇒ retiré de la file, jamais deux fois).
    const reserves = [];
    for (const x of vivants) {
      if (!x.registre) { reserves.push(x); continue; }
      const r = await deps.reserverRegistre(owner, x.registre, maintenant);
      if (r && r.reserve) reserves.push(x);
      else if (r && r.raison === 'deja') aRetirer.push(x.cle);
      else att('registre pas confirmé');
    }
    const rendreRegistres = async () => { for (const x of reserves) if (x.registre) await deps.conclureRegistre(owner, x.registre, 'refuse', maintenant); };
    if (!reserves.length) { await rendrePersonne(); if (aRetirer.length) await deps.modifier(idFile(owner), deciderRetirer(aRetirer)); continue; }
    // Le jour (tout VRM). Muet ou atteint ⇒ rien ne part, tout est rendu.
    const b = await deps.modifier(idBudget(jour), (d) => deciderBudget(d, { maintenant, budget }));
    if (!b || !b.valeur || !b.valeur.ok) {
      if (!b) compteurPasSu = true; else budgetAtteint = true;
      att(b ? 'budget du jour' : 'compteur pas su');
      await rendrePersonne();
      await rendreRegistres();
      continue;
    }
    const sansRegistre = reserves.filter((x) => !x.registre).map((x) => x.cle);
    if (sansRegistre.length && !(await deps.modifier(idFile(owner), deciderTenter(sansRegistre, maintenant)))) {
      att('file pas confirmée');
      await rendrePersonne(); await rendreRegistres(); await deps.modifier(idBudget(jour), deciderRendreBudget);
      continue;
    }
    const desins = deps.desinscription(owner) || reserves[0].desinscription;
    const m = regrouper(reserves, { langue: adr.langue, desinscription: desins });
    let r;
    try {
      r = await deps.envoyer({ a: adr.email, sujet: m.sujet, texte: m.texte, html: m.html,
        entetes: { 'Auto-Submitted': 'auto-generated', 'List-Unsubscribe': `<${m.desinscription}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } });
    } catch (_) { r = { issue: 'incertain' }; }
    const issue = ['envoye', 'refuse', 'incertain'].includes(r && r.issue) ? r.issue : 'incertain';
    for (const x of reserves) if (x.registre) await deps.conclureRegistre(owner, x.registre, issue, maintenant);
    if (issue === 'refuse') {
      // Rien n'est parti : les deux compteurs sont rendus, la file reste.
      await rendrePersonne();
      await deps.modifier(idBudget(jour), deciderRendreBudget);
      if (sansRegistre.length) await deps.modifier(idFile(owner), deciderTenter(sansRegistre, null));
      att('smtp refusé');
      if (aRetirer.length) await deps.modifier(idFile(owner), deciderRetirer(aRetirer));
      continue;
    }
    await deps.modifier(idFile(owner), deciderRetirer([...aRetirer, ...reserves.map((x) => x.cle)]));
    envoyes++;
    if (reserves.length > 1) regroupes++;
  }
  return { fait: !compteurPasSu, envoyes, regroupes, perimes, desinscrits, budget: { jour, max: budget, atteint: budgetAtteint }, attente, files: files.length,
    ...(compteurPasSu ? { raison: 'compteur pas su' } : {}) };
}
