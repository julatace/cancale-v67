// ══════════════════════════════════════════════════════════════════════════════
//  LE JOURNAL DE LA GARDE DE COHÉRENCE (11 déc. 2026, lot coherence-donnees)
//  Ce que la garde (src/coherence/invariants.js) a trouvé sur CET appareil, au
//  dernier calcul de la coque : des NOMBRES et des n° seulement (jamais un pseudo,
//  un titre, un montant), sur l'appareil seulement (rien n'est écrit en base).
//  Lu par la ligne « à vérifier » de chaque écran et par Réglages → Sécurité des
//  données. « Ce que VRM a fait » (le journal des GESTES, serveur) n'est pas le bon
//  endroit : une incohérence n'est pas un geste.
// ══════════════════════════════════════════════════════════════════════════════
import { CLES_INVARIANTS, IDS_MAX } from './invariants.js';

export const CLE_JOURNAL = 'vrm_coherence';
const EVT = 'vrm:coherence';

// Ne garde que la forme permise : { cle: { n entier ≥ 0 | null, ids: [≤ 20 n°] } }.
export function nettoyer(resultat) {
  const out = {};
  if (!resultat || typeof resultat !== 'object') return out;
  for (const cle of CLES_INVARIANTS) {
    const r = resultat[cle];
    if (!r || typeof r !== 'object') continue;
    if (r.n === null) { out[cle] = { n: null }; continue; }
    if (!Number.isInteger(r.n) || r.n < 0) continue;
    out[cle] = { n: r.n, ids: (Array.isArray(r.ids) ? r.ids : []).slice(0, IDS_MAX).map((x) => String(x).slice(0, 40)).filter((x) => /^[\w:+.-]{1,40}$/.test(x)) };
  }
  return out;
}

export function lireJournal() {
  try {
    const v = JSON.parse(localStorage.getItem(CLE_JOURNAL) || 'null');
    if (!v || typeof v !== 'object' || !v.resultat) return null;
    return { at: Number(v.at) || null, resultat: nettoyer(v.resultat) };
  } catch (_) { return null; }
}

// Fusionne un calcul dans le journal : chaque invariant calculé remplace l'ancien.
export function noterJournal(resultat, maintenant = Date.now()) {
  const neuf = nettoyer(resultat);
  if (!Object.keys(neuf).length) return lireJournal();
  const avant = lireJournal();
  const res = { ...((avant && avant.resultat) || {}), ...neuf };
  const sig = JSON.stringify(res);
  if (avant && JSON.stringify(avant.resultat) === sig) return avant;
  const v = { at: maintenant, resultat: res };
  try { localStorage.setItem(CLE_JOURNAL, JSON.stringify(v)); } catch (_) { /* appareil plein : la ligne se recalcule au prochain rendu */ }
  try { window.dispatchEvent(new CustomEvent(EVT)); } catch (_) {}
  return v;
}

export function suivreJournal(f) {
  const g = () => f(lireJournal());
  try { window.addEventListener(EVT, g); window.addEventListener('storage', g); } catch (_) {}
  return () => { try { window.removeEventListener(EVT, g); window.removeEventListener('storage', g); } catch (_) {} };
}
