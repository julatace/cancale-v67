// (19 déc., app-intelligente) Les comptes dont le robot qui guide a DÉJÀ dit la coupure (src/robot/anomalies.js « compte-coupe »,
// une fois par coupure). La ligne du robot qui conseille (src/conseils/regles.js « compte-a-relire ») ne les redit pas :
// jamais deux messages sur la fraîcheur d'un compte. Minuscule et sans dépendance : lu au démarrage par la ligne.
let dits = new Set();
export const comptesDitsParGuide = () => dits;
export function poserComptesDits(uids) {
  const n = new Set((uids || []).map(String).filter((u) => /^\d{1,20}$/.test(u)));
  if (n.size === dits.size && [...n].every((u) => dits.has(u))) return;
  dits = n;
  try { window.dispatchEvent(new Event('vrm:guide-comptes')); } catch (_) { /* hors navigateur */ }
}
