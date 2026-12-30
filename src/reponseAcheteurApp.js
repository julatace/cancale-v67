// ── src/reponseAcheteurApp.js — RÉPONDRE AUX ACHETEURS, CÔTÉ APP (22 déc., ia-reponses-22dec) ─────────────────────────────────
// Julien (22 déc.) : « il faut que ça soit adaptable en fonction de l'article et de la personne en face ». La RÈGLE est
// src/reponseAcheteur.js (la même que l'extension, recopiée) ; ici, ce que l'app en fait SANS RIEN ENVOYER :
//   · `proposerReponse()` : la décision (raDecider, mode manuel ou auto), puis le texte — écrit par l'IA de Chrome quand elle est
//     prête (src/iaNavigateur.js, sur l'appareil, aucune clé, §2.9), PASSÉ AU FILTRE (raFiltre) ; sinon le modèle par règles.
//     Le montant d'une offre vient TOUJOURS de la règle (raNegocier), jamais de l'IA ; un montant écrit n'est retenu que lu
//     IDENTIQUE par la règle et par l'IA (raMontantRetenu).
//   · `plancherDe()` : prix mini posé à côté du N°, sinon SA règle générale, sinon rien (aucune négociation ; 23 déc.).
// Rien ici n'écrit ni n'envoie : l'envoi passe par le chemin existant (porte `peutAgir`, l'extension, ses plafonds).
import { raDecider, raFaits, raReglage, raPlancher, raConsigne, raPrompt, raTexteIA, raFiltre, raTonIa, raModele, raPromptMontant, raMontantIA,
  RAC_SCHEMA_REPONSE, RAC_SCHEMA_MONTANT } from './reponseAcheteur.js';
import { etatModele, ouvrirSession, demanderJSON, fermerSession, choisirMoteur, marquerSession } from './iaNavigateur.js';
import { apiEnLigne, etatEnLigne, identiteArticle, nouvelleGeneration } from './iaEnLigne.js';
import { etatIaEnLigne } from './iaNavigateur.js';
import { construireContexte, iacManques } from './iaContexte.js';
import { iamPrompt, iamReglesConfirmees } from './iaMemoire.js';
import { rrQuestionEnAttente } from './reponsesRapides.js';

const c100 = (v) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };

// Le plancher d'un article (centimes) : prix mini de SA fiche, sinon SA règle générale (`regle`, sur le prix affiché `prix` en
// euros), sinon null. (23 déc., Julien) L'achat + 10 % est RETIRÉ.
export function plancherDe(fiche, regle, prix) {
  const f = fiche && typeof fiche === 'object' ? fiche : {};
  return raPlancher(c100(f.min) != null ? c100(f.min) / 100 : null, regle && typeof regle === 'object' && !Array.isArray(regle) ? regle : null, prix);
}

// Une session de l'IA, seulement si elle est DÉJÀ prête (jamais un téléchargement sans SON toucher). `ia` remplaçable (bancs).
export const objetIA = (r) => (r && typeof r === 'object' && typeof r.ok === 'boolean' && ('objet' in r || 'raison' in r) ? (r.ok && r.objet && typeof r.objet === 'object' ? r.objet : null) : (r && typeof r === 'object' && !Array.isArray(r) ? r : null));
// (22 déc., revue — branchement de l'IA en ligne, src/iaEnLigne.js) LE MOTEUR, par `choisirMoteur` : l'IA de Chrome PRÊTE ⇒
// Chrome ; sinon l'IA en ligne si l'abonné l'a (active, branchée) ; sinon les règles. Chrome en panne pendant le tour ⇒ en ligne
// (s'il l'a). Une Chrome « à télécharger » ne compte pas : jamais un téléchargement sans SON toucher. Les deux sorties passent
// par les MÊMES contrôles (raTexteIA, raFiltre, montant de la règle). `iaEnLigne` : { actif, entetes, fetcher } (bancs : faux).
const lireJson = (t) => { const x = String(t == null ? '' : t), a = x.indexOf('{'), b = x.lastIndexOf('}'); if (a < 0 || b <= a) return null; try { const o = JSON.parse(x.slice(a, b + 1)); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (_) { return null; } };
async function tourEnLigne(iaEnLigne, systeme, texte, schema, article, generation = null) {
  let s = null;
  try {
    // La CONSIGNE est celle du serveur (sorte « reponse ») : la nôtre (profil, ton, langue) part comme MÉMOIRE du vendeur, le
    // texte (faits, fil, action fixée par la règle) comme données ; l'article = la conversation (`conv:<id>`, vérifiée chez lui).
    const api = apiEnLigne({ sorte: 'reponse', article: identiteArticle({ conversation: article }), memoire: systeme, fetcher: iaEnLigne.fetcher, entetes: iaEnLigne.entetes, generation });
    s = await api.create();
    return lireJson(await s.prompt(texte, { responseConstraint: schema }));
  } catch (_) { return null; }
  finally { try { if (s) s.destroy(); } catch (_) {} }
}
async function demanderIA(ia, systeme, texte, schema, langue, iaEnLigne = null, article = '', generation = null) {
  const I = ia || { etatModele, ouvrirSession, demanderJSON, fermerSession };
  let etat = 'absente'; try { etat = await I.etatModele({ langue }); } catch (_) {}
  const enLigne = !!(iaEnLigne && iaEnLigne.actif === true);
  const moteur = choisirMoteur({ etatChrome: etat === 'disponible' ? 'disponible' : 'absente', enLigne });
  if (moteur === 'chrome') {
    let s = null, objet = null;
    // demanderJSON (src/iaNavigateur.js) rend { ok, objet } : l'objet seul ; un refus (« panne », « forme ») = null, jamais l'enveloppe.
    try { s = marquerSession(await I.ouvrirSession({ systeme, langue }), { sorte: 'reponse', article: identiteArticle({ conversation: article }) }); if (s) objet = objetIA(await I.demanderJSON(s, texte, schema)); }
    catch (_) { objet = null; }
    finally { try { I.fermerSession(s); } catch (_) {} }
    if (objet || !enLigne) return { etat, objet, moteur: objet ? 'chrome' : null };
  }
  if (enLigne) { const objet = await tourEnLigne(iaEnLigne, systeme, texte, schema, article, generation); return { etat, objet, moteur: objet ? 'en-ligne' : null }; }
  return { etat, objet: null, moteur: null };
}
// L'IA en ligne de CET abonné (lue une fois par écran) : { actif, entetes } ; pas su ⇒ inactive (les règles, jamais un faux « oui »).
// La langue de l'acheteur par le détecteur de Chrome (`LanguageDetector`), retenue au-dessus de 80 % et parmi les 5 langues ;
// sinon null (la règle des mots, puis la langue du vendeur). Seulement quand SON réglage « S'adapter » est allumé.
export async function langueDetecteeDe(texte, w = (typeof window !== 'undefined' ? window : globalThis)) {
  try {
    const D = w && w.LanguageDetector; if (!D || typeof D.create !== 'function') return null;
    if (typeof D.availability === 'function' && (await D.availability()) !== 'available') return null;
    const d = await D.create(); const r = await d.detect(String(texte || '').slice(0, 600)); try { if (d.destroy) d.destroy(); } catch (_) {}
    const b = Array.isArray(r) ? r[0] : null; const l = b ? String(b.detectedLanguage || '').slice(0, 2) : '';
    return b && Number(b.confidence) >= 0.8 && ['fr', 'en', 'es', 'it', 'de'].includes(l) ? l : null;
  } catch (_) { return null; }
}
// (29 déc., revue messages n° 42) L'ÉTAT lu une fois pour plusieurs conversations : gardé 3 min, une seule lecture en vol partagée
// (30 conversations parcourues = 1 appel, plus 30). Une lecture ratée n'est pas gardée (la suivante relit).
const ETAT_IA_MS = 3 * 60000;
let etatIaGarde = null;   // { cle, at, promesse }
export async function iaEnLigneDe(entetes, fetcher) {
  let cle = ''; try { cle = JSON.stringify(entetes || null); } catch (_) { cle = String(Math.random()); }
  const g = etatIaGarde;
  if (!fetcher && g && g.cle === cle && Date.now() - g.at < ETAT_IA_MS) return g.promesse;
  const garde = { cle, at: Date.now(), promesse: null };
  garde.promesse = etatEnLigne({ entetes, fetcher }).catch(() => null).then((j) => {
    if (j == null && etatIaGarde === garde) etatIaGarde = null;
    return { actif: etatIaEnLigne(j, 'reponse') === 'credit', entetes, fetcher };
  });
  if (!fetcher) etatIaGarde = garde;
  return garde.promesse;
}

// LA PROPOSITION pour une conversation (rien n'est envoyé).
//   o : { mode ('manuel'|'auto'), conv, messages [{deMoi, texte}], article { titre, marque, taille, etat, prix (€), description },
//         pseudo, enLigne (true = PROUVÉE), vendue, plancherC, dejaC, reglage, signaux, deja (textes récents), ia (bancs),
//         commande, offre, autres, envois (le contexte, src/iaContexte.js), memoire + owner (SA mémoire, src/iaMemoire.js) }
//   → { plan, texte, source: 'ia'|'modele'|null, raison, iaEtat }
export async function proposerReponse(o) {
  const c = o && typeof o === 'object' ? o : {};
  const R = c.reglage || raReglage({ actif: false });
  const faits = raFaits(c.article || {});
  const ctx = { mode: c.mode === 'auto' ? 'auto' : 'manuel', conv: c.conv || 'essai', messages: c.messages, faits, enLigne: c.enLigne === true, vendue: c.vendue === true,
    plancherC: c.plancherC == null ? null : c.plancherC, dejaC: c.dejaC || [], lot: c.lot === true, reglage: R, signaux: c.signaux || {}, langueUi: c.langueUi, langueDetectee: c.langueDetectee || null };
  const a = c.article || {};
  const base = { annonce: { titre: a.titre, description: a.description, marque: a.marque, taille: a.taille, etat: a.etat, matiere: a.matiere, couleurs: a.couleurs, photos: a.photos, prix: a.prix },
    plancherC: ctx.plancherC, commande: c.commande, offre: c.offre, messages: c.messages, autres: c.autres, envois: c.envois };
  ctx.manques = iacManques(rrQuestionEnAttente(Array.isArray(c.messages) ? c.messages.filter((m) => m && String(m.texte || '').trim()) : []), construireContexte(base));
  let plan = raDecider(ctx);
  let iaEtat = null;
  const generation = nouvelleGeneration();   // (27 déc.) UNE réponse proposée = UNE génération (un crédit), montant relu compris
  // Un montant écrit par l'acheteur : l'IA le relit ; retenu seulement si elle lit LE MÊME (sinon : aucun montant retenu).
  if (plan.montantLu && plan.question) {   // (27 déc.) aussi quand la règle seule le rend au vendeur : l'IA peut confirmer SON montant
    const r = await demanderIA(c.ia, 'You read an amount in a message. Answer in JSON.', raPromptMontant(plan.question), RAC_SCHEMA_MONTANT, plan.langue, c.iaEnLigne, c.conv, generation);
    iaEtat = r.etat;
    plan = raDecider(Object.assign({}, ctx, { montantIaC: raMontantIA(r.objet) }));
  }
  if (plan.geste === 'au_vendeur' && plan.verifier) {
    // Aucun fait sur ce sujet : « je vérifie » (modèle sûr), et la conversation reste à lui — le sujet nommé.
    const tv = raModele({ type: 'verifier', profil: R.profil, langue: plan.langue, faits, pseudo: c.pseudo, deja: c.deja, question: plan.question });
    return { plan, texte: tv, source: tv ? 'modele' : null, raison: 'info_absente', manque: plan.manque, iaEtat };
  }
  if (plan.geste !== 'repondre' && plan.geste !== 'negocier') return { plan, texte: null, source: null, raison: plan.raison, iaEtat };
  const mem = c.memoire && c.owner ? iamPrompt(c.memoire, { type: plan.type, langue: plan.langue, question: plan.question }, c.owner, Date.now()) : '';
  const cx = construireContexte(Object.assign({}, base, { memoire: mem }));
  const r = await demanderIA(c.ia, raConsigne(R.profil, plan.langue), raPrompt({ plan, faits, messages: c.messages, pseudo: c.pseudo, profil: R.profil, deja: c.deja, contexteTexte: cx.texte }), RAC_SCHEMA_REPONSE, plan.langue, c.iaEnLigne, c.conv, generation);
  iaEtat = r.etat;
  if (r.objet) {
    const t = raTexteIA(r.objet);
    const regles = c.memoire && c.owner ? iamReglesConfirmees(c.memoire, c.owner, Date.now()) : [];
    const f0 = t ? raFiltre(t, { faits, plan, question: plan.question, pseudo: c.pseudo, regles }) : { ok: false, raison: 'forme' }, ton = f0.ok ? raTonIa(t) : '', f = ton ? { ok: false, raison: ton } : f0;   // (29 déc.) le ton de l'IA, vérifié
    if (f.ok) return { plan, texte: t, source: 'ia', moteur: r.moteur, raison: plan.raison, iaEtat };
    // Le texte de l'IA refusé par le filtre : jamais montré tel quel ; le modèle prend le relais (en manuel), rien en auto.
    if (ctx.mode === 'auto' && !plan.sansIA) return { plan, texte: null, source: null, raison: 'filtre_' + f.raison, iaEtat };
  } else if (ctx.mode === 'auto' && !plan.sansIA) return { plan, texte: null, source: null, raison: 'ia_absente', iaEtat };
  const t = raModele({ type: plan.type, action: plan.action, plan, profil: R.profil, langue: plan.langue, faits, pseudo: c.pseudo, deja: c.deja, question: plan.question });
  return { plan, texte: t, source: t ? 'modele' : null, raison: t ? plan.raison : 'modele_absent', iaEtat };
}
