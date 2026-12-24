// api/_lib/bilan-semaine-mail.js
// ════════════════════════════════════════════════════════════════════════════
// « TA SEMAINE » PAR E-MAIL, CHAQUE LUNDI MATIN (1er déc., lot mails-cycle — demande validée par Julien :
// « ventes, bénéfice, colis à envoyer / à retirer, un bouton vers l'app ; mêmes règles de chiffres que les
// écrans, désinscription en un clic, réglage dans Paramètres, jamais envoyé à un compte sans données »).
// ════════════════════════════════════════════════════════════════════════════
// Ce qui existait : le bilan de la semaine en NOTIFICATION (api/ship-reminders.js `bilanDeLaSemaine`, le
// dimanche soir, rattrapage lundi) et le bilan du MOIS par e-mail (api/_lib/bilan-mois.js). Cet e-mail les
// RÉUTILISE, sans une seconde règle :
//   · ventes et vendu = `calculerBilan` (api/_lib/bilan-semaine.js), le miroir EXACT de `ventesFaites` de l'app
//     (api/_lib/ventes-regle.js, refabriqué par `audit-bilan-semaine.cjs --recopie`) ; un total partiel se dit
//     « au moins » et nomme le manque ;
//   · bénéfice brut = la publication de l'écran Ventes (`vrm_benefice_jours`) cumulée par `beneficeDesJours`
//     (api/_lib/benefice-regle.js, recopié de l'app) : le brut connu ET sa couverture (« sur 4 ventes de 6 ») —
//     ⚠️ jamais « au moins » devant un bénéfice (src/beneficeNoms.js, 13 nov. : une vente au prix d'achat
//     inconnu peut être à perte, ce n'est pas un plancher) ;
//   · colis à envoyer = la règle du widget et de Colis (le cron passe `colisAExpedier`, la même que la
//     notification) ; colis à retirer = la publication de l'app (`vrm_colis_retirer`, `colisDuResume`) ;
//   · « pas su » ⇒ « — », jamais un 0 inventé.
// QUAND : le passage du matin (05:00 UTC, 6 h ou 7 h à Paris) du LUNDI, rattrapage le mardi ; la clé est le
// lundi de la semaine écoulée (`bilan_semaine_mail_envois`), RÉSERVÉE avant l'envoi — jamais deux fois.
// LE DÉFAUT : la même règle que le bilan du mois (`choixEffectif`) — allumé si l'envoi est configuré, tant
// qu'il n'a rien choisi ; son choix (Paramètres → Notifications, ou le lien signé de l'e-mail) gagne toujours.
// JAMAIS : à un compte sans compte relié, ni une semaine où il n'y a RIEN à dire (0 vente, 0 colis).
import crypto from 'node:crypto';
import { calculerBilan, semainePassee, aucuneSourceDeVente } from './bilan-semaine.js';
import { beneficeDesJours } from './benefice-regle.js';
import { choixEffectif, colisDuResume } from './bilan-mois.js';
import { gabaritMail } from './mail-gabarit.js';
import { tm, tmN, langueMail, eurosMail, dateMail } from './mail-textes.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { DESTINATIONS } from './lien-notif.js';
// (7 déc.) Le garde-fou : « — » pour les ventes à côté d'une activité prouvée ne part jamais (api/_lib/bilan-coherence.js).
import { incoherenceVentes, raisonRetenue } from './bilan-coherence.js';

export const SITE = 'https://vrm.center';
export const ID_CHOIX = 'bilan_semaine_mail_choix';
export const ID_ENVOIS = 'bilan_semaine_mail_envois';
export const JOUR_MAX = 2;                                  // lundi, rattrapage mardi
// Le bouton ouvre l'écran « Ma semaine » de l'app sur CETTE semaine (le contrat des notifications, lien-notif.js).
export const lienMaSemaine = (lundi) => SITE + DESTINATIONS.semaine({ lundi });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const URL_BASE = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';

// ── LE BÉNÉFICE DE LA SEMAINE (la publication de Ventes, la règle de l'app) ──
export function beneficeDeLaSemaine(pub, sem) {
  if (!pub || typeof pub !== 'object' || !pub.jours || typeof pub.jours !== 'object') return { etat: 'pas-su', pasPublie: true };
  const [y1, m1, d1] = sem.lundi.split('-').map(Number);
  const r = beneficeDesJours(pub.jours, new Date(y1, m1 - 1, d1), new Date(y1, m1 - 1, d1 + 7));
  if (!r.n || !r.nCout) return { etat: 'pas-su', n: r.n || 0 };
  return { etat: r.nCout < r.n ? 'partiel' : 'su', brut: Math.round(r.brut * 100) / 100, n: r.n, nCout: r.nCout };
}

// ── LE CALCUL (pur) ─────────────────────────────────────────────────────────
// d : les lectures du bilan (`lireDonneesBilan`) ; colis : { n, auMoins } (la règle de Colis) ou null ; main : projeté.
export function calculerSemaine({ d, pub, main, colis = null, sem, maintenant = Date.now(), relecture = null }) {
  const b = calculerBilan({ ...d, debut: sem.debut, fin: sem.fin, seuilCapture: sem.fin, maintenant });
  return {
    lundi: sem.lundi, dimanche: sem.dimanche,
    vendu: b.vendu,
    benefice: beneficeDeLaSemaine(pub, sem),
    aEnvoyer: colis && Number.isInteger(colis.n) ? { etat: colis.auMoins ? 'partiel' : 'su', n: colis.n } : { etat: 'pas-su' },
    aRetirer: colisDuResume(main, maintenant, relecture),   // (7 déc.) relue comme le widget
  };
}
// Rien à dire : aucune vente lue (ni partielle) ET aucun colis, à envoyer comme à retirer.
export function semaineVide(s) {
  const zero = (x) => x && x.etat !== 'pas-su' && Number(x.n) === 0;
  const pasSu = (x) => !x || x.etat === 'pas-su';
  if (pasSu(s.vendu) && pasSu(s.aEnvoyer) && pasSu(s.aRetirer)) return true;     // rien lu : rien à envoyer
  return (zero(s.vendu) || pasSu(s.vendu)) && (zero(s.aEnvoyer) || pasSu(s.aEnvoyer)) && (zero(s.aRetirer) || pasSu(s.aRetirer));
}

// ── LE TEXTE ────────────────────────────────────────────────────────────────
// Les lignes de chiffres (partagées avec l'e-mail « pendant ton absence » de l'essai, api/_lib/cycle-mails.js).
// (23 déc., lancement) `sansMontants` : les rangées en euros (vendu, bénéfice) retirées — l'e-mail de bienvenue d'un compte sous
// l'offre à 19,99 € (les totaux d'argent sont à partir de 19,99 €).
export function lignesSemaine(s, langue = 'fr', { sansMontants = false } = {}) {
  const l = lignesSemaineToutes(s, langue);
  return sansMontants ? [l[0], l[3], l[4]] : l;
}
function lignesSemaineToutes(s, langue = 'fr') {
  const L = langueMail(langue), T = (k, v) => tm(L, k, v);
  const eur = (x) => eurosMail(x, L);
  const auMoins = (x) => T('c.auMoins', { x });
  const v = s.vendu, be = s.benefice;
  const val = (x, f) => (!x || x.etat === 'pas-su' ? '—' : x.etat === 'partiel' ? (Number(f.n) > 0 ? auMoins(f.txt) : '—') : f.txt);
  return [
    [T('sem.ventes'), val(v, { n: v && v.n, txt: String(v && v.n) }), noteVentes(v, L)],
    [T('sem.vendu'), val(v, { n: v && v.eur, txt: eur(v && v.eur) }), ''],
    [T('sem.benefice'), be.etat === 'pas-su' ? '—' : eur(be.brut),
      be.etat === 'partiel' ? tmN(L, 'sem.couverture', be.nCout, { k: be.nCout, n: be.n }) : be.etat === 'su' ? T('sem.formule') : noteBenefice(be, v, L)],
    [T('sem.aEnvoyer'), val(s.aEnvoyer, { n: s.aEnvoyer.n, txt: String(s.aEnvoyer.n) }), ''],
    [T('sem.aRetirer'), val(s.aRetirer, { n: s.aRetirer && s.aRetirer.n, txt: String(s.aRetirer && s.aRetirer.n) }), ''],
  ];
}
// (7 déc., e-mail du 7 déc. : « — » sans un mot dessous) UN « — » OU UN « AU MOINS » DIT TOUJOURS POURQUOI, sur sa rangée :
// les comptes dont la liste des ventes n'est pas relue (leur nom, la date de leur dernière lecture), sinon « données
// incomplètes » ; le geste est écrit sous l'écran (`sem.gesteRelire`). Le bénéfice « — » dit lui aussi pourquoi.
export function noteVentes(v, langue = 'fr') {
  const L = langueMail(langue);
  if (!v) return tm(L, 'sem.pasSu');
  if (v.etat === 'pas-su') return tm(L, 'sem.pasSu');
  if (v.etat !== 'partiel') return '';
  const cs = Array.isArray(v.comptesPasRelus) ? v.comptesPasRelus : [];
  if (!cs.length) return tm(L, 'sem.incomplet');
  const nom = (c) => (Number.isFinite(c.cap) && c.cap > 0 ? `${c.nom} (${dateMail(c.cap, L, { day: 'numeric', month: 'short' })})` : c.nom);
  const liste = cs.slice(0, 3).map(nom).join(', ') + (cs.length > 3 ? ` +${cs.length - 3}` : '');
  return tm(L, 'sem.pasRelus', { comptes: liste });
}
export function noteBenefice(be, v, langue = 'fr') {
  const L = langueMail(langue);
  if (!be || be.etat !== 'pas-su') return '';
  if (Number(be.n) > 0) return tmN(L, 'sem.sansCout', be.n);
  // Aucune publication de l'écran Ventes pour la semaine, ou des ventes que la publication ne porte pas encore.
  if (be.pasPublie || (v && Number(v.n) > 0)) return tm(L, 'sem.beneficePasPublie');
  return '';
}
// Le geste à faire quand des comptes ne sont pas relus (une phrase, sous l'écran des chiffres).
export const gesteSemaine = (s) => !!(s && s.vendu && s.vendu.etat === 'partiel' && Array.isArray(s.vendu.comptesPasRelus) && s.vendu.comptesPasRelus.length);

// Des chiffres SÛRS (l'e-mail de l'essai « pendant ton absence ») : ventes, colis à envoyer et à retirer tous LUS en
// entier (jamais un partiel, jamais un « pas su »), et au moins une chose à dire. Le bénéfice peut être partiel : sa
// couverture est écrite à côté.
export const chiffresSurs = (s) => !!s && ['vendu', 'aEnvoyer', 'aRetirer'].every((k) => s[k] && s[k].etat === 'su') && !semaineVide(s);

export function texteSemaine(s, { lien = '', langue = 'fr' } = {}) {
  const L = langueMail(langue), T = (k, v) => tm(L, k, v);
  const eur = (x) => eurosMail(x, L);
  const v = s.vendu;
  const chiffres = lignesSemaine(s, L);
  const suite = [];
  if (v && v.etat === 'partiel') suite.push(T('sem.manque'));
  if (gesteSemaine(s)) suite.push(T('sem.gesteRelire'));
  suite.push(T('sem.regles'));
  const debut = dateMail(Date.parse(`${s.lundi}T12:00:00Z`), L), fin = dateMail(Date.parse(`${s.dimanche}T12:00:00Z`), L);
  const { texte, html } = gabaritMail({
    titre: T('sem.titre', { debut, fin }), preentete: `${T('sem.vendu')} : ${chiffres[1][1]}`,
    paras: [T('sem.p1')], chiffres, suite, facultatif: true, langue: L, surtitre: T('g.st.semaine'),
    bouton: { mot: T('sem.bouton'), url: lienMaSemaine(s.lundi) },
    pied: { texte: T('sem.pied'), ...(lien ? { lien, motLien: T('sem.desinscrire') } : {}) },
  });
  const avecVendu = v && v.etat === 'su' && Number(v.eur) > 0 ? T('sem.sujetVendu', { vendu: eur(v.eur) }) : '';
  return { sujet: avecVendu || T('sem.sujet'), texte, html };
}

// ── LE LIEN « NE PLUS RECEVOIR » (signé) ────────────────────────────────────
const b64url = (x) => x.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const cleLien = (service) => (service ? crypto.createHmac('sha256', String(service)).update('vrm-bilan-semaine-mail-v1').digest() : null);
export function jetonSemaine(owner, service = process.env.SUPABASE_SERVICE_KEY || '') {
  const k = cleLien(service);
  if (!k || !UUID.test(String(owner || ''))) return null;
  const o = String(owner).toLowerCase();
  return `${o}.${b64url(crypto.createHmac('sha256', k).update(o).digest()).slice(0, 32)}`;
}
export function lireJetonSemaine(t, service = process.env.SUPABASE_SERVICE_KEY || '') {
  const m = /^([0-9a-f-]{36})\.([A-Za-z0-9_-]{32})$/.exec(String(t || '').trim());
  if (!m || !UUID.test(m[1])) return null;
  const attendu = jetonSemaine(m[1], service);
  if (!attendu) return null;
  const a = Buffer.from(attendu), c = Buffer.from(`${m[1]}.${m[2]}`);
  return a.length === c.length && crypto.timingSafeEqual(a, c) ? m[1] : null;
}
export const lienSemaine = (owner, service) => { const t = jetonSemaine(owner, service); return t ? `${SITE}/api/compte?mode=bilan-semaine-mail&d=${t}` : null; };

// ── LE PASSAGE D'UN VENDEUR (cron du matin, son contexte) ───────────────────
// Entrées : fonctions (le cron les siennes, le banc les fausses) — mêmes conventions que bilanMoisVendeur.
// (7 déc.) `retenir(quoi, periode, inc)` / `lever(quoi)` : la note du garde-fou pour le contrôle de nuit (`noterRetenu`,
// `leverRetenu`) ; absentes (un appelant d'avant) ⇒ rien n'est noté, le garde-fou retient quand même.
// (7 déc., fix-mails-bilan-masse) `acces()` (l'abonnement : false ⇒ rien, pas su ne coupe pas) et `reserver(lundi, entree)`
// (comparer-et-échanger) : les mêmes que le bilan du mois (api/_lib/bilan-mois.js).
export async function semaineVendeur({ owner, maintenant = Date.now(), lireChoix, lireEnvois, ecrireEnvois, reserver = null, lireDonnees, lirePub, lireMain = async () => undefined, relireRetraits = async () => null, colis = async () => null, adresse, envoyer, compteur, config, service, acces = async () => true, retenir = async () => false, lever = async () => false, plafondJour = null }) {
  const sem = semainePassee(maintenant);
  if (sem.jour > JOUR_MAX) {
    // (7 déc.) Après le rattrapage du mardi, seul un e-mail RETENU par le garde-fou repart (dès qu'il est cohérent).
    const e0 = await lireEnvois();
    const x = e0 && e0.semaines && e0.semaines[sem.lundi];
    if (!(x && x.issue === 'retenu')) return null;
  }
  let ac; try { ac = await acces(); } catch (_) { ac = null; }
  if (ac === false) return 'abonnement';
  const choix = await lireChoix();
  if (choix === undefined) return 'réglage illisible — rien';
  const configure = !!(config && config.pret);
  const actif = choixEffectif(choix, configure);
  if (actif === null) return 'défaut pas su — rien';
  if (!configure) return 'envoi non configuré';
  if (!actif) return 'éteint';
  const envois = await lireEnvois();
  if (envois === undefined) return 'mémo illisible — rien';
  const deja = envois && envois.semaines && envois.semaines[sem.lundi];
  if (deja && ['envoye', 'incertain', 'en-cours'].includes(deja.issue)) return 'déjà envoyé';
  if (!compteur || compteur.reste <= 0) return 'plafond du jour — demain';
  const d = await lireDonnees();
  if (aucuneSourceDeVente(d)) return 'aucun compte lié';
  const [pub, main, co] = await Promise.all([lirePub().catch(() => undefined), lireMain().catch(() => undefined), colis().catch(() => null)]);
  let relecture = null; try { relecture = main ? await relireRetraits(main) : null; } catch (_) { relecture = null; }
  const s = calculerSemaine({ d, pub: pub || null, main, colis: co, sem, maintenant, relecture });
  // (7 déc.) LE GARDE-FOU : des ventes « — » à côté de colis à envoyer ou d'e-mails de vente ⇒ rien ne part, la semaine
  // n'est PAS réservée (elle repart au passage suivant), l'écart est noté pour le contrôle de nuit.
  const inc = incoherenceVentes({ vendu: s.vendu, colis: s.aEnvoyer && s.aEnvoyer.etat !== 'pas-su' ? s.aEnvoyer.n : null });
  if (inc) {
    const base0 = { ...((envois && envois.semaines) || {}) };
    await ecrireEnvois({ semaines: { ...base0, [sem.lundi]: { at: new Date(maintenant).toISOString(), issue: 'retenu', raison: inc.raison } } });
    try { await retenir('semaine-mail', sem.lundi, inc); } catch (_) {}
    return raisonRetenue(inc);
  }
  if (semaineVide(s)) return 'rien à dire cette semaine';
  const adr = await adresse();
  if (!adr || adr.etat !== 'ok') return `adresse ${adr ? adr.etat : 'pas su'}`;
  const lien = lienSemaine(owner, service);
  if (!lien) return 'lien de désinscription impossible — rien';
  const t = texteSemaine(s, { lien, langue: adr.langue });
  // (24 déc., proposition 251) UN e-mail facultatif par jour au plus (api/_lib/mails-jour.js) : plafond atteint ⇒ rien n'est
  // réservé, le rattrapage du lendemain le reprend ; pas su ⇒ rien ne part.
  if (typeof plafondJour === 'function') {
    const pj = await plafondJour(`semaine-${sem.lundi}`);
    if (pj === false) return 'plafond du jour (un e-mail facultatif) — demain';
    if (pj !== true) return 'plafond du jour pas su — rien';
  }
  compteur.reste -= 1;
  const base = { ...((envois && envois.semaines) || {}) };
  const enCours = { at: new Date(maintenant).toISOString(), issue: 'en-cours' };
  const res = reserver ? await reserver(sem.lundi, enCours) : await ecrireEnvois({ semaines: { ...base, [sem.lundi]: enCours } });
  if (res !== true) { compteur.reste += 1; return res === false ? 'déjà envoyé' : 'réservation non confirmée — rien'; }
  let r;
  try {
    r = await envoyer({ a: adr.email, sujet: t.sujet, texte: t.texte, html: t.html,
      entetes: { 'List-Unsubscribe': `<${lien}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click', 'Auto-Submitted': 'auto-generated' } });
  } catch (_) { r = { issue: 'incertain' }; }
  const issue = ['envoye', 'refuse', 'incertain'].includes(r && r.issue) ? r.issue : 'incertain';
  if (issue === 'refuse') compteur.reste += 1;
  const fin = issue === 'refuse' ? base : { ...base, [sem.lundi]: { at: new Date(maintenant).toISOString(), issue } };
  if (!(await ecrireEnvois({ semaines: fin })) && issue === 'refuse') await ecrireEnvois({ semaines: fin });
  if (issue !== 'refuse') { try { await lever('semaine-mail'); } catch (_) {} }
  return { semaine: sem.lundi, issue, vendu: s.vendu.etat, benefice: s.benefice.etat };
}

// ── LE CHOIX (écrit par le serveur seul : sa session, ou le lien signé) ────
async function ligne(owner, id) {
  const service = process.env.SUPABASE_SERVICE_KEY || '';
  if (!service || !UUID.test(String(owner || ''))) return undefined;
  try {
    const r = await fetchAvecDelai(`${URL_BASE()}/rest/v1/app_data?owner=eq.${encodeURIComponent(owner)}&id=eq.${id}&select=data&limit=1`, { headers: { ...sbCle(service) } });
    if (!r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j)) return undefined;
    const x = j[0] && j[0].data;
    return x && typeof x === 'object' ? x : null;
  } catch (_) { return undefined; }
}
export const lireChoixSemaine = (owner) => ligne(owner, ID_CHOIX);
export const lireEnvoisSemaine = (owner) => ligne(owner, ID_ENVOIS);
export async function ecrireChoixSemaine(owner, actif) {
  const service = process.env.SUPABASE_SERVICE_KEY || '';
  if (!service || !UUID.test(String(owner || '')) || typeof actif !== 'boolean') return false;
  try {
    const r = await fetchAvecDelai(`${URL_BASE()}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST',
      headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify([{ owner, id: ID_CHOIX, data: { actif, at: new Date().toISOString() } }]),
    });
    if (!r.ok) return false;
    const j = await r.json().catch(() => null);
    return Array.isArray(j) && j.length === 1;
  } catch (_) { return false; }
}

// ── LA ROUTE (api/compte.js `?mode=bilan-semaine-mail`) ─────────────────────
// Rend { code, corps } ou { code, page: { titre, texte, action } } (la page « ne plus recevoir »).
export async function routeBilanSemaineMail({ req, methode, utilisateurDe, lireCorpsJson, configure }) {
  const d = String((req.query && req.query.d) || '');
  if (d) {
    const owner = lireJetonSemaine(d);
    if (!owner) return methode === 'GET' ? { code: 400, page: { titre: 'Lien non reconnu', texte: "Ce lien n'est pas valable. Tu peux aussi couper « Ta semaine » dans VRM : Réglages → Notifications." } } : { code: 400, corps: { ok: false } };
    if (methode === 'GET') return { code: 200, page: { titre: 'Ne plus recevoir « Ta semaine » ?', texte: 'Un seul geste : le bouton ci-dessous. Tu pourras le réactiver dans VRM : Réglages → Notifications.', action: `/api/compte?mode=bilan-semaine-mail&d=${encodeURIComponent(d)}&page=1` } };
    const ok = await ecrireChoixSemaine(owner, false);
    if (String((req.query && req.query.page) || '') !== '1') return { code: ok ? 200 : 503, corps: { ok } };
    return ok
      ? { code: 200, page: { titre: "C'est fait", texte: 'Tu ne recevras plus « Ta semaine » par e-mail. Tu peux le réactiver dans VRM : Réglages → Notifications.' } }
      : { code: 503, page: { titre: 'Pas encore enregistré', texte: "Le serveur n'a pas pu enregistrer ton choix. Réessaie dans un instant avec le même lien." } };
  }
  const u = await utilisateurDe(req);
  if (u === undefined) return { code: 503, corps: { ok: false, raison: 'connexion-injoignable' } };
  if (!u) return { code: 401, corps: { ok: false, raison: 'session' } };
  if (methode === 'POST') {
    const corps = await lireCorpsJson(req);
    if (!corps || typeof corps.actif !== 'boolean') return { code: 400, corps: { ok: false, raison: 'corps' } };
    if (!process.env.SUPABASE_SERVICE_KEY) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
    const ok = await ecrireChoixSemaine(u.id, corps.actif);
    return { code: ok ? 200 : 503, corps: { ok, actif: ok ? corps.actif : undefined } };
  }
  const [choix, envois] = await Promise.all([lireChoixSemaine(u.id), lireEnvoisSemaine(u.id)]);
  return { code: 200, corps: {
    ok: true, configure,
    actif: choixEffectif(choix, configure),
    defaut: !(choix && typeof choix === 'object' && typeof choix.actif === 'boolean'),
    envois: envois && envois.semaines && typeof envois.semaines === 'object'
      ? Object.fromEntries(Object.entries(envois.semaines).slice(-6).map(([k, v]) => [k, { at: v && v.at, issue: v && v.issue }]))
      : (envois === undefined ? null : {}),
  } };
}
