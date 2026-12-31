// ── src/stockagePersistant.js — demander que l'appareil GARDE les données de VRM (30 déc., iphone-stabilite) ──
// Sur iPhone, Safari peut effacer IndexedDB et localStorage d'un site (les photos du studio pas encore envoyées,
// les brouillons, la file hors ligne). `navigator.storage.persist()` demande au navigateur de ne pas le faire.
// Safari et Chrome répondent SANS rien demander à la personne (ils décident seuls) ; Firefox, lui, ouvre une
// question : on ne la pose jamais d'office (pas de question surprise au démarrage).
// Une fois par lancement au plus ; un refus est retenu 7 jours (on ne redemande pas à chaque ouverture) ; « pas su »
// (API absente, erreur) ne change rien. Le nuage (Supabase) reste la vérité : l'appareil n'est qu'une copie.
const CLE = 'vrm_stockage_persistant';
const ATTENTE_REFUS_MS = 7 * 86400000;
let demande = null;

const questionVisible = () => {
  try { return /firefox|fxios/i.test(navigator.userAgent || ''); } catch (_) { return false; }
};
const lireMemo = () => { try { return JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (_) { return null; } };
const ecrireMemo = (o) => { try { localStorage.setItem(CLE, JSON.stringify(o)); } catch (_) {} };

// Rend true (gardé), false (refusé) ou null (pas su / pas demandé).
export function demanderStockagePersistant({ maintenant = Date.now() } = {}) {
  if (demande) return demande;
  demande = (async () => {
    try {
      const st = typeof navigator !== 'undefined' ? navigator.storage : null;
      if (!st || typeof st.persist !== 'function') return null;
      if (typeof st.persisted === 'function' && await st.persisted()) { ecrireMemo({ etat: 'garde', at: maintenant }); return true; }
      if (questionVisible()) return null;
      const m = lireMemo();
      if (m && m.etat === 'refuse' && maintenant - Number(m.at || 0) < ATTENTE_REFUS_MS) return false;
      const ok = await st.persist();
      ecrireMemo({ etat: ok ? 'garde' : 'refuse', at: maintenant });
      return !!ok;
    } catch (_) { return null; }
  })();
  return demande;
}

// Pour les bancs : oublier la demande de ce lancement.
export function _oublierDemande() { demande = null; }
