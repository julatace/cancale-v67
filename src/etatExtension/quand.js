// ── src/etatExtension/quand.js — « hier à 18:02 », jour et heure de PARIS (sorti de FeuilleVoyant.jsx le 1er janv. 2027 : la feuille et la
// notification « extension en ligne » disent l'heure de la même façon).
import { tr, localeCourante } from '../i18n/index.js';
import { jourDecale as jourVoisin } from '../dateParis.js';

export const heureCourte = (ms) => { try { return new Date(ms).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
// « aujourd'hui à 12:57 » · « hier à 18:02 » · « le 16 déc. à 09:08 », jour et heure de PARIS (revue de l'accueil #31), quel que soit l'appareil.
const jourParis = (t) => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t)); } catch (_) { return ''; } };
export function quandVu(ms, maintenant) {
  if (!(Number(ms) > 0)) return '';
  const h = heureCourte(ms), jour = jourParis(ms), auj = jourParis(maintenant);
  if (jour && jour === auj) return tr('voy.q.auj', { h });
  if (jour && jour === jourVoisin(auj, -1)) return tr('voy.q.hier', { h });
  if (jour && jour === jourVoisin(auj, 1)) return tr('voy.q.demain', { h });
  let d = ''; try { d = new Date(ms).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) {}
  return tr('voy.q.le', { d, h });
}
