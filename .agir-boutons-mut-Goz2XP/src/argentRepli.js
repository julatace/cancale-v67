// ══════════════════════════════════════════════════════════════════════════════
//  OUVRIR UNE CARTE D'ARGENT DEPUIS UN AUTRE ÉCRAN (13 déc., chiffres incohérents n° 15)
//  Une case d'Aujourd'hui (« En attente chez Vinted », « Disponible ») ouvre Argent ET la carte où ce chiffre se retrouve
//  (le porte-monnaie, compte par compte). Argent est chargé à part : la demande est posée ici (session de l'onglet), puis la
//  carte la prend en se montant (`ComptaRepli`, src/ecrans/Compta.jsx) — une fois, jamais rejouée au retour suivant.
// ══════════════════════════════════════════════════════════════════════════════
const CLE = 'vrm_argent_repli';
export function demanderRepliArgent(id) {
  try { sessionStorage.setItem(CLE, JSON.stringify({ id: String(id || ''), at: Date.now() })); } catch (_) {}
}
// Rend true (et efface la demande) si CETTE carte est demandée depuis moins de 30 s.
export function prendreRepliArgent(id) {
  try {
    const d = JSON.parse(sessionStorage.getItem(CLE) || 'null');
    if (!d || d.id !== id) return false;
    sessionStorage.removeItem(CLE);
    return Date.now() - Number(d.at) < 30000;
  } catch (_) { return false; }
}
