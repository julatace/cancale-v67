// api/_lib/bienvenue-mails.js
// ════════════════════════════════════════════════════════════════════════════
// LES E-MAILS DE BIENVENUE (23 déc., lancement — validé par Julien) : dans la langue du compte, depuis le cycle des e-mails
// (api/_lib/cycle-mails.js `envoyerCycle` : même registre `cycle_mails`, même réservation avant l'envoi, même lien de
// désinscription signé + `List-Unsubscribe`, même envoi SMTP), lancés par le passage du matin (api/ship-reminders.js) :
//   bvn-j0  jour 0–1   « Bienvenue : branchez l'extension »     seulement si AUCUNE extension n'est reliée à ce compte
//                                                               (aucune fiche `ext_appareil_*` : lu `false`)
//   bvn-j2  la veille de la fin de l'essai de 3 jours            seulement si un essai sans carte (`essais_sans_carte`) finit
//                                                               DEMAIN (jour de Paris) et que le compte n'a aucun abonnement
//                                                               vivant (lu `false`)
//   bvn-j2r la même veille, pour un ABONNÉ 9,99 € (Essentiel) en essai d'une offre plus haute : « demain, vous revenez à votre
//           offre à 9,99 € ; pour tout garder, passez à 19,99 € » — JAMAIS « choisissez une offre » (il paie déjà).
//           Un abonné à une autre offre, ou « pas su » ⇒ rien. Une seule des deux part (clé commune `bvn-j2:`).
//   bvn-j7  jour 7–9   « Ce que VRM a fait pour vous »          seulement sur des chiffres SÛRS (`chiffresSurs` : les lignes
//                                                               de « Ta semaine », calculées par les règles de l'app) ; SANS
//                                                               montant (vendu, bénéfice) sous l'offre à 19,99 € (Gratuit,
//                                                               9,99 €, pas su) : les totaux d'argent sont à partir de 19,99 €
// Chaque étape : UNE fois par compte (clé `bvn-jN:<owner>`), une fenêtre passée ne se rattrape pas, « pas su » ⇒ rien.
// Jamais au propriétaire de l'installation, jamais à une adresse non confirmée (envoyerCycle).
// `bvn-j0` parti ⇒ `ins-j1` (« branchez votre première plateforme », même geste) ne part pas (inscrits-mails.js).
// ALLUMÉ par défaut (sa décision du 23 déc.) ; `BIENVENUE_MAILS=0` sur Vercel l'éteint.
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { envoyerCycle, depsReelles, ecartJours } from './cycle-mails.js';
import { chiffresSurs } from './bilan-semaine-mail.js';
import { proprietaires as proprietairesReels } from './relances-essai.js';
import { comptesCrees } from './inscrits-mails.js';

export const SERIE_BIENVENUE = [
  { type: 'bvn-j0', de: 0, a: 1 },
  { type: 'bvn-j7', de: 7, a: 9 },
];
export const MAX_PAR_PASSAGE = 60;
// Les offres qui comprennent les totaux d'argent (api/_lib/plan-regle.js : « Tout VRM » 19,99 €, 24,99 €, l'ancien solo).
export const OFFRES_AVEC_MONTANTS = new Set(['pro', 'illimite', 'solo']);
const STATUTS_VIVANTS = new Set(['active', 'trialing', 'past_due']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SUPABASE_URL = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const SERVICE = () => process.env.SUPABASE_SERVICE_KEY || '';
const fait = (envois, cle) => { const x = envois && envois[cle]; return !!(x && ['envoye', 'incertain', 'en-cours'].includes(x.issue)); };
export const cleBienvenue = (type, owner) => `${type}:${String(owner).toLowerCase()}`;
export const bienvenueAllume = (env = process.env) => String(env.BIENVENUE_MAILS || '') !== '0';

// ── LES DÉCISIONS (pures) ───────────────────────────────────────────────────
// L'étape d'âge (j0 ou j7) dont la fenêtre contient l'âge du compte, pas encore partie. null sinon.
export function etapeAge({ owner, creeLe, maintenant = Date.now(), envois = {} }) {
  const t = Date.parse(creeLe || '');
  if (!Number.isFinite(t) || t > maintenant) return null;
  const j = ecartJours(t, maintenant);
  const e = SERIE_BIENVENUE.find((x) => j >= x.de && j <= x.a);
  if (!e) return null;
  const cle = cleBienvenue(e.type, owner);
  return fait(envois, cle) ? null : { type: e.type, cle, jour: j };
}
// La veille de la fin d'un essai sans carte : `fin` (ISO) tombe DEMAIN (jour de Paris). null sinon.
export function etapeVeilleEssai({ owner, essai, maintenant = Date.now(), envois = {} }) {
  const fin = Date.parse((essai && essai.fin) || '');
  if (!Number.isFinite(fin) || fin <= maintenant) return null;
  if (ecartJours(maintenant, fin) !== 1) return null;
  const cle = cleBienvenue('bvn-j2', owner);
  return fait(envois, cle) ? null : { type: 'bvn-j2', cle };
}
// Sans montant sauf si l'offre LUE comprend les totaux d'argent (pas su ⇒ sans montant : jamais un total montré à tort).
export const sansMontants = (plan) => !OFFRES_AVEC_MONTANTS.has(String(plan || ''));
// faits : { extension: true|false|null, abonne: true|false|null, semaine }
export function conditionBienvenue(type, faits = {}) {
  if (type === 'bvn-j0') return faits.extension === false;
  if (type === 'bvn-j2') return faits.abonne === false;
  if (type === 'bvn-j2r') return faits.abonne === true && faits.plan === 'extension' && ['pro', 'illimite', 'solo'].includes(faits.essai);
  if (type === 'bvn-j7') return chiffresSurs(faits.semaine);
  return false;
}

// ── LES LECTURES (clé de service ; null = pas su) ───────────────────────────
async function lire(chemin) {
  if (!SERVICE()) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/${chemin}`, { headers: { ...sbCle(SERVICE()) } });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j : null;
  } catch (_) { return null; }
}
// Une extension reliée à ce compte : une fiche de navigateur (`ext_appareil_*`, écrite par l'extension connectée).
async function extensionReliee(owner) {
  const r = await lire(`app_data?owner=eq.${encodeURIComponent(owner)}&id=like.ext_appareil_*&select=id&limit=1`);
  return r ? r.length > 0 : null;
}
// Son abonnement (la ligne rangée par le webhook) : { abonne, plan } ; null = pas su.
async function abonnementDe(owner) {
  const r = await lire(`abonnements?owner=eq.${encodeURIComponent(owner)}&select=statut,plan&limit=1`);
  if (!r) return null;
  const l = r[0];
  return { abonne: !!(l && STATUTS_VIVANTS.has(String(l.statut || ''))), plan: l && STATUTS_VIVANTS.has(String(l.statut || '')) ? String(l.plan || '') : 'gratuit' };
}
// Les essais sans carte qui finissent dans les 2 jours (une lecture par passage). null = pas su.
async function essaisQuiFinissent(maintenant) {
  const de = new Date(maintenant).toISOString(), a = new Date(maintenant + 2.5 * 864e5).toISOString();
  return lire(`essais_sans_carte?fin=gt.${encodeURIComponent(de)}&fin=lt.${encodeURIComponent(a)}&select=owner,plan,fin&limit=1000`);
}

// ── LE PASSAGE DU MATIN (api/ship-reminders.js) ─────────────────────────────
export async function passageBienvenue({ maintenant = Date.now(), env = process.env, deps = depsReelles(env), proprio,
  crees = comptesCrees, extension = extensionReliee, abonnement = abonnementDe, essais = essaisQuiFinissent,
  semaineDe = async () => null, jusqua = Infinity, horloge = Date.now } = {}) {
  if (!bienvenueAllume(env)) return { allume: false, envoyes: 0 };
  if (!deps.cfg.pret) return { pret: false, manque: deps.cfg.manque, envoyes: 0 };
  const p = proprio === undefined ? await proprietairesReels() : proprio;
  if (!p) return { pret: true, envoyes: 0, arret: 'proprietaire pas su' };
  const comptes = await crees();
  if (!comptes) return { pret: true, envoyes: 0, arret: 'comptes pas sus' };
  const fins = await essais(maintenant);   // null : la veille d'essai ne part pas aujourd'hui (dit dans `ignores`)
  const essaiDe = new Map((fins || []).map((e) => [String(e.owner || '').toLowerCase(), e]));
  const ignores = {}; const ign = (r) => { ignores[r] = (ignores[r] || 0) + 1; };
  if (!fins) ign('essais pas sus');
  const issues = {}; let envoyes = 0, enFile = 0;
  for (const c of comptes) {
    if (envoyes >= MAX_PAR_PASSAGE) { ign('plafond'); continue; }
    if (horloge() >= jusqua) { ign('temps'); continue; }
    const owner = c.id;
    if (!UUID.test(owner)) { ign('identifiant'); continue; }
    if (p.has(owner)) { ign('proprietaire'); continue; }
    const essai = essaiDe.get(owner);
    const pre = etapeVeilleEssai({ owner, essai, maintenant }) || etapeAge({ owner, creeLe: c.creeLe, maintenant });
    if (!pre) { ign('rien aujourd’hui'); continue; }
    const envois = await deps.lireEnvois(owner);
    if (envois === undefined) { ign('registre pas su'); continue; }
    const etape = etapeVeilleEssai({ owner, essai, maintenant, envois }) || etapeAge({ owner, creeLe: c.creeLe, maintenant, envois });
    if (!etape) { ign('déjà envoyé'); continue; }
    const faits = {}; const vars = {};
    if (etape.type === 'bvn-j0') faits.extension = await extension(owner);
    if (etape.type === 'bvn-j2') {
      const a = await abonnement(owner); faits.abonne = a ? a.abonne : null;
      // (23 déc.) Déjà abonné : la variante « vous revenez à 9,99 € » (même clé : une seule part), jamais « choisissez une offre ».
      if (a && a.abonne === true) { etape.type = 'bvn-j2r'; faits.plan = a.plan; faits.essai = essai && String(essai.plan || ''); }
    }
    if (etape.type === 'bvn-j7') {
      faits.semaine = await semaineDe(owner, maintenant - 7 * 864e5, maintenant).catch(() => null);
      const a = await abonnement(owner);
      vars.semaine = faits.semaine; vars.sansMontants = sansMontants(a ? a.plan : null);
    }
    if (!conditionBienvenue(etape.type, faits)) { ign(`condition ${etape.type}`); continue; }
    // (24 déc., mails-lissage) Toutes les étapes de la bienvenue sont NON VITALES : envoyerCycle les met en FILE (passage
    // `groupe`, budget du jour, 1 par jour et par personne). La veille de fin d'essai n'a plus de sens après la fin : `jusqua`.
    const finEssai = /^bvn-j2/.test(etape.type) && essai ? Date.parse(essai.fin) : NaN;
    const issue = await envoyerCycle({ owner, type: etape.type, cle: etape.cle, vars, maintenant, deps, jusqua: Number.isFinite(finEssai) ? finEssai : null });
    issues[etape.type] = issues[etape.type] || {};
    issues[etape.type][issue] = (issues[etape.type][issue] || 0) + 1;
    if (issue === 'envoye') envoyes++;
    if (issue === 'en-file') enFile++;
  }
  return { pret: true, envoyes, enFile, lus: comptes.length, issues, ignores };
}
