// ════════════════════════════════════════════════════════════════════════════
//  « TTC » OU « TVA NON APPLICABLE, ART. 293 B DU CGI » À CÔTÉ DE CHAQUE PRIX D'OFFRE (24 déc. 2026, proposition 65)
// ════════════════════════════════════════════════════════════════════════════
//  La règle : api/_lib/mention-tva.js (lue dans public/legal/editeur.js ; pas su ⇒ « TTC », jamais une franchise devinée).
//  `x` : l'abonnement lu (`mentionTva` du serveur) ; sans lui, public/legal/editeur.js s'il est chargé, sinon « TTC ».
//  Pas de `x` (pages publiques) : le fichier de l'éditeur est chargé une fois, la mention se relit à son arrivée.
//  `<MentionTva>` : un petit texte gris (data-mention-tva = 'ttc' | 'franchise') ; `texteMentionTva` : le même, dans une phrase.
//  scripts/audit-abonnement-montee.cjs (§65) vérifie chaque écran de prix.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { mentionTva } from './montee.js';

let charge = null;
function chargerEditeur() {
  if (typeof window === 'undefined' || window.VRM_EDITEUR) return Promise.resolve();
  if (!charge) charge = new Promise((ok) => { try { const s = document.createElement('script'); s.src = '/legal/editeur.js'; s.async = true; s.onload = () => ok(); s.onerror = () => ok(); document.head.appendChild(s); } catch (_) { ok(); } });
  return charge;
}
// (29 déc., revue compte) Chargé dès que ce module l'est (avant le premier prix affiché) : la mention ne change plus de
// longueur sous les yeux (« TTC » ⇒ « TVA non applicable… ») une fois les offres dessinées.
try { if (typeof window !== 'undefined' && typeof document !== 'undefined') chargerEditeur(); } catch (_) { /* rien */ }
export const texteMentionTva = (x) => tr('tva.mention.' + mentionTva(x));
export function MentionTva({ x, className = '' }) {
  const [, relire] = React.useState(0);
  React.useEffect(() => { let m = false; if (!(x && x.mentionTva) && typeof window !== 'undefined' && !window.VRM_EDITEUR) chargerEditeur().then(() => { if (!m) relire((n) => n + 1); }); return () => { m = true; }; }, [x && x.mentionTva]);
  const c = mentionTva(x);
  return <small className={('vrm-mention-tva ' + className).trim()} data-mention-tva={c}>{tr('tva.mention.' + c)}</small>;
}
