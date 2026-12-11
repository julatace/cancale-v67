// (8 déc., budget-vitesse Messages) La fiche d'un N° (titre, photo) pour une conversation Vestiaire — sortie de Vestiaire.jsx :
// Messages (FilsTous) n'en a besoin que d'elle, sans charger tout l'écran Vestiaire. Règle inchangée : un N° porté par des
// fiches de titres différents ⇒ rien (jamais deviner, §5).
import { cleNum, load, normTitle } from '../App.jsx';
export const ficheDuNumero = (num) => {
  const k = cleNum(num || ''); if (!k) return null;
  let fiches = {}; try { fiches = load('vinted_annonce_numeros', {}) || {}; } catch (_) {}
  const porteurs = Object.values(fiches).filter((f) => f && f.numero != null && cleNum(f.numero) === k);
  if (!porteurs.length) return null;
  if (new Set(porteurs.map((f) => normTitle(f.title || ''))).size > 1) return null;
  const f = porteurs.slice().sort((a, b) => (Number(b.numberedAt) || 0) - (Number(a.numberedAt) || 0))[0];
  return { titre: f.title || '', photo: f.photo || null };
};
