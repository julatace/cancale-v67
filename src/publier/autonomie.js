// ════════════════════════════════════════════════════════════════════════════
//  L'IA FAIT TOUT SEULE, ET NE DEMANDE QU'EN CAS DE DOUTE (22 déc. 2026, annonce-complete — décision de Julien)
//  « L'IA fait TOUT seule, sans valider chaque champ, et ne le prévient QUE quand elle bloque. »
//
//   · DOUBLE VÉRIFICATION de la catégorie, de la marque et de la taille par DEUX lectures INDÉPENDANTES : l'IA sur les
//     photos, et les RÈGLES (le texte de l'étiquette lu sur l'appareil — `TextDetector` quand Chrome l'a —, ce qu'IL a tapé
//     ou dicté, le catalogue). Elles CONCORDENT ⇒ le champ est posé SÛR, sans toucher. Elles divergent, ou l'une est vide ⇒
//     DOUTE.
//   · EN CAS DE DOUTE SEULEMENT, UNE demande précise : « Prends l'étiquette en photo » (marque ou taille illisible) ; ou un
//     choix entre 2 ou 3 propositions (catégorie). Jamais une valeur devinée.
//   · UN DÉFAUT repéré (src/publier/defauts.js) n'est jamais écrit sans SON toucher : il devient la question de l'annonce.
//   · Tout est sûr ⇒ « Prêt à publier » directement (résumé + « Modifier »), le pas à pas reste pour la 1re fois et sur demande.
//   · Une SÉRIE : N annonces prêtes ; seules celles qui ont un doute remontent, UNE notification les regroupe.
//   · Le prix proposé (src/publier/prixDepart.js) est posé comme les autres champs, marqué « proposé » ; il ne bloque jamais.
// Module PUR, exécuté par scripts/audit-autonomie.cjs.
// ════════════════════════════════════════════════════════════════════════════
import { defautsEnAttente } from './defauts.js';

export const CHAMPS_DOUBLES = Object.freeze(['categorie', 'marque', 'taille']);
export const CHOIX_MAX = 3;
const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/\s*[>›]\s*/g, ' > ').replace(/\s+/g, ' ').trim();
const court = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const feuille = (c) => { const l = String(c || '').split(/\s*[>›]\s*/).filter(Boolean); return norm(l[l.length - 1] || ''); };
const taillePropre = (t) => norm(t).replace(',', '.').replace(/^(taille|pointure|t|eu|fr|size)\s*/, '');

// Deux valeurs disent-elles la même chose ? (catégorie : le même chemin, ou la même feuille ; taille : 42 = 42,0 = « EU 42 »)
export function concordent(champ, a, b) {
  if (!court(a, 200) || !court(b, 200)) return false;
  if (champ === 'categorie') return norm(a) === norm(b) || (!!feuille(a) && feuille(a) === feuille(b) && (norm(a).endsWith(norm(b)) || norm(b).endsWith(norm(a))));
  if (champ === 'taille') { const x = Number(taillePropre(a)), y = Number(taillePropre(b)); return Number.isFinite(x) && Number.isFinite(y) ? x === y : taillePropre(a) === taillePropre(b); }
  return norm(a) === norm(b);
}

// LA DOUBLE LECTURE d'un champ. `ia` : la valeur de l'IA ; `regles` : la valeur (ou les candidates) des règles ; `saisi` : la sienne.
// Rend { valeur, sur: true, par } — ou { doute: true, propositions: [..], question }.
export function doubleLecture(champ, { ia = '', regles = '', saisi = '' } = {}) {
  if (court(saisi, 200)) return { valeur: court(saisi, 200), sur: true, par: 'saisi' };            // la sienne : jamais remise en doute
  const lr = (Array.isArray(regles) ? regles : [regles]).map((x) => court(x, 200)).filter(Boolean);
  const vi = court(ia, 200);
  if (vi && lr.length === 1 && concordent(champ, vi, lr[0])) return { valeur: vi, sur: true, par: 'deux' };
  // (1er janv. 2027, capture de Julien) UNE seule lecture a parlé, aucune ne la contredit : elle se POSE « à vérifier » (jamais « sûre ») —
  // avant, catégorie, marque et taille lues par l'IA seule étaient jetées et la fiche restait vide. Deux lectures qui se contredisent ⇒ la question.
  const seule = vi && !lr.length ? vi : !vi && lr.length === 1 ? lr[0] : '';
  const propositions = [];
  for (const x of [vi, ...lr]) if (x && !propositions.some((y) => concordent(champ, x, y) || norm(x) === norm(y))) propositions.push(x);
  if (champ === 'categorie') return { doute: true, seule, propositions: propositions.slice(0, CHOIX_MAX), question: propositions.length >= 2 ? 'choix-categorie' : 'categorie' };
  return { doute: true, seule, propositions: [], question: 'etiquette' };                                    // marque, taille : jamais devinées
}

// LE PLAN d'une annonce. `lectures` : { categorie: { ia, regles, saisi }, marque: {…}, taille: {…} } ; `defauts` : les défauts
// proposés ; `requis` : les champs dont CETTE catégorie a besoin (taille absente de certaines catégories).
// Rend { pret, champs: { k: { valeur, sur, par } }, question: null | { type, champ?, propositions?, defaut? }, doutes: [k] }.
const ORDRE_QUESTIONS = ['etiquette', 'choix-categorie', 'categorie', 'defaut'];
export function planAnnonce({ lectures = {}, defauts = [], requis = CHAMPS_DOUBLES } = {}) {
  const champs = {}; const doutes = []; const seules = {}; const questions = [];
  for (const k of CHAMPS_DOUBLES) {
    if (!requis.includes(k)) continue;
    const r = doubleLecture(k, lectures[k] || {});
    if (r.doute) { doutes.push(k); if (r.seule) seules[k] = r.seule; questions.push({ type: r.question, champ: k, propositions: r.propositions }); }
    else champs[k] = r;
  }
  const att = defautsEnAttente(defauts);
  if (att.length) questions.push({ type: 'defaut', defaut: att[0] });
  // UNE question à la fois : l'étiquette (elle répond à la marque ET à la taille), puis la catégorie, puis le défaut.
  questions.sort((a, b) => ORDRE_QUESTIONS.indexOf(a.type) - ORDRE_QUESTIONS.indexOf(b.type));
  const question = questions[0] || null;
  if (question && question.type === 'etiquette') question.champs = questions.filter((q) => q.type === 'etiquette').map((q) => q.champ);
  // (2 janv. 2027) La question qui reste une fois la catégorie choisie par VRM (src/publier/categorieSeuleApp.js) : un défaut, ou rien.
  const apresCategorie = questions.find((q) => q.champ !== 'categorie') || null;
  return { pret: !question, champs, question, doutes, seules, apresCategorie };
}

// Le pas à pas : complet la 1re fois et sur demande ; sinon, tout sûr ⇒ « Prêt à publier » directement.
export function vueApresAnalyse({ plan, premiereFois = false, demande = false } = {}) {
  if (premiereFois || demande) return 'pas-a-pas';
  return plan && plan.pret ? 'pret' : 'question';
}

// LA SÉRIE : seules les annonces avec un doute remontent ; UNE notification les regroupe (jamais une par annonce).
// `plans` : [{ id, plan }]. Rend { prets: [id], aRevoir: [{ id, question }], notification: null | { n, ids } }.
export function bilanSerie(plans) {
  const prets = [], aRevoir = [];
  for (const x of Array.isArray(plans) ? plans : []) { if (!x || !x.plan) continue; if (x.plan.pret) prets.push(x.id); else aRevoir.push({ id: x.id, question: x.plan.question }); }
  return { prets, aRevoir, notification: aRevoir.length ? { n: aRevoir.length, ids: aRevoir.map((x) => x.id) } : null };
}
