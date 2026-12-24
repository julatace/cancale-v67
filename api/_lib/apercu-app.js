// ── api/_lib/apercu-app.js — L'APERÇU DE L'APP COMPLÈTE, DANS L'EXTENSION, À 9,99 € VINTED (24 déc. 2026) ──────────────────
// Julien, 24 déc. : l'offre à 9,99 € Vinted n'a plus que l'extension (branche claude/essentiel-extension-24dec, `porteeApp`
// = 'extension') ; son panneau montre un PETIT aperçu de ce que l'app complète débloquerait (bénéfice, stock, statistiques),
// flouté et inerte, avec « Passer à 19,99 € ».
//
// ⚠️ AUCUNE DONNÉE, AUCUN CALCUL RÉSERVÉ À 19,99 € n'est envoyé : l'aperçu est fait de FORMES NEUTRES, les mêmes pour tout le
// monde (un chiffre masqué, trois lignes vides, une courbe de décor). Rien n'est lu de la base pour le bâtir : ni ventes, ni
// stock, ni bénéfice. Les points de la courbe sont un DESSIN fixe (`COURBE_DECOR`), jamais une série du vendeur.
//   · Montré seulement quand la portée de l'app est 'extension' (`corps.droits.app`, écrite par `droitsDuPlan(plan, site)` —
//     api/_lib/plan-regle.js de la branche essentiel). Toute autre portée, ou pas su ⇒ `null` (le panneau ne montre rien).
//   · Le prix du bouton : `PRIX_PRO_CENTIMES` (api/_lib/plan-offres.js, LA valeur), jamais recopié à la main.
//   · Les textes viennent des fichiers de traduction de l'app (src/i18n/langues/*/finEssai.js) : une source, cinq langues.
// Le panneau de l'extension le dessine (spécification : docs/passation/2026-12-24-fin-essai-apercu-extension.md).
// JS pur : scripts/audit-apercu-app-extension.cjs l'exécute.
import { PRIX_PRO_CENTIMES } from './plan-offres.js';
import fr from '../../src/i18n/langues/fr/finEssai.js';
import en from '../../src/i18n/langues/en/finEssai.js';
import es from '../../src/i18n/langues/es/finEssai.js';
import it from '../../src/i18n/langues/it/finEssai.js';
import de from '../../src/i18n/langues/de/finEssai.js';

export const PORTEE_APERCU_APP = 'extension';
export const OFFRE_APERCU_APP = 'pro';
export const LIEN_APERCU_APP = 'https://vrm.center/?tab=settings&reglage=abonnement';
// Le dessin de la courbe (fractions de hauteur, de gauche à droite) : un décor, le même pour tous — pas une donnée.
export const COURBE_DECOR = Object.freeze([0.32, 0.44, 0.38, 0.58, 0.5, 0.7, 0.64]);
export const TUILES_APERCU_APP = Object.freeze([
  Object.freeze({ cle: 'benefice', icone: 'cash', forme: 'chiffre' }),
  Object.freeze({ cle: 'stock', icone: 'box', forme: 'liste', lignes: 3 }),
  Object.freeze({ cle: 'statistiques', icone: 'chart', forme: 'courbe', points: COURBE_DECOR }),
]);
const LOCALES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };
const SOURCES = { fr, en, es, it, de };

const prixDit = (centimes, locale) => {
  try { return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(centimes / 100); }
  catch (_) { return `${(centimes / 100).toFixed(2).replace('.', ',')} €`; }
};
// Les textes de chaque langue, le prix posé dans « Passer à {prix} ».
export function textesApercuApp() {
  const out = {};
  for (const [l, s] of Object.entries(SOURCES)) {
    const prix = prixDit(PRIX_PRO_CENTIMES, LOCALES[l]);
    out[l] = { titre: s['apercuext.titre'], benefice: s['apercuext.benefice'], stock: s['apercuext.stock'], statistiques: s['apercuext.statistiques'],
      passer: String(s['apercuext.passer'] || '').replace('{prix}', prix), pourquoi: s['apercuext.pourquoi'] };
  }
  return out;
}

// L'aperçu pour la réponse `mode=abonnement`, ou null. `corps` : la réponse elle-même (on n'y lit que `droits.app`).
export function apercuAppDe(corps) {
  const app = corps && corps.droits && typeof corps.droits === 'object' ? corps.droits.app : undefined;
  if (app !== PORTEE_APERCU_APP) return null;
  return Object.freeze({ version: 1, flou: true, inerte: true, tuiles: TUILES_APERCU_APP, cible: OFFRE_APERCU_APP,
    prix: Object.freeze({ centimes: PRIX_PRO_CENTIMES, devise: 'EUR' }), lien: LIEN_APERCU_APP, textes: textesApercuApp() });
}
// La réponse, l'aperçu ajouté (une seule entrée : `apercuApp`). Rien d'autre n'est touché.
export function avecApercuApp(corps) {
  if (!corps || typeof corps !== 'object') return corps;
  return { ...corps, apercuApp: apercuAppDe(corps) };
}
