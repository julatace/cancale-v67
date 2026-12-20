// ── src/natif/AnneauDelai.jsx — LE DÉLAI EN ANNEAU (17 déc. 2026) ──────────────────────────────────────────────────────────────
// Julien (capture d'une autre app, « tu peux faire bcp mieux en design, déjà la date limite de retrait comme ça ») : le délai se lit
// d'un coup d'œil — un petit anneau qui se vide, et « 4 j » à côté. Ses choix (17 déc.) : GRIS, et l'accent ardoise + gras à 1 jour
// ou moins (jamais d'orange, le rouge reste aux doublons de N°) ; sur les colis À RETIRER (Achats) et les ventes À ENVOYER ; une
// date seulement ESTIMÉE (la garde du transporteur, pas lue dans l'e-mail) : l'anneau en POINTILLÉS et « ≈ 4 j » — jamais
// présentée comme lue (§5).
// AUCUNE RÈGLE ICI : `jours` (restants, entier, déjà calculé par la règle de l'écran — `echeanceColis`, la limite d'envoi) et
// `fenetre` (la durée totale en jours : la garde du transporteur, le délai d'envoi) viennent de l'appelant. `jours` null ⇒ rien
// (pas su ⇒ pas d'anneau, jamais un faux délai). Le texte entier (« Encore 4 jours, jusqu'au 21 déc. ») est le nom accessible.
import React from 'react';
import { tr } from '../i18n/index.js';

// (20 déc. soir, Julien : « comme avec Kops, avec un petit rond … de vert à rouge, en fonction de la date où on est ») `teinte` :
// l'anneau d'une date LUE passe du vert (garde entière) au rouge (dernier jour) — une teinte par jour restant, calculée ici sur
// `jours / fenetre` ; une date estimée ne prend jamais de teinte (pointillés gris). Le texte reste à l'encre.
export function AnneauDelai({ jours, fenetre = 7, estimee = false, date = '', sorte = 'retrait', teinte = false, attrs = null }) {
  const idBrut = React.useId();
  if (jours == null || !Number.isFinite(jours) || jours < 0) return null;
  const f = Math.max(1, Number(fenetre) || 7);
  const part = Math.max(0, Math.min(1, jours / f));
  const presse = jours <= 1;
  const hue = teinte && !estimee ? Math.round(120 * part) : null;   // 120 = vert, 0 = rouge
  const R = 6, C = 2 * Math.PI * R;
  const idMasque = 'n-delai-' + idBrut.replace(/[^a-zA-Z0-9_-]/g, '');
  const texte = (estimee ? '≈ ' : '') + (jours === 0 ? tr('delai.aujourdhui') : tr('delai.jours', { n: jours }));
  const nom = tr(sorte === 'envoi' ? (estimee ? 'delai.aria.envoiEstime' : 'delai.aria.envoi') : (estimee ? 'delai.aria.retraitEstime' : 'delai.aria.retrait'), { n: jours, date: date || '—' });
  return (
    <span className={'n-delai' + (presse ? ' is-presse' : '') + (estimee ? ' is-estime' : '') + (hue != null ? ' is-teinte' : '')} role="img" aria-label={nom} title={nom}
      style={hue != null ? { '--n-delai-teinte': `hsl(${hue} 70% 45%)` } : undefined} data-anneau-teinte={hue != null ? String(hue) : undefined}
      data-anneau-jours={String(jours)} data-anneau-source={estimee ? 'estimee' : 'lue'} data-anneau-sorte={sorte} {...(attrs || {})}>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        {estimee ? <defs><mask id={idMasque}><circle cx="8" cy="8" r={R} fill="none" stroke="#fff" strokeWidth="3" strokeDasharray={`${C * part} ${C}`} transform="rotate(-90 8 8)"/></mask></defs> : null}
        <circle className="n-delai-piste" cx="8" cy="8" r={R} fill="none" strokeWidth="2" strokeDasharray={estimee ? '1.5 2.2' : undefined}/>
        <circle className="n-delai-reste" cx="8" cy="8" r={R} fill="none" strokeWidth="2" strokeLinecap="round" transform="rotate(-90 8 8)"
          strokeDasharray={estimee ? '1.5 2.2' : `${C * part} ${C}`} mask={estimee ? `url(#${idMasque})` : undefined}/>
      </svg>
      <span className="n-delai-texte" aria-hidden="true">{texte}</span>
    </span>
  );
}
export default AnneauDelai;
