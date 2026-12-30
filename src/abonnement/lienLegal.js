// (29 déc. 2026, revue de l'écran Abonnement) Les conditions de vente DANS LA LANGUE DE VRM, à côté des cases de paiement :
// public/legal/<langue>/cgv.html existe en en, es, it, de (mêmes ancres #risques, #retractation) ; le français reste à la racine.
import { langueCourante, LANGUES } from '../i18n/index.js';
export const lienCgv = (ancre = '', l = langueCourante()) => `/legal/${l && l !== 'fr' && LANGUES.includes(l) ? l + '/' : ''}cgv.html${ancre}`;
