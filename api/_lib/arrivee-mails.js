// api/_lib/arrivee-mails.js
// ════════════════════════════════════════════════════════════════════════════
// LES E-MAILS DEMANDÉS (24 déc., lot arrivee-client — validés par Julien), lancés par le passage du matin
// (api/ship-reminders.js), envoyés par le cycle (api/_lib/cycle-mails.js `envoyerCycle` : registre `cycle_mails`,
// réservation avant l'envoi, `List-Unsubscribe` en un clic, la limite par personne quand le lot mails-lissage la pose) :
//   ouvert-site  (78) « Leboncoin / Vestiaire est ouvert » : UN e-mail, le jour où le site entre dans
//                PLATEFORMES_POUR_TOUS (api/_lib/plateformes-ouvertes.js), à qui l'a demandé (`attente[site]`).
//                Clé `ouvert:<site>:<owner>` : jamais deux fois. Le site encore fermé ⇒ rien.
//   lettre-mois  (97) la lettre des nouveautés du mois PASSÉ, du 1er au 7 du mois (jours de Paris), à qui l'a ALLUMÉE
//                (opt-in : `lettre === true`, case décochée par défaut). Les lignes PUBLIQUES de « Quoi de neuf »
//                (src/nouveautesPubliques.js `lignePublique`), dans SA langue (hors français : seulement celles qui ont leur
//                traduction, jamais du français ailleurs). Aucune nouveauté ce mois-là ⇒ aucun e-mail. Clé `lettre:<AAAA-MM>:<owner>`.
// Jamais au propriétaire de l'installation, jamais à une adresse non confirmée (envoyerCycle). Pas su ⇒ rien.
// ALLUMÉ par défaut ; `NOUVELLES_MAILS=0` sur Vercel l'éteint.
import { envoyerCycle, depsReelles } from './cycle-mails.js';
import { proprietaires as proprietairesReels } from './relances-essai.js';
import { listerLignesLettre, lireChoixLettre, SITES_ATTENTE } from './lettre-choix.js';
import { PLATEFORMES_POUR_TOUS } from './plateformes-ouvertes.js';
import { NOUVEAUTES } from '../../src/nouveautes.js';
import { TRADUCTIONS_NOUVEAUTES } from '../../src/nouveautesLangues.js';
import { lignePublique } from '../../src/nouveautesPubliques.js';
import { tm, langueMail } from './mail-textes.js';

export const MAX_PAR_PASSAGE = 80;
export const JOURS_LETTRE = 7;           // du 1er au 7 du mois (un matin raté, une limite par personne : il reste des jours)
export const LETTRE_MAX_LIGNES = 6;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fait = (envois, cle) => { const x = envois && envois[cle]; return !!(x && ['envoye', 'incertain', 'en-cours'].includes(x.issue)); };
export const nouvellesAllumees = (env = process.env) => String(env.NOUVELLES_MAILS || '') !== '0';

// ── LES DÉCISIONS (pures) ───────────────────────────────────────────────────
const partiesParis = (t) => { const [a, m, j] = new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }).split('-').map(Number); return { a, m, j }; };
// Le mois dont on parle aujourd'hui (le mois PASSÉ), ou null hors de la fenêtre. { cle: 'AAAA-MM', ms: milieu du mois }.
export function moisDeLaLettre(maintenant = Date.now()) {
  const { a, m, j } = partiesParis(maintenant);
  if (j < 1 || j > JOURS_LETTRE) return null;
  const am = m === 1 ? a - 1 : a, mm = m === 1 ? 12 : m - 1;
  const cle = `${am}-${String(mm).padStart(2, '0')}`;
  return { cle, ms: Date.parse(`${cle}-15T12:00:00Z`) };
}
// Les lignes de la lettre, dans la langue : « Titre — phrase », du plus récent au plus ancien, un titre une fois.
export function lignesLettre(mois, langue = 'fr', nouveautes = NOUVEAUTES, traductions = TRADUCTIONS_NOUVEAUTES) {
  const out = [], vus = new Set();
  for (const n of Array.isArray(nouveautes) ? nouveautes : []) {
    const l = lignePublique(n);
    if (!l || !String(l.date).startsWith(`${mois}-`)) continue;
    let titre = l.titre, phrase = l.phrase;
    if (langue !== 'fr') {
      const t = traductions && traductions[l.id] && traductions[l.id][langue];
      if (!Array.isArray(t) || !t[0]) continue;      // jamais du français dans une autre langue
      [titre, phrase] = [String(t[0]), String(t[1] || '')];
    }
    const k = titre.toLowerCase();
    if (vus.has(k)) continue;
    vus.add(k);
    out.push(phrase ? `${titre} — ${phrase}` : titre);
  }
  return out;
}
// Ce qu'une ligne de choix demande aujourd'hui : [{ type, cle, vars }].
export function aEnvoyer({ owner, choix, envois = {}, maintenant = Date.now(), ouvertes = PLATEFORMES_POUR_TOUS }) {
  const c = lireChoixLettre(choix);
  const out = [];
  for (const site of SITES_ATTENTE) {
    if (!c.attente[site] || !ouvertes.includes(site)) continue;
    const cle = `ouvert:${site}:${String(owner).toLowerCase()}`;
    if (!fait(envois, cle)) out.push({ type: 'ouvert-site', cle, vars: { site } });
  }
  const mois = c.lettre ? moisDeLaLettre(maintenant) : null;
  if (mois) {
    const cle = `lettre:${mois.cle}:${String(owner).toLowerCase()}`;
    if (!fait(envois, cle)) out.push({ type: 'lettre-mois', cle, vars: { mois: mois.ms, moisCle: mois.cle } });
  }
  return out;
}

// ── LE PASSAGE DU MATIN ─────────────────────────────────────────────────────
export async function passageNouvelles({ maintenant = Date.now(), env = process.env, deps = depsReelles(env), proprio,
  lignes = listerLignesLettre, langueDe = null, ouvertes = PLATEFORMES_POUR_TOUS, jusqua = Infinity, horloge = Date.now } = {}) {
  if (!nouvellesAllumees(env)) return { allume: false, envoyes: 0 };
  if (!deps.cfg.pret) return { pret: false, manque: deps.cfg.manque, envoyes: 0 };
  const p = proprio === undefined ? await proprietairesReels() : proprio;
  if (!p) return { pret: true, envoyes: 0, arret: 'proprietaire pas su' };
  const liste = await lignes();
  if (!liste) return { pret: true, envoyes: 0, arret: 'choix pas sus' };
  const ignores = {}; const ign = (r) => { ignores[r] = (ignores[r] || 0) + 1; };
  const issues = {}; let envoyes = 0;
  for (const l of liste) {
    const owner = String((l && l.owner) || '').toLowerCase();
    if (!UUID.test(owner)) { ign('identifiant'); continue; }
    if (p.has(owner)) { ign('proprietaire'); continue; }
    if (!aEnvoyer({ owner, choix: l.data, maintenant, ouvertes }).length) { ign('rien aujourd’hui'); continue; }
    const envois = await deps.lireEnvois(owner);
    if (envois === undefined) { ign('registre pas su'); continue; }
    for (const e of aEnvoyer({ owner, choix: l.data, envois, maintenant, ouvertes })) {
      if (envoyes >= MAX_PAR_PASSAGE) { ign('plafond'); break; }
      if (horloge() >= jusqua) { ign('temps'); break; }
      const vars = { ...e.vars };
      if (e.type === 'lettre-mois') {
        // La langue du compte d'abord (celle de l'e-mail) : les lignes sont faites dans cette langue.
        const adr = langueDe ? await langueDe(owner) : await deps.adresse(owner).catch(() => null);
        const langue = adr && adr.langue ? String(adr.langue) : 'fr';
        const toutes = lignesLettre(e.vars.moisCle, langueMail(langue));
        if (!toutes.length) { ign('aucune nouveauté'); continue; }
        vars.liste = toutes.slice(0, LETTRE_MAX_LIGNES);
        if (toutes.length > LETTRE_MAX_LIGNES) vars.liste.push(tm(langueMail(langue), 'lm.autres', { n: toutes.length - LETTRE_MAX_LIGNES }));
      }
      const issue = await envoyerCycle({ owner, type: e.type, cle: e.cle, vars, maintenant, deps });
      issues[e.type] = issues[e.type] || {};
      issues[e.type][issue] = (issues[e.type][issue] || 0) + 1;
      if (issue === 'envoye') envoyes++;
    }
  }
  return { pret: true, envoyes, lus: liste.length, issues, ignores };
}
