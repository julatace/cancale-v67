// ════════════════════════════════════════════════════════════════════════════
//  LE BONJOUR ET LA DATE DE MA JOURNÉE, DANS SA LANGUE (16 déc., onboarding)
//  « Bon après-midi · mercredi 16 décembre » était écrit en dur en français : un
//  vendeur en anglais le lisait tel quel en haut d'Aujourd'hui. Le bonjour passe
//  par tr() ; la date reste « mercredi 1er décembre » en français (le « 1er » du
//  2 nov.), et suit Intl dans les autres langues.
// ════════════════════════════════════════════════════════════════════════════
import { tr, langueCourante, date as dateIntl } from './i18n/index.js';

export const salutation = (h) => tr(h < 12 ? 'salut.matin' : h < 18 ? 'salut.apresMidi' : 'salut.soir');

// Les bonjours de toutes les langues : l'instantané de Ma journée retire le bonjour pour garder le prénom seul.
export const SALUTS_TOUTES_LANGUES = /^(Bonjour|Bon après-midi|Bonsoir|Good morning|Good afternoon|Good evening|Buenos días|Buenas tardes|Buenas noches|Buongiorno|Buon pomeriggio|Buonasera|Guten Morgen|Guten Tag|Guten Abend)[,!]?\s*/;

export const dateDuJour = (d, dateJourFr) => {
  if (langueCourante() === 'fr' && typeof dateJourFr === 'function') return dateJourFr(d);
  return dateIntl(d, { weekday: 'long', day: 'numeric', month: 'long' });
};
