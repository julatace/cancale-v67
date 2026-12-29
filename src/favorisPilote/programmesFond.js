// ── src/favorisPilote/programmesFond.js — LE MESSAGE PROGRAMMÉ PART SANS ROUVRIR L'ÉCRAN FAVORIS (28 déc., v18) ───────────────
// Avant : seul l'écran Favoris, ouvert sur CE compte, lisait `vrm_favoris_programme` — un programme posé sur l'iPhone ne partait pas
// quand il ouvrait VRM et Vinted sur l'ordinateur. Désormais VRM ouvert suffit : une fois par minute, chaque compte qui a un
// programme ET dont la porte est ouverte (extension connectée à CE compte) passe par la MÊME règle que l'écran (`passerProgramme` :
// conversations relues, « a écrit entre-temps » retiré, « pas su » ⇒ rien) et la MÊME commande (`envoyerGeste`, confirmée par son
// « Programmer »). Un compte dont l'écran Favoris est ouvert lui est laissé. Aucun programme ⇒ rien n'est chargé ni lu.
export const CLE_PROGRAMME = 'vrm_favoris_programme';
export const ESSAI_MS = 5 * 60000;
const tenus = new Map();
export const tenirProgramme = (uid, oui) => { const k = String(uid); const n = (tenus.get(k) || 0) + (oui ? 1 : -1); if (n > 0) tenus.set(k, n); else tenus.delete(k); };
export const programmesPrets = ({ programmes, ouverte, essais, maintenant = Date.now() }) => Object.keys(programmes && typeof programmes === 'object' ? programmes : {})
  .filter((u) => /^\d{1,20}$/.test(u) && programmes[u] && Array.isArray(programmes[u].cibles) && programmes[u].cibles.length > 0 && !tenus.has(u)
    && maintenant - (essais.get(u) || 0) >= ESSAI_MS && ouverte(u) === true);
let enCours = false;
const essais = new Map();
// Un tour : `outils` = { load, save, ouverte(uid), passer(uid, programme) ⇒ { suite, partis } | null }. Rend les comptes passés.
export async function tourProgrammes({ load, save, ouverte, passer, prevenir = () => {}, maintenant = Date.now() }) {
  if (enCours) return [];
  let P = null; try { P = load(CLE_PROGRAMME, {}); } catch (_) { return []; }
  const faits = [];
  enCours = true;
  try {
    for (const uid of programmesPrets({ programmes: P, ouverte, essais, maintenant })) {
      essais.set(uid, maintenant);
      let r = null; try { r = await passer(uid, P[uid]); } catch (_) { r = null; }
      if (!r) continue;   // pas su : le programme attend
      // Relu juste avant d'écrire : une personne ajoutée ou annulée entre-temps n'est pas perdue.
      let x = {}; try { x = { ...(load(CLE_PROGRAMME, {}) || {}) }; } catch (_) { continue; }
      if (x[uid]) {
        const partis = new Set(r.partis || []);
        // (29 déc., revue messages) Toujours par `partis`, jamais « suite vide ⇒ tout effacer » : une personne ajoutée PENDANT le
        // passage reste.
        const reste = x[uid].cibles.filter((c) => !partis.has(c.id));
        if (reste.length) x[uid] = { ...x[uid], cibles: reste }; else delete x[uid];
        try { save(CLE_PROGRAMME, x); } catch (_) {}
        prevenir(x);
      }
      faits.push(uid);
    }
  } finally { enCours = false; }
  return faits;
}
