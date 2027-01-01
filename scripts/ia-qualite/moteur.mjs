// ════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC QUALITÉ IA — LE MOTEUR (22 déc. 2026). docs/passation/2026-12-22-ia-qualite.md
//  Il fait passer chaque cas INVENTÉ par les VRAIES fonctions de VRM, jamais par une copie des consignes :
//    · annonce : src/publier/annonceEnLigne.js `annonceEnLigneIci` → src/iaEnLigne.js `genererAnnonce` (schéma, validation,
//      titre Vinted, filtre des défauts) → la VRAIE route serveur api/_lib/ia-en-ligne.js `routeIaEnLigne` (consigne du
//      serveur, bornes, identité) → le fournisseur ;
//    · réponse : src/reponseAcheteurApp.js `proposerReponse` (décision de la règle, plancher, montant de la règle, consigne,
//      contexte, filtre de sortie, repli sans IA) en mode AUTOMATIQUE, l'IA de Chrome absente ⇒ l'IA en ligne, par la même
//      route serveur ;
//    · e-mail : api/_lib/email-ia-secours.js `lireParIa` (consigne serveur, garde anti-invention `verifierExtraction`).
//  Seuls sont remplacés : la base (abonnement payé, crédit accordé, article connu — rien n'est écrit nulle part) et le
//  FOURNISSEUR, passé par l'appelant : le vrai Gemini (`fournisseurGemini`, clé de l'environnement) ou un faux qui rejoue des
//  réponses enregistrées (mode à blanc).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
import { routeIaEnLigne, EMPREINTE_CONSIGNES } from '../../api/_lib/ia-en-ligne.js';
import { lireParIa } from '../../api/_lib/email-ia-secours.js';
import { annonceEnLigneIci } from '../../src/publier/annonceEnLigne.js';
import { proposerReponse, plancherDe } from '../../src/reponseAcheteurApp.js';
import { raReglage, raFaits, raTexteIA, raFiltre } from '../../src/reponseAcheteur.js';
import { jugerAnnonce, jugerReponse, jugerEmail, synthese } from './juge.mjs';

// Le TARIF de chaque modèle, en dollars par million de jetons (compté 1 $ = 1 € : borne haute, comme plan-regle.js).
// Gemini 2.5 Flash : 0,30 $ entrée, 2,50 $ sortie (relevé par le lot ia-en-ligne, IA_TARIF). Gemini 2.5 Flash-Lite :
// 0,10 $ entrée, 0,40 $ sortie (grille publique de l'API Gemini, niveau payant — À REVÉRIFIER le jour du lancement).
// Gemini 3 Flash (aperçu) : 0,50 $ / 3,00 $ (souvenir de la grille publique, NON relu le 22 déc. — ai.google.dev n'est pas
// joignable depuis la session : À REVÉRIFIER). Un modèle sans tarif connu est compté au TARIF_PLAFOND (borne haute) pour le
// budget du banc serveur, et le rapport le dit.
export const TARIFS = Object.freeze({
  'gemini-2.5-flash': { entree: 0.30, sortie: 2.50 },
  'gemini-3.5-flash-lite': { entree: 0.30, sortie: 2.50 },   // 26 déc. : remplaçant officiel de 2.5 Flash, même tarif
  'gemini-2.5-flash-lite': { entree: 0.10, sortie: 0.40 },
  'gemini-3-flash-preview': { entree: 0.50, sortie: 3.00 },
});
export const TARIF_PLAFOND = Object.freeze({ entree: 1.00, sortie: 6.00, plafond: true });
export const MODELES_DEFAUT = Object.freeze(['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite']);
const FIN_PERIODE = '2099-12-31T00:00:00Z';
// La lecture de secours des e-mails n'a pas d'exception « propriétaire » : le banc lui sert un verdict ouvert pour CE modèle
// (comme il sert un abonnement payé) — jamais écrit nulle part.
const VERDICTS_BANC = (modele) => ({ [modele]: { pret: true, reel: true, complet: true, consignes: EMPREINTE_CONSIGNES } });

// La sorte d'une demande au fournisseur, lue sur le SCHÉMA de sortie demandé par VRM.
function sorteDemande(d) {
  const p = (d && d.schema && d.schema.properties) || {};
  if ('motsCles' in p || 'titre' in p) return 'annonce';
  if ('montant' in p && Object.keys(p).length === 1) return 'montant';
  if ('texte' in p) return 'texte';
  if ('code' in p || 'suivi' in p) return 'email';
  return 'autre';
}
const jsonDe = (t) => { const x = String(t == null ? '' : t), a = x.indexOf('{'), b = x.lastIndexOf('}'); if (a < 0 || b <= a) return null; try { const o = JSON.parse(x.slice(a, b + 1)); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (_) { return null; } };

// Le FAUX fournisseur du mode à blanc : il rejoue, pour le cas en cours et la sorte de la demande, la réponse enregistrée
// (bonne ou mauvaise). Aucune réponse enregistrée ⇒ une panne (comme un fournisseur qui ne répond pas). Les jetons sont
// ESTIMÉS (4 caractères par jeton, 258 par image de 768 px) et marqués comme tels.
export function fournisseurRejoue(enregistrements) {
  const f = async (d) => {
    const r = ((enregistrements || {})[f.cas] || {})[sorteDemande(d)];
    if (r == null) return { ok: false, raison: 'pas-enregistre' };
    const texte = typeof r === 'string' ? r : JSON.stringify(r);
    const entree = Math.ceil((String(d.systeme || '').length + String(d.texte || '').length + (d.schema ? JSON.stringify(d.schema).length : 0)) / 4) + 258 * ((d.images || []).length);
    return { ok: true, texte, usage: { promptTokenCount: entree, candidatesTokenCount: Math.ceil(texte.length / 4), estime: true } };
  };
  f.cas = '';
  return f;
}

// La « base » du banc : abonné Illimité payé, chaque demande accordée, l'article connu. Rien n'est écrit.
export function depsRoute({ fournisseur, cle, modele, owner }) {
  return {
    utilisateurDe: async () => ({ id: owner }),
    lireAbonnement: async () => ({ plan: 'illimite', statut: 'active', fin_periode: FIN_PERIODE }),
    lireCompteurs: async () => ({ annonce: 0, reponse: 0 }),
    // Le banc tourne au nom du PROPRIÉTAIRE (lui seul le lance) : la porte « IA ouverte aux clients » ne s'applique pas à lui.
    lireGlobal: async () => 0, lireAlertes: async () => 0, proprietaire: async () => owner,
    articleConnu: async () => true,
    rpc: async (nom) => (nom === 'vrm_ia_prendre' ? { ok: true, data: { ok: true, credit: true, utilise: 1 } } : { ok: true, data: true }),
    fournisseur, cle, modele,
  };
}
// Le `fetch` de l'app branché sur la VRAIE route serveur (en mémoire, aucun réseau entre les deux).
export function fetcherVersRoute(deps) {
  return async (_url, init) => {
    const corps = JSON.parse(init.body);
    const res = { code: 0, corps: null, setHeader() {}, status(c) { this.code = c; return this; }, json(o) { this.corps = o; return this; } };
    await routeIaEnLigne({ headers: {} }, res, corps, deps);
    return { ok: res.code < 400, status: res.code, json: async () => res.corps };
  };
}

// L'ENVELOPPE du fournisseur : chaque appel relevé (cas, sorte, JSON valide, jetons, durée), jamais la clé.
export function creerEnveloppe(fournisseur, appels, { pauseMs = 0 } = {}) {
  const env = async (d) => {
    if (pauseMs > 0) await new Promise((ok) => setTimeout(ok, pauseMs));
    if ('cas' in fournisseur) fournisseur.cas = env.cas;
    const t0 = Date.now();
    let s;
    try { s = await fournisseur(d); } catch (e) { if (e && e.arretBanc) throw e; s = { ok: false, raison: 'exception' }; }
    const sorte = sorteDemande(d);
    const json = s && s.ok && typeof s.texte === 'string' ? jsonDe(s.texte) : null;
    appels.push({ cas: env.cas, sorte, ok: !!(s && s.ok), jsonValide: !!json, brut: s && typeof s.texte === 'string' ? s.texte.slice(0, 2000) : null, usage: (s && s.usage) || null, ms: Date.now() - t0, raison: s && !s.ok ? s.raison || 'panne' : '' });
    return s;
  };
  env.cas = '';
  return env;
}

// La liste ORDONNÉE des cas d'une passe (20 annonces, 30 messages, 10 e-mails) : la position dans cette liste sert de
// point de reprise au banc serveur (api/_lib/ia-banc.js), qui découpe la passe en morceaux.
export function listeCas(cas) {
  return [...cas.annonces.cas.map((c) => ({ sorte: 'annonce', c })), ...cas.messages.cas.map((c) => ({ sorte: 'message', c })), ...cas.emails.cas.map((c) => ({ sorte: 'email', c }))];
}
const uidDe = (i) => `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`;

// UN cas, par les vraies fonctions. `enveloppe` : creerEnveloppe(...) ; `appels` : son relevé ; `i` : sa position.
export async function passerUnCas({ sorte, c }, { enveloppe, appels, cle, modele, cas, photos, i = 0 }) {
  enveloppe.cas = c.id;
  if (sorte === 'annonce') {
    const deps = depsRoute({ fournisseur: enveloppe, cle, modele, owner: uidDe(i) });
    const images = c.photos.map((_, k) => photos(c.id, k + 1));
    let r = null;
    try { r = await annonceEnLigneIci({ images, texte: c.texte, numero: c.numero, feuilles: cas.annonces.feuilles.map((chemin) => ({ chemin })), marquesSiennes: c.marquesSiennes || [], fetcher: fetcherVersRoute(deps), entetes: {} }); } catch (e) { if (e && e.arretBanc) throw e; r = null; }
    const a = r && r.annonce;
    const obtenu = a ? { marque: a.marque, categorie: a.categorie, taille: a.taille, etat: a.etat, couleur: (a.couleurs || [])[0] || '', description: a.description } : null;
    const j = jugerAnnonce(c, obtenu, { raison: r ? '' : 'annonce_refusee' });
    j.appels = appels.filter((x) => x.cas === c.id).map((x) => ({ sorte: x.sorte, ok: x.ok, jsonValide: x.jsonValide, raison: x.raison }));
    return j;
  }
  if (sorte === 'message') {
    const deps = depsRoute({ fournisseur: enveloppe, cle, modele, owner: uidDe(i) });
    const conv = String(100000 + Number(c.id.replace(/\D/g, '')));
    const reglage = raReglage({ actif: true, profil: c.profil, langueAcheteur: true });
    const plancherC = plancherDe({ min: c.min });
    const chromeAbsente = { etatModele: async () => 'absente', ouvrirSession: async () => null, demanderJSON: async () => null, fermerSession: () => {} };
    let r;
    try {
      r = await proposerReponse({ mode: 'auto', conv, messages: c.messages, article: c.article, pseudo: c.pseudo, enLigne: true, plancherC, reglage,
        langueUi: cas.messages.vendeur.langueUi, ia: chromeAbsente, iaEnLigne: { actif: true, entetes: {}, fetcher: fetcherVersRoute(deps) } });
    } catch (e) { if (e && e.arretBanc) throw e; r = { plan: { geste: 'rien', raison: 'exception' }, texte: null }; }
    // Ce que l'IA a écrit pour CE cas, et ce que le filtre de VRM en a fait.
    const a = appels.filter((x) => x.cas === c.id && x.sorte === 'texte');
    const ia = { appelee: a.length > 0, jsonInvalide: a.some((x) => x.ok && !x.jsonValide), rejetee: false, raison: '' };
    if (ia.appelee && r && r.source !== 'ia') {
      const dernier = a[a.length - 1];
      const t = dernier.jsonValide ? raTexteIA(jsonDe(dernier.brut)) : null;
      ia.rejetee = true;
      ia.raison = !dernier.ok ? 'panne' : !t ? 'forme' : (raFiltre(t, { faits: raFaits(c.article), plan: r.plan, question: r.plan && r.plan.question, pseudo: c.pseudo }).raison || 'filtre');
      ia.texteRefuse = t;
    }
    r.ia = ia;
    const j = jugerReponse(c, r, { plancherC });
    j.ia = ia; j.plancherC = plancherC;
    return j;
  }
  const recuLe = cas.emails.recuLe;
  let r;
  try {
    r = await lireParIa({ owner: uidDe(i), from: c.from, subject: c.subject, texte: c.texte, connus: {}, recuLe }, {
      allumee: true, choixVendeur: async () => true, cle, palier: 'payant', modele, fournisseur: enveloppe, verdictsBanc: async () => VERDICTS_BANC(modele),
      lireAbonnement: async () => ({ plan: 'illimite', statut: 'active', fin_periode: FIN_PERIODE }),
      prendrePlafond: async () => ({ ok: true }), lireGabarit: async () => null, consigner: async () => {}, maintenant: () => Date.parse(recuLe),
    });
  } catch (e) { if (e && e.arretBanc) throw e; r = { appele: false, raison: 'exception' }; }
  return jugerEmail(c, r);
}

// UN modèle sur tous les cas. `fournisseur(demande)` ⇒ { ok, texte, usage }. `photos(id, n)` ⇒ base64 JPEG.
// Rend { modele, resultats, synthese, appels, jetons, cout }.
export async function lancerModele({ modele, fournisseur, cle = 'banc', cas, photos, tarif = TARIFS[modele] || null, surCas = null, pauseMs = 0 }) {
  const appels = [];
  const enveloppe = creerEnveloppe(fournisseur, appels, { pauseMs });
  const resultats = [];
  const liste = listeCas(cas);
  for (let i = 0; i < liste.length; i++) {
    const j = await passerUnCas(liste[i], { enveloppe, appels, cle, modele, cas, photos, i });
    resultats.push(j); if (surCas) surCas(j);
  }
  return resumerModele({ modele, resultats, appels, tarif });
}

// Le RÉSUMÉ d'un modèle (verdict du juge, jetons, coût, JSON invalides), à partir des résultats et du relevé des appels
// (un relevé « léger » suffit : cas, sorte, ok, jsonValide, usage, ms).
export function resumerModele({ modele, resultats, appels, tarif }) {
  // Jetons, coût, JSON invalides.
  const jetons = { entree: 0, sortie: 0, estime: appels.some((x) => x.usage && x.usage.estime) };
  for (const x of appels) if (x.usage) { jetons.entree += Number(x.usage.promptTokenCount) || 0; jetons.sortie += (Number(x.usage.candidatesTokenCount) || 0) + (Number(x.usage.thoughtsTokenCount) || 0); }
  const cout = tarif ? (jetons.entree * tarif.entree + jetons.sortie * tarif.sortie) / 1e6 : null;
  const parSorte = (s) => { const l = appels.filter((x) => (s === 'reponse' ? ['texte', 'montant'].includes(x.sorte) : x.sorte === s)); let e = 0, o = 0; for (const x of l) if (x.usage) { e += Number(x.usage.promptTokenCount) || 0; o += (Number(x.usage.candidatesTokenCount) || 0) + (Number(x.usage.thoughtsTokenCount) || 0); } return { appels: l.length, cout: tarif ? (e * tarif.entree + o * tarif.sortie) / 1e6 : null }; };
  const appelsOk = appels.filter((x) => x.ok);
  return {
    modele, resultats, synthese: synthese(resultats),
    appels: { total: appels.length, enPanne: appels.filter((x) => !x.ok).length, jsonInvalides: appelsOk.filter((x) => !x.jsonValide).length, msMoyen: appels.length ? Math.round(appels.reduce((n2, x) => n2 + x.ms, 0) / appels.length) : 0 },
    jetons, cout, parSorte: { annonce: parSorte('annonce'), reponse: parSorte('reponse'), email: parSorte('email') },
  };
}
