// ── UNE PHRASE PAR ÉCRAN (2 nov., liste D2 : « chaque écran dit en UNE phrase
// ce qu'on y fait, et UN geste principal visible »).
// Une source pour la phrase d'en-tête de chaque écran : l'app la pose sous le
// grand titre (`data-phrase-ecran`, composant `PhraseEcran`), le banc la lit ici
// et vérifie qu'elle est courte et sans jargon. Elle dit ce qu'on FAIT, jamais
// comment marche l'outil (« capté », « relu », « sync »… sont interdits : JARGON).
//
// Historique : (2 nov., 22 h) Ma journée, Ventes et Colis n'avaient plus de phrase
// (maquette Fusion) ; (3 nov.) Annonces, Messages et Paramètres non plus (Julien
// « DÉTESTE les textes explicatifs »).
// ⚠️ (8 nov., Julien : « TOUT DOIT être parfait, on doit mieux comprendre chaque
// onglet, chaque bouton » — des vendeurs vont payer, un nouveau venu doit
// comprendre chaque écran sans aide) LA PHRASE REVIENT, MAIS UNE SEULE et de
// 10 mots au plus : ce qu'on fait ici et le geste principal. Pas un paragraphe,
// pas de « pourquoi » (il vit derrière « ⓘ »). Pour la retirer à nouveau :
// vider l'entrée ici, rien d'autre à toucher (récit : docs/passation/2026-11-08-clarte.md).
import { motsVendeur } from './profilVendeur.js';
export const ECRANS_SANS_PHRASE = [];
export const PHRASES_ECRAN = {
  journee: 'Ce qui t’attend aujourd’hui, le plus pressé en haut.',
  get annonces() { return `${motsVendeur().Tes} en ligne : numéro, prix d’achat, offres.`; },
  ventes: 'Tes ventes de tous les sites, et l’argent qui arrive.',
  colis: 'Imprime les bordereaux, dépose tes colis, retire tes achats.',
  messages: 'Réponds à tes acheteurs et à leurs offres.',
  achats: 'Ce que tu as acheté : en route, reçu, prix payé.',
  emails: 'Les e-mails de tes plateformes, rangés : codes, bordereaux, ventes.',
  compta: 'Ce que tu as vendu, reçu, gagné, et à déclarer.',
  dashboard: 'Ce qui se vend le mieux, et à quel prix.',
  get garage() { return `Où est rangé${motsVendeur().e} ${motsVendeur().chaque.toLowerCase()} : cherche un N°.`; },
  settings: 'Relie tes comptes et ta boîte e-mail, règle VRM.',
  communaute: 'La carte des revendeurs VRM, et tes groupes.',
};
// (11 nov., lot DJ2) Julien : « tout le monde ne vend pas des sneakers ». Les phrases
// qui disent « paire » ont leur forme « article » (écrite en entier : l'accord change),
// montrée à tout vendeur qui n'a pas choisi Sneakers seules (`vend` de src/profilVendeur.js).
export const PHRASES_ECRAN_ARTICLES = {
  annonces: 'Tes articles en ligne : numéro, prix d’achat, offres.',
  garage: 'Où est rangé chaque article : cherche un N°.',
};
// (11 déc.) « article » pour tous, Sneakers compris : `vend` reste dans la signature, il ne choisit plus le mot.
export const phraseEcranPour = (cle, _vend) => (PHRASES_ECRAN_ARTICLES[cle] !== undefined && PHRASES_ECRAN[cle] ? PHRASES_ECRAN_ARTICLES[cle] : PHRASES_ECRAN[cle]);
// (13 déc., constat 32 — mesuré en anglais : « La carte des revendeurs VRM, et tes groupes. » à côté de « Map not read »)
// Dans une autre langue que le français, la phrase vient du dictionnaire (`l13.pe.{cle}`, src/i18n/langues/*/langues13dec.js) ;
// en français, la source reste CE fichier (D10 de l'audit de traduction). `t` : la fonction tr() de l'app.
export const phraseEcranLangue = (cle, vend, langue = 'fr', t = null) => (
  langue !== 'fr' && typeof t === 'function' && cle && PHRASES_ECRAN[cle] ? t('l13.pe.' + cle) : phraseEcranPour(cle, vend));
export const MOTS_MAX_PHRASE = 10;
// Les mots de la machine, pas de la personne (D2/D3).
export const JARGON = /\b(capt[ée]e?s?|captur\w*|harvest|payload|sync\w*|synchro\w*|relu[es]?|relire|moisson\w*|scrap\w*|fetch\w*|api)\b/i;
