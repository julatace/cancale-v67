// QUI PARLE SUR LA LIGNE DU RÉSEAU (1er janv. 2027) — une seule place, donc une seule phrase à la fois.
// Chaque demande (hors ligne, gestes au retour, file d'envoi, base lente) s'annonce ici ; la plus haute de la liste est montrée, les
// autres se taisent et reprennent leur tour si elle s'en va. Un état absent de la liste ne parle jamais.
export const PRIORITE = ['hors', 'envoi', 'attente', 'enattente', 'envoyes', 'enregistre', 'trancher', 'peine'];
export function quiParle(demandes) {
  let qui = null, rang = PRIORITE.length;
  for (const [id, etat] of demandes) { const r = PRIORITE.indexOf(etat); if (r >= 0 && r < rang) { rang = r; qui = id; } }
  return qui;
}
const demandes = new Map(), abonnes = new Set(); let elue = null;
const juger = () => { const q = quiParle(demandes); if (q === elue) return; elue = q; abonnes.forEach((f) => f()); };
export const demander = (id, etat) => { demandes.set(id, etat); juger(); };
export const retirer = (id) => { demandes.delete(id); juger(); };
export const ligneElue = () => elue;
export const suivreLigne = (f) => { abonnes.add(f); return () => { abonnes.delete(f); }; };
