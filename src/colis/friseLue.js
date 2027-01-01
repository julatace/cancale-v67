// (31 déc., réunion — poids) Partie LÉGÈRE, chargée au démarrage ; le reste du module ne part qu'à l'ouverture de son écran.
import { CP_CODES, VG_GROUPES, classeMr } from '../../api/_lib/transporteurs.js';
const msDe = (v) => { const n = typeof v === 'number' ? v : Date.parse(String(v || '')); return Number.isFinite(n) && n > 0 ? n : null; };
// Les évènements LUS chez le transporteur (`transp_{t}_{n°}.evenements` : { at, code, libelle }) ⇒ [{ ms, dispo }] : « disponible »
// d'après les codes mesurés (Chronopost `CP_CODES`, Vinted Go `VG_GROUPES`) ou le libellé (Mondial Relay, `classeMr`) — les règles du
// lecteur du serveur (api/_lib/transporteurs.js), jamais une ressemblance.
export function friseTransporteur(evs, carrier = '') {
  const out = [];
  for (const e of Array.isArray(evs) ? evs.slice(0, 80) : []) {
    if (!e || typeof e !== 'object') continue;
    const ms = msDe(e.at); if (!ms) continue;
    const code = String(e.code || '');
    const c = carrier === 'chronopost' ? CP_CODES[code] : carrier === 'vinted' ? VG_GROUPES[code] : carrier === 'mondialrelay' ? (classeMr(e.libelle) || {}).c : (CP_CODES[code] || VG_GROUPES[code] || (classeMr(e.libelle) || {}).c);
    out.push({ ms, dispo: c === 'disponible' });
  }
  return out;
}

