// (31 déc., v18-relier-ext) Le lien du panneau « Les autres comptes : dans l'app VRM » : https://vrm.center/?relier=<cible>
// (`a:{annonce}`, `v:{vente}`, `ea:{fiche}`, ou `tout`) ouvre LE tableau de l'app (src/relier/demandeTableau.js) posé sur cet article —
// une identité, jamais un titre ; rien n'est relié sans SON toucher puis « Oui ». Le paramètre est retiré de l'adresse aussitôt.
import { onCloudReady } from '../App.jsx';
import { demanderTableauRelier } from '../relier/demandeTableau.js';
import { cibleLienValide } from './deltas.js';

export function cibleDuLien(search) {
  let q; try { q = new URLSearchParams(search || ''); } catch (_) { return null; }
  const c = q.get('relier'); if (c == null) return null;
  return c === 'tout' ? '' : cibleLienValide(c) ? c : null;
}
export function brancherLienRelier(w = window) {
  const cible = cibleDuLien(w.location.search);
  if (cible == null) return false;
  try { const q = new URLSearchParams(w.location.search); q.delete('relier'); const r = q.toString(); w.history.replaceState(w.history.state, '', w.location.pathname + (r ? '?' + r : '') + w.location.hash); } catch (_) {}
  let fait = false;
  const ouvrir = () => { if (fait) return; fait = true; setTimeout(() => demanderTableauRelier({ cible, retour: '' }), 1200); };
  try { onCloudReady(ouvrir); } catch (_) { ouvrir(); }
  return true;
}
brancherLienRelier();
