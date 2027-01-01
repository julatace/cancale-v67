// ── « Pas de reçu » : le texte de la LIGNE d'un achat (15 déc. 2026, mentor) — module léger (aucune lecture, aucun App.jsx) ──
// La règle de l'état : src/mentor/regle.js `etatRecuAchat`. Un texte dans une ligne qui existe déjà : la rangée garde sa hauteur ;
// la rangée entière se touche, le geste (« Recevoir mes reçus », « Attestation ») vit dans la fiche (src/mentor/RecuAchat.jsx).
import { tr } from '../i18n/index.js';
const ATTENDU_JOURS = 2;   // = src/mentor/regle.js `ATTENDU_JOURS` (tenu par audit-relier-article N4) : ce module ne lit rien d'autre


// (31 déc., v19-relier — sa capture : « Reçu attendu » sur un achat terminé depuis 10 jours) « Attendu » n'est vrai que les premiers jours : le reçu part
// avec le paiement. Passé `ATTENDU_JOURS`, il n'est pas venu ⇒ « Pas de reçu » (l'attestation est déjà proposée). `quand` : la date de l'achat.
export const recuEnRetard = (etat, quand) => { const t = typeof quand === 'number' ? quand : Date.parse(String(quand || '')); return etat === 'attendu' && Number.isFinite(t) && t > 0 && Date.now() - t >= ATTENDU_JOURS * 86400000; };
export function mentionRecu(etat, quand = null) {
  if (recuEnRetard(etat, quand)) return tr('mentor.recu.mention');
  if (etat === 'attendu') return tr('mentor.recu.mention.attendu');
  if (etat === 'sansBoite' || etat === 'compteMuet' || etat === 'avantBoite') return tr('mentor.recu.mention');
  return null;
}
