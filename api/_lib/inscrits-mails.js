// api/_lib/inscrits-mails.js
// ════════════════════════════════════════════════════════════════════════════
// « INSCRIT SANS ABONNEMENT » (1er déc., lot mails-neuf — Julien : « fais aussi pour ceux qui ont créé un
// compte mais pas pris d'abonnement »). Récit : docs/passation/2026-12-01-mails-neuf.md.
// ════════════════════════════════════════════════════════════════════════════
// CE QUI EXISTAIT (mesuré) : le cycle (cycle-mails.js) ne voit QUE les comptes qui ont une ligne `abonnements`
// (un essai démarré chez Stripe). L'essai fini sans paiement a déjà J0 / J+3 / J+10 (« dernier rappel ») —
// rien n'est ajouté pour eux. Un compte créé qui n'a JAMAIS démarré d'essai ne recevait RIEN.
//
// LA SÉRIE (jour = jours de Paris depuis la création du compte ; au plus UN e-mail par jour et par compte) :
//   ins-j1   jour 1–2    « Branche ton premier compte en 2 minutes »   seulement si AUCUN site relié (lu `false`)
//   ins-j3   jour 3–5    « Ce que VRM a trouvé pour toi »              seulement sur des chiffres SÛRS (`chiffresSurs`)
//   ins-j7   jour 7–10   « 3 jours offerts, sans engagement »          seulement si l'essai est encore OFFERT (lu `false`
//                                                                       dans `essais_gratuits` : jamais promis à tort)
//   ins-j14  jour 14–20  « Tes données t'attendent »                   seulement si un site EST relié (lu `true`)
//   (7 déc., fix-mails-cycle) « relié » = UN site, n'importe lequel (Vinted, Leboncoin, Vestiaire, eBay :
//   api/_lib/sites-relies.js) — un vendeur Leboncoin seul n'est plus « pas branché » (§2.11).
//   (7 déc.) ins-j3, ins-j7 et ins-j30 promettent l'essai (« Démarrer mon essai », « Voir les offres ») : ils ne partent
//   que si le paiement est OUVERT (`offreOuverte` : Stripe posé, mentions de l'éditeur remplies, prix `vrm_mensuel`
//   conforme aux CGV — les trois portes du checkout, api/compte.js) ; fermé ou pas su ⇒ rien.
//   ins-j30  jour 30–45  « Un dernier mot »                            puis plus rien
// Chaque condition « pas su » ⇒ rien. Une fenêtre passée ne se rattrape pas (jamais une rafale).
//
// ⚠️ JAMAIS À UN ABONNÉ : la liste des comptes qui ont UNE ligne `abonnements` (n'importe quel statut, essai,
//    payé, impayé, parti) est lue d'abord ; illisible ⇒ RIEN ne part. Puis la ligne de CE compte est relue juste
//    avant l'envoi (`aUnAbonnement`) : autre chose que « non » ⇒ rien.
// ⚠️ UNE SEULE FOIS : la clé `ins-jN:<owner>` est réservée dans le registre du cycle (`cycle_mails`, comparer-et-
//    échanger) AVANT l'envoi — `envoyerCycle` de cycle-mails.js, le même chemin que tout le cycle.
// ⚠️ DÉSINSCRIPTION EN UN CLIC : toutes facultatives — lien signé + `List-Unsubscribe` (le choix partagé
//    `relances_essai_choix`) ; désinscrit ou choix pas su ⇒ rien (`envoyerCycle`).
// ⚠️ AUCUN CHIFFRE INVENTÉ : le seul e-mail chiffré (ins-j3) porte les lignes de « Ta semaine » calculées par
//    les règles de l'app (`semaineDe`, injecté par le cron) ; `mailCycle` refuse un e-mail sans chiffres sûrs.
// ⚠️ À QUI JAMAIS : le propriétaire de l'installation (pas su ⇒ personne), une adresse non confirmée.
// ⚠️ ÉTEINT PAR DÉFAUT : le cron ne lance ce passage que si `RELANCES_INSCRITS=1` est posé sur Vercel.
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { envoyerCycle, depsReelles, ecartJours } from './cycle-mails.js';
import { chiffresSurs } from './bilan-semaine-mail.js';
import { proprietaires as proprietairesReels } from './relances-essai.js';
import { sitesRelies } from './sites-relies.js';
import { stripeApi, stripePret } from './stripe.js';
import { CLE_PRIX_PRO } from './plan-regle.js';
import { lireMentions, mentionsManquantes } from './mentions-legales.js';
import { paiementsOuverts } from './ouverture-paiements.js';   // (1er janv. 2027) l'interrupteur de la caisse

// Les étapes qui promettent l'essai ou les offres : elles exigent un paiement ouvert.
export const PROMETTENT_L_OFFRE = new Set(['ins-j3', 'ins-j7', 'ins-j30']);

export const SERIE = [
  { type: 'ins-j1', de: 1, a: 2 },
  { type: 'ins-j3', de: 3, a: 5 },
  { type: 'ins-j7', de: 7, a: 10 },
  { type: 'ins-j14', de: 14, a: 20 },
  { type: 'ins-j30', de: 30, a: 45 },
];
export const MAX_PAR_PASSAGE = 40;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SUPABASE_URL = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const SERVICE = () => process.env.SUPABASE_SERVICE_KEY || '';
const fait = (envois, cle) => { const x = envois && envois[cle]; return !!(x && ['envoye', 'incertain', 'en-cours'].includes(x.issue)); };
export const cleInscrit = (type, owner) => `${type}:${String(owner).toLowerCase()}`;

// ── LES DÉCISIONS (pures) ───────────────────────────────────────────────────
// L'étape dont la fenêtre contient l'âge du compte, si elle n'est pas déjà partie. null sinon.
export function candidatDuJour({ owner, creeLe, maintenant = Date.now(), envois = {} }) {
  const t = Date.parse(creeLe || '');
  if (!Number.isFinite(t) || t > maintenant) return null;
  const j = ecartJours(t, maintenant);
  const e = SERIE.find((x) => j >= x.de && j <= x.a);
  if (!e) return null;
  const cle = cleInscrit(e.type, owner);
  return fait(envois, cle) ? null : { type: e.type, cle, jour: j };
}
// La condition de l'étape, sur des faits LUS (true / false / null = pas su). Pas su ⇒ false.
// faits : { relie: true|false|null, essaiOffert: true|false|null, semaine: objet de « Ta semaine » | null,
//          offreOuverte: true|false|null (ins-j3/j7/j30) }
export function conditionRemplie(type, faits = {}) {
  if (PROMETTENT_L_OFFRE.has(type) && faits.offreOuverte !== true) return false;
  if (type === 'ins-j1') return faits.relie === false;
  if (type === 'ins-j3') return chiffresSurs(faits.semaine);
  if (type === 'ins-j7') return faits.essaiOffert === true;
  if (type === 'ins-j14') return faits.relie === true;
  if (type === 'ins-j30') return true;
  return false;
}

// ── LES LECTURES (clé de service ; undefined / null = pas su) ───────────────
async function lire(chemin) {
  if (!SERVICE()) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/${chemin}`, { headers: { ...sbCle(SERVICE()) } });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j : null;
  } catch (_) { return null; }
}
// Tous les comptes qui ont une ligne `abonnements`, quel que soit le statut. null = pas su.
export async function comptesAbonnes() {
  const s = new Set(); let apres = '';
  for (let n = 0; n < 100; n++) {
    const page = await lire(`abonnements?select=owner${apres ? `&owner=gt.${encodeURIComponent(apres)}` : ''}&order=owner.asc&limit=1000`);
    if (!page) return null;
    for (const l of page) if (l && l.owner) s.add(String(l.owner).toLowerCase());
    if (page.length < 1000) return s;
    apres = String(page[page.length - 1].owner || '');
    if (!apres) return null;
  }
  return null;
}
// Les comptes créés (Supabase Auth, page par page). null = pas su (jamais une demi-liste).
export async function comptesCrees() {
  if (!SERVICE()) return null;
  const out = [];
  for (let page = 1; page <= 100; page++) {
    try {
      const r = await fetchAvecDelai(`${SUPABASE_URL()}/auth/v1/admin/users?page=${page}&per_page=1000`, { headers: { ...sbCle(SERVICE()) } });
      if (!r.ok) return null;
      const j = await r.json();
      const users = j && Array.isArray(j.users) ? j.users : null;
      if (!users) return null;
      for (const u of users) out.push({ id: String((u && u.id) || '').toLowerCase(), creeLe: (u && u.created_at) || null });
      if (users.length < 1000) return out;
    } catch (_) { return null; }
  }
  return null;
}
// La ligne de CE compte, relue juste avant l'envoi : true (il en a une) · false (aucune) · undefined (pas su).
async function aUnAbonnementReel(owner) {
  const r = await lire(`abonnements?owner=eq.${encodeURIComponent(owner)}&select=owner&limit=1`);
  return r ? r.length > 0 : undefined;
}
// Un site relié, n'importe lequel (api/_lib/sites-relies.js) : true · false · null (pas su).
async function relieReel(owner) {
  return (await sitesRelies(owner)).un;
}
// Le paiement est-il ouvert ? Les MÊMES portes que le checkout (api/compte.js) : Stripe posé, mentions de l'éditeur
// complètes, prix de « Tout VRM » conforme aux CGV (`prixConforme` du serveur, importé au besoin). true · false · null.
// (23 déc., train app 6) Le MÊME prix que le paiement (api/compte.js `lirePrixPro`) : `STRIPE_PRIX_PRO` (identifiant `price_…` ou clé)
// sinon `vrm_toutes_mensuel`. L'ancienne variable `STRIPE_PRICE_LOOKUP` (prix à 15 € / 20 €, archivés) n'est plus lue : posée en
// production, elle faisait dire « offre fermée » aux e-mails d'inscription alors que le paiement est ouvert (audit-inscrits-mails).
export async function offreOuverteReelle() {
  if (!paiementsOuverts()) return false;   // (1er janv. 2027) caisse fermée : aucun e-mail ne promet l'essai ni les offres
  try {
    if (!stripePret()) return false;
    const manque = mentionsManquantes(await lireMentions());
    if (manque === null) return null;
    if (manque.length) return false;
    const cle = String(process.env.STRIPE_PRIX_PRO || '').trim() || CLE_PRIX_PRO;
    const r = /^price_/.test(cle) ? await stripeApi('GET', `prices/${encodeURIComponent(cle)}`) : await stripeApi('GET', 'prices', { 'lookup_keys[]': cle, active: 'true', limit: 1 });
    if (!r || !r.ok) return null;
    const p = r.data && Array.isArray(r.data.data) ? r.data.data[0] : (r.data && r.data.id ? r.data : null);
    if (!p || !p.id || p.active === false || (!/^price_/.test(cle) && p.lookup_key !== cle)) return false;
    const { prixConforme } = await import('../compte.js');
    return prixConforme({ centimes: Number.isInteger(p.unit_amount) ? p.unit_amount : null, devise: p.currency, intervalle: p.recurring && p.recurring.interval,
      nIntervalles: p.recurring && p.recurring.interval_count != null ? Number(p.recurring.interval_count) : null });
  } catch (_) { return null; }
}
// L'essai est-il encore offert ? La même règle que api/compte.js (`essaiDejaUtilise`) : par l'e-mail ET par
// chaque compte Vinted relié. true = offert · false = déjà consommé · null = pas su.
async function essaiOffertReel(owner, email) {
  const v = await lire(`vinted_accounts?owner=eq.${encodeURIComponent(owner)}&select=vinted_user_id`);
  const mail = String(email || '').trim().toLowerCase();
  if (!v || !mail) return null;
  const cles = ['email:' + mail, ...v.map((x) => x && x.vinted_user_id).filter(Boolean).map((x) => 'vinted:' + String(x))];
  const r = await lire(`essais_gratuits?cle=in.(${cles.map((c) => '%22' + encodeURIComponent(c) + '%22').join(',')})&select=cle&limit=1`);
  return r ? r.length === 0 : null;
}

// ── LE PASSAGE DU MATIN (api/ship-reminders.js, si RELANCES_INSCRITS=1) ─────
export async function passageInscrits({ maintenant = Date.now(), env = process.env, deps = depsReelles(env), proprio,
  abonnes = comptesAbonnes, crees = comptesCrees, aUnAbonnement = aUnAbonnementReel, relie = relieReel,
  essaiOffert = essaiOffertReel, offreOuverte = offreOuverteReelle, semaineDe = async () => null, jusqua = Infinity, horloge = Date.now } = {}) {
  if (!deps.cfg.pret) return { pret: false, manque: deps.cfg.manque, envoyes: 0 };
  const p = proprio === undefined ? await proprietairesReels() : proprio;
  if (!p) return { pret: true, envoyes: 0, arret: 'proprietaire pas su' };
  const ab = await abonnes();
  if (!ab) return { pret: true, envoyes: 0, arret: 'abonnés pas sus' };
  const comptes = await crees();
  if (!comptes) return { pret: true, envoyes: 0, arret: 'comptes pas sus' };
  const ignores = {}; const ign = (r) => { ignores[r] = (ignores[r] || 0) + 1; };
  const issues = {}; let envoyes = 0;
  let offre;                                   // lue une fois par passage, au premier besoin
  for (const c of comptes) {
    if (envoyes >= MAX_PAR_PASSAGE) { ign('plafond'); continue; }
    if (horloge() >= jusqua) { ign('temps'); continue; }
    const owner = c.id;
    if (!UUID.test(owner)) { ign('identifiant'); continue; }
    if (p.has(owner)) { ign('proprietaire'); continue; }
    if (ab.has(owner)) { ign('abonné'); continue; }
    const pre = candidatDuJour({ owner, creeLe: c.creeLe, maintenant });
    if (!pre) { ign('rien aujourd’hui'); continue; }
    const envois = await deps.lireEnvois(owner);
    if (envois === undefined) { ign('registre pas su'); continue; }
    const etape = candidatDuJour({ owner, creeLe: c.creeLe, maintenant, envois });
    if (!etape) { ign('déjà envoyé'); continue; }
    // (23 déc., lancement) La bienvenue J+0 (« branchez l'extension », bienvenue-mails.js) est déjà partie : pas le même geste deux fois.
    if (etape.type === 'ins-j1' && fait(envois, `bvn-j0:${owner}`)) { ign('bienvenue déjà partie'); continue; }
    // Les faits de CETTE étape seulement (aucune lecture inutile).
    const faits = {};
    if (etape.type === 'ins-j1' || etape.type === 'ins-j14') faits.relie = await relie(owner);
    if (etape.type === 'ins-j7') {
      const adr = await deps.adresse(owner);
      faits.essaiOffert = adr && adr.etat === 'ok' ? await essaiOffert(owner, adr.email) : null;
    }
    if (PROMETTENT_L_OFFRE.has(etape.type)) { if (offre === undefined) offre = await offreOuverte(); faits.offreOuverte = offre; }
    if (etape.type === 'ins-j3' && faits.offreOuverte === true) faits.semaine = await semaineDe(owner, Date.parse(c.creeLe), maintenant).catch(() => null);
    if (!conditionRemplie(etape.type, faits)) { ign(`condition ${etape.type}`); continue; }
    if ((await aUnAbonnement(owner)) !== false) { ign('abonnement relu (oui ou pas su)'); continue; }
    const issue = await envoyerCycle({ owner, type: etape.type, cle: etape.cle, vars: etape.type === 'ins-j3' ? { semaine: faits.semaine } : {}, maintenant, deps });
    issues[etape.type] = issues[etape.type] || {};
    issues[etape.type][issue] = (issues[etape.type][issue] || 0) + 1;
    if (issue === 'envoye') envoyes++;
  }
  return { pret: true, envoyes, lus: comptes.length, issues, ignores };
}
