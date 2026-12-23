// ── src/ebay/innovTextes.js — les textes des chantiers eBay du 23 déc. (lot ebay-innov) : Europe par pays, plusieurs
// tailles, qualité d'annonce, titre pour la recherche, envoi hors Union européenne. Chargés par la page qui s'en sert
// (`ajouterTextes`, comme src/natif/RangeesFines.jsx) : aucun agrégateur de langue touché.
import { ajouterTextes } from '../i18n/index.js';
import fr from '../i18n/langues/fr/ebayInnov.js';
import en from '../i18n/langues/en/ebayInnov.js';
import es from '../i18n/langues/es/ebayInnov.js';
import it from '../i18n/langues/it/ebayInnov.js';
import de from '../i18n/langues/de/ebayInnov.js';

let fait = false;
export function textesInnov() { if (fait) return; fait = true; ajouterTextes({ fr, en, es, it, de }); }
