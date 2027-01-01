// ═══════════════════════════════════════════════════════════════════════════
// « TOUT ARRÊTER » — UNE RÈGLE, UN ÉTAT (1er janv. 2027, v20-reglages) — pure
// ═══════════════════════════════════════════════════════════════════════════
// Trois portes (Discrétion, Mode vacances, Rythme des comptes), la feuille du voyant, la page Extension, la bande de
// l'app, les boutons grisés et le serveur lisent CET état et écrivent par CES fonctions. Mesuré avant : un arrêt posé
// depuis l'extension (`ta` de sa ligne) n'était pas lu par Mode vacances (« Les automatisations tournent »), ni par la
// bande de l'app, ni par les automatisations eBay du serveur, qui continuaient ; « Reprendre » de la feuille du voyant
// était daté de maintenant et perdait contre une horloge en avance.
// Les sources, la plus RÉCENTE gagne — la règle de l'extension (`toutArreteDepuis`, background.js) :
//   l'app (`vinted_discretion.tout`) · chaque navigateur (`ta`) · Rythme des comptes (`vrm_securite_comptes.evts`).
// Exécuté par scripts/audit-tout-arreter.cjs.
// ═══════════════════════════════════════════════════════════════════════════
import { toutArreteDe, heureReprise } from './jaugeActions.js';
import { arretDeTous, poserArret } from './securiteComptes.js';

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

// Les lignes des navigateurs telles que lues en dernier (null : pas encore lues) : la porte des gestes et un bouton hors
// d'un écran abonné jugent avec elles aussi. L'écrivain : `useArretTout`.
let dernieres = null;
export const lignesArret = () => dernieres;
export function noterLignesArret(rows) { if (Array.isArray(rows) && rows !== dernieres) { dernieres = rows; return true; } return false; }

// { on, at, vacances, source, nav, ap, v, pub }. `vacances` : cet arrêt-là vient du mode vacances (posé à la même heure).
export function etatArret({ discretion = null, securite = null, rows = null } = {}) {
  const d = obj(discretion) || {};
  const a = toutArreteDe(rows, d.tout), s = arretDeTous(obj(securite), null);
  let e = a || { on: false, at: 0, source: 'app' };
  if (Number(s.at) > (Number(e.at) || 0)) e = { on: s.arrete === true, at: Number(s.at), source: 'app' };
  const v = obj(d.vacances);
  return { ...e, vacances: !!(e.on && v && v.on === true && Number(v.at) === Number(e.at)) };
}

// Ce qu'un toucher écrit : les DEUX clés, à la même heure. Une reprise est datée après l'arrêt vu (jamais perdue).
export function arretEcrit({ discretion = null, securite = null, rows = null }, on, { vacances = false, maintenant = Date.now() } = {}) {
  const at = on === true ? maintenant : heureReprise(etatArret({ discretion, securite, rows }), maintenant);
  const d = { ...(obj(discretion) || {}), tout: { on: on === true, at } };
  if (on === true ? vacances : obj(d.vacances)) d.vacances = { on: on === true, at };
  return { at, discretion: d, securite: poserArret(obj(securite) || {}, on === true, at) };
}

// Le serveur : les TEXTES des deux clés (`main->>…` : undefined = pas su) et les lignes des navigateurs (null = pas su).
// true = arrêté · false = en marche · null = pas su (le passage s'abstient : « pas su » ne vaut pas « en marche »).
export function arretServeur({ discretion, securite, rows } = {}) {
  if (discretion === undefined || securite === undefined || !Array.isArray(rows)) return null;
  try {
    // Illisible ⇒ exception ⇒ null (« pas su »), dans CE try.
    const d = discretion === null || discretion === '' ? null : typeof discretion === 'string' ? JSON.parse(discretion) : discretion;
    const s = securite === null || securite === '' ? null : typeof securite === 'string' ? JSON.parse(securite) : securite;
    return etatArret({ discretion: d, securite: s, rows }).on === true;
  } catch (_) { return null; }
}
