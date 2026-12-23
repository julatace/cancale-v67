// ════════════════════════════════════════════════════════════════════════
//  « PUBLIER TOUT SEUL » (22 déc. 2026, 18 h — décision écrite de Julien : « je veux que l'IA donne un prix cohérent pour
//  poster un article… toute la publication peut être 100 % autonome »). Règle PURE, exécutée par scripts/audit-publier-seul.cjs.
//   · UN réglage PAR COMPTE (`vrm_publier_reglages.seul`, ['vinted:123']), ÉTEINT par défaut, rangé dans Réglages → Mise en
//     ligne, écrit sur SON toucher seulement.
//   · L'offre qui ouvre l'IA (`iaPermise` : 19,99 €, 24,99 €, ancien solo, propriétaire) : `publierSeulDansOffre` ;
//     Gratuit et 9,99 € ⇒ jamais ; réponse du serveur pas lue ⇒ jamais (pas su ≠ oui).
//   · Allumé, VRM publie SANS validation seulement quand TOUS les champs obligatoires sont lus ou remplis (`manquesDepot`),
//     sans doute en attente (la question du plan d'annonce), ET que le prix vient de la règle 1 (SES ventes) ou 2 (achat ×
//     SA marge) — jamais d'une estimation de l'IA seule (src/publier/prixDepart.js `SOURCES_AUTONOMES`).
//   · Sinon : un BROUILLON gardé, avec UN SEUL champ à compléter, et VRM le dit.
//   · La publication passe par la file EXISTANTE (`vrm_aussi_file`) : l'extension l'exécute dans SES plafonds (actions par
//     heure, arrêt au captcha, compte de l'onglet). Rien de neuf côté extension.
//   · Le JOURNAL dit d'où vient chaque champ : 'lu' (photos ou texte), 'saisi', 'regles', 'ventes', 'marge' — jamais le moteur
//     d'IA (la source de l'IA n'est jamais affichée).
//   · Annuler en un toucher : la tâche retirée de la file tant qu'elle n'est pas partie ; partie ⇒ « Modifier » ou « Masquer ».
// ════════════════════════════════════════════════════════════════════════
// (23 déc., intégration IA) LA porte de l'IA, la seule : `iaPermise(planIaDe(réponse du serveur))` (plan-regle.js).
import { iaPermise, planIaDe } from '../../api/_lib/plan-regle.js';
import { SOURCES_AUTONOMES } from './prixDepart.js';
import { ouiVautPour } from './prixAccord.js';
import { cleNum } from '../../api/_lib/numerotation.js';   // (23 déc.) deux N° se comparent par cleNum (§5 : « 007 » = « 7 », « B007 » = « B7 »)

export const CLE_JOURNAL_SEUL = 'vrm_publier_seul_journal';
export const JOURNAL_MAX = 60;
// Les champs obligatoires d'une publication, dans l'ordre où UN SEUL est demandé (le premier qui manque).
export const ORDRE_CHAMPS_SEUL = Object.freeze(['photos', 'categorie', 'marque', 'taille', 'etat', 'titre', 'description', 'couleurs', 'colis', 'prix']);
export const PROVENANCES = Object.freeze(['lu', 'saisi', 'regles', 'ventes', 'marge']);

// LA PORTE DE PLAN. `abo` : la réponse du serveur reçue par l'app ({ ok, plan, obligatoire }).
export function publierSeulDansOffre(abo) {
  if (!abo || typeof abo !== 'object' || abo.ok === false) return Object.freeze({ ok: false, raison: 'pas-su' });
  const plan = planIaDe(abo);
  if (plan == null) return Object.freeze({ ok: false, raison: abo.obligatoire === true ? 'pas-su' : 'offre' });
  return iaPermise(plan) ? Object.freeze({ ok: true, raison: null }) : Object.freeze({ ok: false, raison: 'offre' });
}

// Le réglage de CE compte (`seul` : liste 'site:compte'). Forme fausse ⇒ éteint.
export function publierSeulAllume(reglages, site, compte) {
  const l = reglages && Array.isArray(reglages.seul) ? reglages.seul : [];
  return !!site && !!compte && l.includes(String(site) + ':' + String(compte));
}

// LA DÉCISION. Entrées :
//   offre     `publierSeulDansOffre(...)`        allume   le réglage de CE compte (booléen)
//   manque    les champs obligatoires vides (`manquesDepot(...).manque`)
//   doute     la question en attente du plan d'annonce (null si aucune) — un doute n'est jamais tranché seul
//   prix      la sortie de `prixDepart` (source, aVerifier)
// Rend { geste: 'publier' | 'prix' | 'brouillon' | 'rien', champ?, raison }.
//   (23 déc., article-pilote — Julien : « sauf pour le prix : l'IA demandera "Tu es d'accord avec ce prix ?" ») :
//   prixOui   le prix sur lequel il a dit « Oui » (null : pas encore)   prixActuel  le prix du champ (défaut : prix.prix)
//   prixSeul  `prixPoseSeulPermis(...)` (src/publier/prixAccord.js) : « Valider le prix » éteint par LUI, prix sûr, au-dessus du plancher
// Tout est prêt mais aucun « Oui » sur CE prix ⇒ { geste: 'prix' } : LA question, jamais une publication.
export function decisionPublierSeul({ offre = null, allume = false, manque = [], doute = null, prix = null, prixOui = null, prixActuel, prixSeul = false } = {}) {
  if (!offre || offre.ok !== true) return { geste: 'rien', raison: offre && offre.raison ? offre.raison : 'pas-su' };
  if (allume !== true) return { geste: 'rien', raison: 'eteint' };
  const l = (Array.isArray(manque) ? manque : []).map(String);
  const premier = ORDRE_CHAMPS_SEUL.find((k) => l.includes(k)) || l[0];
  if (premier) return { geste: 'brouillon', champ: premier, raison: 'champ' };
  if (doute) return { geste: 'brouillon', champ: String(doute.champ || (doute.type === 'defaut' ? 'defauts' : 'categorie')), raison: 'doute' };
  const actuel = prixActuel !== undefined ? prixActuel : prix && prix.prix;
  if (actuel == null || String(actuel).trim() === '') return { geste: 'brouillon', champ: 'prix', raison: 'prix' };
  if (ouiVautPour(prixOui, actuel)) return { geste: 'publier', raison: 'oui' };
  if (prixSeul === true && prix && SOURCES_AUTONOMES.includes(prix.source) && ouiVautPour(prix.prix, actuel)) return { geste: 'publier', raison: 'prix-seul' };
  return { geste: 'prix', champ: 'prix', raison: prix && prix.source === 'ia' ? 'prix-estime' : 'accord' };
}

// D'où vient chaque champ, pour le journal. `marques` : { champ: 'sur' | 'verifier' } posées par VRM ; `saisis` : Set des champs
// qu'IL a écrits ; `prixSource` : 'ventes' | 'marge'. Le moteur d'IA n'est JAMAIS une provenance.
export function provenances({ champs = {}, marques = {}, saisis = new Set(), prixSource = null } = {}) {
  const out = {};
  for (const [k, v] of Object.entries(champs || {})) {
    if (v == null || String(v).trim() === '' || (Array.isArray(v) && !v.length)) continue;
    if (k === 'prix') { out.prix = saisis.has('prix') ? 'saisi' : SOURCES_AUTONOMES.includes(prixSource) ? prixSource : 'regles'; continue; }
    out[k] = saisis.has(k) ? 'saisi' : marques[k] === 'sur' || marques[k] === 'verifier' ? 'lu' : 'regles';
  }
  return out;
}

// Une entrée ajoutée au journal (les plus récentes d'abord, au plus JOURNAL_MAX). Rend la nouvelle liste.
export function noterJournalSeul(journal, entree) {
  const l = Array.isArray(journal) ? journal.filter((x) => x && typeof x === 'object') : [];
  const e = { at: String(entree && entree.at || new Date().toISOString()), numero: String(entree && entree.numero || ''), geste: entree && (entree.geste === 'publier' || entree.geste === 'prix') ? entree.geste : 'brouillon',   // 'prix' (23 déc.) : le prix posé par VRM sans sa question
   
    ...(entree && entree.champ ? { champ: String(entree.champ) } : {}), ...(entree && entree.prixSeul === true ? { prixSeul: true } : {}), compte: String(entree && entree.compte || ''),
    champs: Object.fromEntries(Object.entries((entree && entree.champs) || {}).filter(([, p]) => PROVENANCES.includes(p))) };
  return [e, ...l.filter((x) => !(cleNum(x.numero) === cleNum(e.numero) && x.geste === e.geste))].slice(0, JOURNAL_MAX);
}
