// ══════════════════════════════════════════════════════════════════════════
// LES CAS CLIENTS PUBLICS — VIDE (24 déc., prop. 93 ; CLAUDE.md §2.3 : « n'invente jamais de données »)
// ══════════════════════════════════════════════════════════════════════════
// Ce fichier est le MODÈLE. Tant que la liste est vide, AUCUNE page « cas client » n'existe (ni page, ni lien, ni plan du
// site). Une page ne se publie qu'avec l'ACCORD ÉCRIT d'un vrai vendeur, et des chiffres LUS dans son compte VRM.
//
// Pour en publier un (geste de Julien, jamais d'une session sans lui) :
//   1. obtenir l'accord écrit du vendeur (un e-mail suffit : « J'accepte que VRM publie mon prénom, mes sites et ces
//      chiffres sur vrm.center ») et le GARDER ;
//   2. lire ses chiffres dans SON compte VRM (jamais estimés, jamais arrondis vers le haut) ;
//   3. ajouter une entrée ci-dessous, puis `node scripts/seo-pages-publiques.mjs` ⇒ /cas-clients/<slug>.
// Le générateur (src/seo/vitrine.js `pagesCasClients`) REFUSE une entrée sans accord daté, sans preuve rangée, sans date de
// vérification des chiffres ou avec un chiffre vide : le build casse plutôt que de publier un témoignage invérifiable.
//
// Forme d'une entrée :
//   {
//     slug: 'prenom-ville',                 // l'adresse : /cas-clients/prenom-ville (minuscules, chiffres, tirets)
//     nom: 'Prénom',                        // ce que le vendeur a accepté qu'on affiche
//     sites: 'Vinted',                      // ses sites, en clair
//     accordEcritLe: 'AAAA-MM-JJ',          // la date de son accord écrit
//     preuveAccord: 'e-mail du AAAA-MM-JJ, rangé dans …',   // où l'accord est gardé (jamais publié)
//     verifieLe: 'AAAA-MM-JJ',              // le jour où les chiffres ont été lus dans son compte
//     periode: 'novembre 2026',             // la période des chiffres
//     chiffres: [{ libelle: 'Articles vendus', valeur: '84' }],   // valeurs LUES, en texte tel qu'affiché
//     citation: 'Ses mots, exactement.',    // facultatif ; ses mots, jamais réécrits
//   }
// ══════════════════════════════════════════════════════════════════════════
export const CAS_CLIENTS = Object.freeze([]);
