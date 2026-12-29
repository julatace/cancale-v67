// ── src/favorisPilote/risqueDit.js — LE MOT QUI BLOQUE UN MESSAGE, DIT (29 déc. 2026, revue messages) ─────────────────────────────
// `erreurMessageAuto` (src/messageSur.js) trouve 8 sortes de risques ; la feuille « Écrire » et l'éditeur des modèles disaient une
// phrase générique (« Pas de lien, e-mail ni téléphone », « Mot refusé par Vinted »). Désormais : la sorte trouvée et le passage lu,
// et que c'est VRM qui protège le compte. Aucun risque ⇒ ''.
import { tr } from '../i18n/index.js';
import { risquesMessage } from '../messageSur.js';

export function risqueDit(texte, site = 'vinted') {
  const r = risquesMessage(texte, site)[0];
  return r ? tr('fc.e.risque', { quoi: tr('fc.e.risque.' + r.code), mot: String(r.mot || '').slice(0, 32) }) : '';
}
