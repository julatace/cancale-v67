// (22 déc., train app 3) L'ESPACE DÉMO EST OUVERT : rien de ce que l'app range d'elle-même ne s'écrit pendant ce temps.
// La règle de l'espace démo (src/natif/EspaceDemo.jsx) : « AUCUNE écriture : ni base, ni localStorage ». La fête du robot
// (src/ecrans/FeteVente.jsx) range son mémo `vrm_ventes_fetees` (clé synchronisée : elle passe aussi par la file d'envoi
// `vrm_file_envoi`) quand ses preuves arrivent — parfois pendant la démo (banc espace-demo D4, rouge en CI). Tant qu'une page
// démo est montée, elle attend ; elle décide à la fermeture, sur les mêmes preuves. Module pur, sans état hors de la page.
let ouvertes = 0;
const fins = new Set();
export const demoOuverte = () => ouvertes > 0;
// Rend la fonction qui la referme (une seule fois).
export function entrerDemo() {
  ouvertes += 1;
  let fait = false;
  return () => {
    if (fait) return; fait = true;
    ouvertes = Math.max(0, ouvertes - 1);
    if (!ouvertes) for (const f of [...fins]) { try { f(); } catch (_) {} }
  };
}
export const surFinDemo = (f) => { fins.add(f); return () => { fins.delete(f); }; };
