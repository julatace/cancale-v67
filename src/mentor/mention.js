// ── « Pas de reçu » : le texte de la LIGNE d'un achat (15 déc. 2026, mentor) — module léger (aucune lecture, aucun App.jsx) ──
// La règle de l'état : src/mentor/regle.js `etatRecuAchat`. Un texte dans une ligne qui existe déjà : la rangée garde sa hauteur ;
// la rangée entière se touche, le geste (« Recevoir mes reçus », « Attestation ») vit dans la fiche (src/mentor/RecuAchat.jsx).
import { tr } from '../i18n/index.js';

export function mentionRecu(etat) {
  if (etat === 'attendu') return tr('mentor.recu.mention.attendu');
  if (etat === 'sansBoite' || etat === 'compteMuet' || etat === 'avantBoite') return tr('mentor.recu.mention');
  return null;
}
