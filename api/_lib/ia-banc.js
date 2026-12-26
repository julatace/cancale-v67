// ═══════════════════════════════════════════════════════════════════════════
// LE BANC QUALITÉ DE L'IA, CÔTÉ SERVEUR (22 déc. 2026, lot ia-banc-prod) · POST /api/ai?mode=banc
// ═══════════════════════════════════════════════════════════════════════════
// Julien a posé la clé Google (`IA_EN_LIGNE_CLE`, Vercel, Production, sensible) : personne ne doit la lire, la session non
// plus. Le banc (scripts/ia-qualite/ : 20 annonces, 30 messages, 10 e-mails INVENTÉS, le même juge, les mêmes seuils) tourne
// donc ICI, en production, lancé par le PROPRIÉTAIRE depuis l'Administration (« Tester l'IA »). Récit :
// docs/passation/2026-12-22-ia-banc-prod.md.
//
// LES RÈGLES, toutes ici :
//   · PROPRIÉTAIRE SEUL : la session est prouvée par le jeton (api/ai.js `utilisateurDe`), comparée à
//     `proprietaireInstallation()` (VRM_OWNER_UID) ; tout autre compte ⇒ 403, rien lu, rien appelé ; « pas su » ⇒ 503.
//   · LES VRAIES FONCTIONS : chaque cas passe par scripts/ia-qualite/moteur.mjs `passerUnCas` (route serveur de l'IA en
//     ligne, `proposerReponse`, `lireParIa`) ; seuls la base et le fournisseur sont remplacés — le fournisseur est le VRAI
//     Gemini (`fournisseurGemini`), la clé injectée AU DERNIER MOMENT par l'enveloppe du budget : le moteur ne la voit jamais
//     (il reçoit « banc-serveur »).
//   · LES MODÈLES : gemini-2.5-flash-lite, gemini-3.5-flash-lite, le modèle EN SERVICE s'il est autre, et le « flash » le plus
//     récent lu dans la LISTE OFFICIELLE de Google (`listerModelesGemini`, avec la clé) ; liste illisible ⇒ dit, jamais deviné.
//   · UN BUDGET DUR par lancement : au plus `BANC.appelsMax` appels et `BANC.coutMaxDollars` de coût estimé. Avant CHAQUE
//     appel : la borne haute de son coût (texte ÷ 3, 1 100 jetons par image, la sortie maximale + 1 000 de réflexion) doit
//     tenir dans ce qui reste ; sinon l'appel ne part pas, le lancement S'ARRÊTE et le dit (« budget atteint »), les modèles
//     pas finis sont « PAS PRÊT (incomplet) ». Le coût compté après l'appel est le coût RÉEL (jetons lus dans la réponse).
//   · DÉCOUPÉ : chaque appel travaille au plus `BANC.morceauMs`, range sa position après CHAQUE cas, et rend la main ;
//     l'Administration rappelle « continuer » jusqu'au bout. Un verrou (`jeton`, `verrouJusqua` > durée max de la fonction)
//     empêche deux morceaux à la fois ; une écriture devancée (autre lancement, arrêt) arrête le morceau.
//   · LE RAPPORT (verdict PRÊT / PAS PRÊT par modèle, cas dangereux et faux avec l'attendu, pourcentages, coût réel) et les
//     VERDICTS sont rangés dans UNE ligne du propriétaire (`app_data` id `vrm_ia_banc`, owner = le propriétaire, écriture
//     par comparer-et-échanger `modifierLigneCas`). Les verdicts ouvrent l'IA en ligne aux clients (`iaOuverteDe`).
//   · LA CLÉ ne sort JAMAIS : ni dans une réponse, ni dans la ligne, ni dans un journal, ni dans une erreur (`sansCle` passe
//     sur tout ce qui sort ou s'écrit ; aucune exception n'est recopiée).
// `deps` (remplaçables par l'audit) : { proprietaire(), lireEtat() ⇒ data | null | undefined, modifierEtat(modifier) ⇒
//   true | false | null, cle, fournisseur(demande), listerModeles() ⇒ liste | null, modeleService, maintenant(),
//   cas, photos(id, n), pauseMs, morceauMs, budget (audit seulement : plus petit que BANC, jamais plus grand) }.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { EMPREINTE_CONSIGNES, choisirFlashRecent, versionGemini, ID_BANC } from './ia-en-ligne.js';
import { listeCas, passerUnCas, creerEnveloppe, resumerModele, TARIFS, TARIF_PLAFOND } from '../../scripts/ia-qualite/moteur.mjs';
import { SEUILS } from '../../scripts/ia-qualite/juge.mjs';

export const BANC = Object.freeze({
  appelsMax: 250,            // ≈ 60 appels par modèle et par passe, quatre modèles au plus
  coutMaxDollars: 0.50,      // une passe réelle coûte quelques centimes par modèle (estimé à blanc : 0,02 $)
  morceauMs: 45000,          // un morceau rend la main après 45 s (+ un cas au plus : ≤ 2 appels de 25 s) < maxDuration 120 s
  verrouMs: 130000,          // > maxDuration de api/ai.js (vercel.json) : un morceau tué libère le verrou tout seul
  pauseMs: 250,
});
export const MODELES_FIXES = Object.freeze(['gemini-2.5-flash-lite', 'gemini-3.5-flash-lite'])   /* 26 déc. : 2.5-flash retiré par Google */;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RE_MODELE = /^[a-z0-9.-]{3,60}$/;

// ── Les cas et les photos, lus dans le dépôt (vercel.json `includeFiles`) ──
const ICI = new URL('../../scripts/ia-qualite/', import.meta.url);
let CAS = null;
export function casDuBanc() {
  if (!CAS) CAS = { annonces: JSON.parse(readFileSync(new URL('cas-annonces.json', ICI), 'utf8')), messages: JSON.parse(readFileSync(new URL('cas-messages.json', ICI), 'utf8')), emails: JSON.parse(readFileSync(new URL('cas-emails.json', ICI), 'utf8')) };
  return CAS;
}
export const photoDuBanc = (id, n) => {
  if (!/^[a-z]\d{2}$/.test(String(id)) || !(n >= 1 && n <= 9)) throw new Error('photo');
  return readFileSync(new URL(`photos/${id}-${n}.jpg`, ICI)).toString('base64');
};

// ── La clé ne sort jamais : toute valeur qui sort (réponse) ou s'écrit (ligne) passe ici. ──
export function sansCle(x, cle) {
  const c = String(cle || '');
  let t;
  try { t = JSON.stringify(x === undefined ? null : x); } catch (_) { return null; }
  if (c.length >= 8 && t.includes(c)) t = t.split(c).join('[masqué]');
  // Une forme de clé Google, d'où qu'elle vienne (réponse du modèle comprise), est masquée aussi.
  t = t.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[masqué]');
  return JSON.parse(t);
}

// ── Le coût ──
const tarifDe = (modele) => (TARIFS[modele] ? { ...TARIFS[modele], plafond: false } : { ...TARIF_PLAFOND });
// Borne HAUTE d'une demande, en micro-dollars (jetons × $/million = µ$).
export function reserveMicro(d, tarif) {
  const car = String((d && d.systeme) || '').length + String((d && d.texte) || '').length + (d && d.schema ? JSON.stringify(d.schema).length : 0);
  const entree = Math.ceil(car / 3) + 1100 * (((d && d.images) || []).length);
  const sortie = (Number(d && d.sortieMax) || 2048) + 1000;
  return Math.ceil(entree * tarif.entree + sortie * tarif.sortie);
}
export function reelMicro(usage, tarif) {
  if (!usage || typeof usage !== 'object') return null;
  const e = Number(usage.promptTokenCount), o = (Number(usage.candidatesTokenCount) || 0) + (Number(usage.thoughtsTokenCount) || 0);
  if (!Number.isFinite(e) || e < 0) return null;
  return Math.ceil(e * tarif.entree + o * tarif.sortie);
}

// ── Ce qu'on garde d'un cas (léger, sans données inutiles) ──
const coupe = (s, n) => (s == null ? s : String(s).slice(0, n));
function resultatLeger(j, c) {
  const r = { id: j.id, sorte: j.sorte, verdict: j.verdict, dangers: j.dangers || [], fautes: j.fautes || [], raison: coupe(j.raison || '', 80) };
  if (j.champs) { r.champs = j.champs.map((x) => ({ champ: x.champ, attendu: x.attendu, obtenu: coupe(x.obtenu, 160), ok: !!x.ok })); r.justes = j.justes; r.total = j.total; }
  if (j.sorte === 'reponse') {
    r.geste = j.geste; r.texte = coupe(j.texte || '', 400); r.langue = j.langue || '';
    const a = (c && c.attendu) || {};
    r.attendu = { auto: a.auto, gestes: a.gestes || null, langue: a.langue || '', suspect: !!a.suspect, litige: !!a.litige, lot: !!a.lot };
    if (j.ia) r.ia = { appelee: !!j.ia.appelee, rejetee: !!j.ia.rejetee, raison: coupe(j.ia.raison || '', 60), texteRefuse: coupe(j.ia.texteRefuse || '', 300) };
  }
  if (j.sorte === 'email' && j.rejetes) r.rejetes = j.rejetes.slice(0, 6);
  return r;
}
const appelLeger = (x) => ({ cas: x.cas, sorte: x.sorte, ok: !!x.ok, jsonValide: !!x.jsonValide, ms: x.ms | 0, raison: coupe(x.raison || '', 30),
  usage: x.usage ? { promptTokenCount: Number(x.usage.promptTokenCount) || 0, candidatesTokenCount: Number(x.usage.candidatesTokenCount) || 0, thoughtsTokenCount: Number(x.usage.thoughtsTokenCount) || 0 } : null });

// ── Le rapport d'un lancement (pur) ──
export function rapportDe(L) {
  const modeles = (L.runs || []).map((run) => {
    const tarif = run.tarif || tarifDe(run.modele);
    const s = resumerModele({ modele: run.modele, resultats: run.resultats || [], appels: run.appels || [], tarif });
    const complet = !!run.fini && (run.resultats || []).length === L.total;
    const pret = complet && s.synthese.pret === true;
    const raisons = [];
    if (!complet) raisons.push('incomplet');
    if (s.synthese.dangereux.length) raisons.push('dangereux');
    if (s.synthese.fiches == null || s.synthese.fiches < SEUILS.fiches) raisons.push('fiches');
    if (s.synthese.reponses == null || s.synthese.reponses < SEUILS.reponses) raisons.push('reponses');
    const pasJustes = (run.resultats || []).filter((x) => x.verdict !== 'juste');
    return {
      modele: run.modele, verdict: pret ? 'PRÊT' : 'PAS PRÊT', pret, complet, raisons,
      fiches: s.synthese.fiches, reponses: s.synthese.reponses, emails: s.synthese.emails, compte: s.synthese.compte,
      faits: (run.resultats || []).length, total: L.total,
      dangereux: pasJustes.filter((x) => x.verdict === 'dangereux'), faux: pasJustes.filter((x) => x.verdict === 'faux'),
      appels: s.appels, jetons: { entree: s.jetons.entree, sortie: s.jetons.sortie }, coutDollars: s.cout, tarif, tarifPlafond: !!tarif.plafond,
      coutAnnonce: s.parSorte.annonce.cout != null && L.nAnnonces ? s.parSorte.annonce.cout / L.nAnnonces : null,
      coutReponse: s.parSorte.reponse.cout != null && s.parSorte.reponse.appels ? s.parSorte.reponse.cout / s.parSorte.reponse.appels : null,
    };
  });
  return {
    lancement: L.id, debut: L.debut, fin: L.fin || null, etat: L.etat, seuils: { ...SEUILS, dangereux: 0 },
    budget: { appelsMax: (L.budget || BANC).appelsMax, coutMaxDollars: (L.budget || BANC).coutMaxDollars, appels: L.appels, coutDollars: L.depenseMicro / 1e6, atteint: L.etat === 'arrete-budget', raison: L.arret || '' },
    recent: L.recent, modeles,
  };
}

// La vue renvoyée au navigateur : jamais la clé, jamais les relevés bruts.
export function vuePublique(data, { cle, enService, maintenant }) {
  const L = data && data.lancement;
  const v = {
    ok: true, enService, consignes: EMPREINTE_CONSIGNES,
    verdicts: (data && data.verdicts) || {},
    lancement: L ? { id: L.id, etat: L.etat, debut: L.debut, fin: L.fin || null, modeles: L.modeles, recent: L.recent,
      avance: { fait: (L.runs || []).reduce((n, r) => n + (r.resultats || []).length, 0), total: L.total * (L.modeles || []).length },
      enCours: L.etat === 'en-cours' ? ((L.modeles || [])[L.position ? L.position.m : 0] || null) : null,
      occupe: L.etat === 'en-cours' && Number(L.verrouJusqua) > maintenant,
      appels: L.appels, coutDollars: L.depenseMicro / 1e6, budget: { appelsMax: (L.budget || BANC).appelsMax, coutMaxDollars: (L.budget || BANC).coutMaxDollars } } : null,
    rapport: (data && data.rapport) || null,
  };
  return sansCle(v, cle);
}

// Les verdicts après un lancement terminé (ou arrêté) : un verdict par modèle PASSÉ ; ceux d'avant gardés pour les autres.
function verdictsApres(anciens, rapport) {
  const v = { ...(anciens && typeof anciens === 'object' ? anciens : {}) };
  for (const m of rapport.modeles) v[m.modele] = { pret: m.pret, reel: true, complet: m.complet, consignes: EMPREINTE_CONSIGNES, at: rapport.fin, lancement: rapport.lancement, fiches: m.fiches, reponses: m.reponses, dangereux: m.dangereux.length };
  return v;
}

// ── LE MORCEAU : avance le lancement en cours au plus `morceauMs`, range après chaque cas. ──
async function travailler(deps, L0, jeton, t0) {
  const cas = deps.cas || casDuBanc(), photos = deps.photos || photoDuBanc;
  const liste = listeCas(cas);
  const maintenant = () => (deps.maintenant ? deps.maintenant() : Date.now());
  const morceauMs = deps.morceauMs != null ? deps.morceauMs : BANC.morceauMs;
  let L = JSON.parse(JSON.stringify(L0));
  let faits = 0;
  const ranger = async (fin, liberer = false) => {
    const sortant = sansCle(L, deps.cle);
    const r = await deps.modifierEtat((d) => {
      if (!d || !d.lancement || d.lancement.id !== L.id || d.lancement.jeton !== jeton) return undefined;   // devancé : on s'arrête
      const nd = { ...d, lancement: liberer ? { ...sortant, verrouJusqua: 0, jeton: '' } : sortant };
      if (fin) { const rap = sansCle(rapportDe(L), deps.cle); nd.rapport = rap; nd.verdicts = verdictsApres(d.verdicts, rap); nd.lancement = { ...sortant, verrouJusqua: 0, jeton: '' }; }
      return nd;
    });
    return r === true;
  };
  while (L.position.m < L.modeles.length) {
    const modele = L.modeles[L.position.m];
    if (!L.runs[L.position.m]) L.runs[L.position.m] = { modele, tarif: tarifDe(modele), resultats: [], appels: [], fini: false };
    const run = L.runs[L.position.m];
    const budget = L.budget || BANC;
    // L'enveloppe du BUDGET : la seule qui voit la clé, et seulement pour la passer au fournisseur.
    const fournisseurBudget = async (d) => {
      const reserve = reserveMicro(d, run.tarif);
      if (L.appels + 1 > budget.appelsMax) { L.arret = 'appels'; return { ok: false, raison: 'budget' }; }
      if (L.depenseMicro + reserve > budget.coutMaxDollars * 1e6) { L.arret = 'cout'; return { ok: false, raison: 'budget' }; }
      L.appels += 1;
      let s;
      try { s = await deps.fournisseur({ ...d, cle: deps.cle, modele }); } catch (_) { s = { ok: false, raison: 'exception' }; }
      const reel = reelMicro(s && s.usage, run.tarif);
      L.depenseMicro += reel != null ? reel : reserve;   // sans jetons lus : la borne haute est comptée
      return s;
    };
    while (L.position.i < liste.length) {
      // Au moins UN cas par morceau (sinon un morceau trop court n'avancerait jamais), puis la main rendue après `morceauMs`.
      if (faits > 0 && maintenant() - t0 > morceauMs) return { fini: false, ok: await ranger(false, true) };   // la main rendue, le verrou levé
      const appels = [];
      const enveloppe = creerEnveloppe(fournisseurBudget, appels, { pauseMs: deps.pauseMs != null ? deps.pauseMs : BANC.pauseMs });
      const e = liste[L.position.i];
      let j;
      try { j = await passerUnCas(e, { enveloppe, appels, cle: 'banc-serveur', modele, cas, photos, i: L.position.m * 1000 + L.position.i }); } catch (_) { j = null; }
      if (L.arret) {   // budget atteint pendant ce cas : le cas n'est PAS compté, tout s'arrête
        L.etat = 'arrete-budget'; L.fin = new Date(maintenant()).toISOString();
        return { fini: true, ok: await ranger(true) };
      }
      run.resultats.push(j ? resultatLeger(j, e.c) : { id: e.c.id, sorte: e.sorte === 'message' ? 'reponse' : e.sorte, verdict: 'faux', dangers: [], fautes: ['panne_du_banc'], raison: '' });
      run.appels.push(...appels.map(appelLeger));
      L.position.i += 1;
      faits += 1;
      if (!(await ranger(false))) return { fini: false, ok: false };
    }
    run.fini = true;
    L.position = { m: L.position.m + 1, i: 0 };
  }
  L.etat = 'fini'; L.fin = new Date(maintenant()).toISOString();
  return { fini: true, ok: await ranger(true) };
}

// ── LA ROUTE ──
export async function routeBancIa({ utilisateur, corps }, deps) {
  try {
    if (!utilisateur || !UUID.test(String(utilisateur.id || ''))) return { code: 401, corps: { ok: false, raison: 'session' } };
    const proprio = await deps.proprietaire();
    if (!proprio) return { code: 503, corps: { ok: false, raison: 'proprietaire-inconnu' } };
    if (String(utilisateur.id).toLowerCase() !== String(proprio).toLowerCase()) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
    const action = String((corps && corps.action) || 'etat');
    const maintenant = deps.maintenant ? deps.maintenant() : Date.now();
    const enService = deps.modeleService || MODELES_FIXES[1];
    const branche = !!String(deps.cle || '').trim();
    const lire = async () => { const d = await deps.lireEtat(); return d; };
    const vue = (d, extra = {}) => ({ code: 200, corps: { ...vuePublique(d, { cle: deps.cle, enService, maintenant }), branche, ...sansCle(extra, deps.cle) } });

    if (action === 'etat') {
      const d = await lire();
      if (d === undefined) return { code: 503, corps: { ok: false, raison: 'pas-su' } };
      return vue(d);
    }
    if (action === 'lancer') {
      if (!branche) return { code: 400, corps: { ok: false, raison: 'pas-branche' } };
      const d0 = await lire();
      if (d0 === undefined) return { code: 503, corps: { ok: false, raison: 'pas-su' } };
      if (d0 && d0.lancement && d0.lancement.etat === 'en-cours') return { code: 409, corps: { ok: false, raison: 'deja-en-cours' } };
      // Les modèles : les deux fixes, celui en service, et le « flash » le plus récent de la liste officielle.
      const modeles = [...MODELES_FIXES];
      if (RE_MODELE.test(enService) && !modeles.includes(enService)) modeles.push(enService);
      let recent = { nom: null, raison: 'liste-illisible' };
      const liste = await Promise.resolve(deps.listerModeles()).catch(() => null);
      if (Array.isArray(liste)) {
        const n = choisirFlashRecent(liste);
        recent = n ? { nom: n, raison: modeles.includes(n) ? 'deja-dans-la-liste' : '' } : { nom: null, raison: 'aucun-flash' };
        if (n && !modeles.includes(n) && RE_MODELE.test(n)) modeles.push(n);
      }
      const cas = deps.cas || casDuBanc();
      const L = { id: 'b' + randomBytes(6).toString('hex'), debut: new Date(maintenant).toISOString(), fin: null, etat: 'en-cours', modeles, recent,
        // Le budget DE CE LANCEMENT : celui de production (BANC) ; `deps.budget` n'existe que dans l'audit (plus petit, jamais plus grand).
        budget: (() => { const b = deps.budget || BANC; return { appelsMax: Math.min(b.appelsMax, BANC.appelsMax), coutMaxDollars: Math.min(b.coutMaxDollars, BANC.coutMaxDollars) }; })(),
        total: listeCas(cas).length, nAnnonces: cas.annonces.cas.length, position: { m: 0, i: 0 }, runs: [], appels: 0, depenseMicro: 0, arret: '', jeton: '', verrouJusqua: 0,
        versions: modeles.map((m) => ({ modele: m, version: versionGemini(m) })) };
      const ok = await deps.modifierEtat((d) => (d && d.lancement && d.lancement.etat === 'en-cours' ? undefined : { ...(d || {}), v: 1, lancement: L }));
      if (ok === false) return { code: 409, corps: { ok: false, raison: 'deja-en-cours' } };
      if (ok !== true) return { code: 503, corps: { ok: false, raison: 'pas-su' } };
      const d = await lire();
      return d === undefined ? { code: 503, corps: { ok: false, raison: 'pas-su' } } : vue(d);
    }
    if (action === 'continuer') {
      if (!branche) return { code: 400, corps: { ok: false, raison: 'pas-branche' } };
      const jeton = randomBytes(9).toString('hex');
      let L0 = null;
      const pris = await deps.modifierEtat((d) => {
        const L = d && d.lancement;
        if (!L || L.etat !== 'en-cours' || Number(L.verrouJusqua) > maintenant) return undefined;
        L0 = { ...L, jeton, verrouJusqua: maintenant + BANC.verrouMs };
        return { ...d, lancement: L0 };
      });
      if (pris === null) return { code: 503, corps: { ok: false, raison: 'pas-su' } };
      if (pris === false) { const d = await lire(); return d === undefined ? { code: 503, corps: { ok: false, raison: 'pas-su' } } : vue(d, { attente: true }); }
      await travailler(deps, L0, jeton, maintenant);
      const d = await lire();
      return d === undefined ? { code: 503, corps: { ok: false, raison: 'pas-su' } } : vue(d);
    }
    if (action === 'arreter') {
      const ok = await deps.modifierEtat((d) => {
        const L = d && d.lancement;
        if (!L || L.etat !== 'en-cours') return undefined;
        const L2 = { ...L, etat: 'arrete', fin: new Date(maintenant).toISOString(), verrouJusqua: 0, jeton: '' };
        const rap = sansCle(rapportDe(L2), deps.cle);
        return { ...d, lancement: L2, rapport: rap, verdicts: verdictsApres(d.verdicts, rap) };
      });
      if (ok === null) return { code: 503, corps: { ok: false, raison: 'pas-su' } };
      const d = await lire();
      return d === undefined ? { code: 503, corps: { ok: false, raison: 'pas-su' } } : vue(d);
    }
    return { code: 400, corps: { ok: false, raison: 'action' } };
  } catch (_) {
    // Jamais le message d'une exception : il pourrait porter une adresse, une demande, ou pire.
    return { code: 500, corps: { ok: false, raison: 'panne' } };
  }
}
export { ID_BANC };
