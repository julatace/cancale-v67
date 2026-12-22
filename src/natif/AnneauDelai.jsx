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
import './anneau-grand.css';   // (21 déc., achats-design) l'anneau « comme Kops » : 36 px, le temps restant DEDANS

// (21 déc., Julien : « comme dans Kops, un rond qui se remplit de plus en plus en fonction de la date d'expiration », « pour les
// achats et pour les ventes, pour les délais d'expédition ») L'ANNEAU SE REMPLIT : vide à l'arrivée au point (ou à la vente),
// plein à la date limite LUE — la part du temps ÉCOULÉ entre `debutMs` et `finMs`, recalculée en direct (une horloge partagée,
// une fois par minute). À côté : « 3 j », puis « 5 h » le dernier jour. Couleur NEUTRE (l'encre), l'accent ardoise + gras
// seulement vers la fin (80 % écoulé ou moins d'un jour) — ni vert (le vert = hausse), ni rouge (doublon de N° seulement).
// Remplissage doux au premier affichage ; mouvement réduit ⇒ posé d'emblée.
// Une date ESTIMÉE (vente + 7 j) : pointillés et « ≈ », l'anneau n'est JAMAIS plein (au plus 85 %), jamais l'accent, et dépassée
// il disparaît (jamais « en retard », §5). Sans `finMs`, la forme d'avant : `jours` restants sur `fenetre` jours.
// `teinte` (vert→rouge du 20 déc.) est RETIRÉ (gardé dans la signature pour les appelants, sans effet).
const J_MS = 86400000, H_MS = 3600000;
const PART_MAX_ESTIMEE = 0.85, SEUIL_FIN = 0.8;
// L'horloge partagée : un seul minuteur pour tous les anneaux montés (1 000 rangées ⇒ toujours un minuteur).
const _abonnes = new Set(); let _minuteur = null;
function abonner(fn) {
  _abonnes.add(fn);
  if (!_minuteur && typeof window !== 'undefined') _minuteur = window.setInterval(() => { const t = Date.now(); for (const f of _abonnes) f(t); }, 60000);
  return () => { _abonnes.delete(fn); if (!_abonnes.size && _minuteur) { window.clearInterval(_minuteur); _minuteur = null; } };
}
function useMaintenant(actif) {
  const [t, setT] = React.useState(() => Date.now());
  React.useEffect(() => (actif ? abonner(setT) : undefined), [actif]);
  return t;
}
const mouvementReduit = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; } };

// LA RÈGLE DE L'ANNEAU (pure, exportée pour le banc) : { part (0–1, écoulé), reste (ms) | null, jours, heures, fin (bool) } ou null.
export function etatAnneau({ jours = null, fenetre = 7, estimee = false, debutMs = null, finMs = null } = {}, maintenant = Date.now()) {
  const f = Math.max(1, Number(fenetre) || 7);
  let part, reste = null, j = null, h = null;
  if (Number.isFinite(finMs)) {
    reste = finMs - maintenant;
    if (reste <= 0) return null;   // dépassée : l'écran dit le reste (« en retard » d'une date LUE, « à vérifier » d'une estimée)
    const debut = Number.isFinite(debutMs) && debutMs < finMs ? debutMs : finMs - f * J_MS;
    part = Math.max(0, Math.min(1, (maintenant - debut) / (finMs - debut)));
    if (reste >= J_MS) j = Math.floor(reste / J_MS); else h = Math.max(1, Math.ceil(reste / H_MS));
  } else {
    if (jours == null || !Number.isFinite(jours) || jours < 0) return null;
    part = 1 - Math.max(0, Math.min(1, jours / f)); j = jours;
  }
  if (estimee) part = Math.min(part, PART_MAX_ESTIMEE);
  const fin = !estimee && (h != null || (j != null && j <= 1) || part >= SEUIL_FIN);
  return { part, reste, jours: j, heures: h, fin };
}

// (21 déc., achats-design — Julien : « tu peux faire beaucoup mieux », « comme dans Kops ») `taille="grand"` : l'anneau de 36 px, le
// temps restant ÉCRIT DEDANS (« 3 j », « 5 h », « ≈ 4 j »), le nombre en gras ; posé à droite de la carte (à côté du code de retrait,
// au bout d'une rangée « À envoyer »). Les mêmes règles, les mêmes data-* : seul le dessin grandit. Par défaut, le petit d'avant.
const R_GRAND = 15.5, CX_GRAND = 18;
// Le nombre en gras, l'unité plus légère : « 3 j » ⇒ <b>3</b> j (le texte lu reste « 3 j »).
const morceaux = (t) => { const m = /^(≈\s?)?(\d+)(.*)$/.exec(String(t)); return m ? <>{m[1] ? <span className="n-delai-env">{m[1]}</span> : null}<b className="n-delai-n">{m[2]}</b><span className="n-delai-u">{m[3]}</span></> : t; };
export function AnneauDelai({ jours, fenetre = 7, estimee = false, date = '', sorte = 'retrait', debutMs = null, finMs = null, teinte = false, attrs = null, taille = 'petit' }) {
  void teinte;
  const idBrut = React.useId();
  const direct = Number.isFinite(finMs);
  const maintenant = useMaintenant(direct);
  // Le premier affichage part de vide puis se remplit (une image plus tard) ; mouvement réduit ⇒ posé d'emblée.
  const [pose, setPose] = React.useState(() => typeof window === 'undefined' || mouvementReduit());
  React.useEffect(() => { if (pose) return undefined; const r = window.requestAnimationFrame(() => window.requestAnimationFrame(() => setPose(true))); return () => window.cancelAnimationFrame(r); }, [pose]);
  const e = etatAnneau({ jours, fenetre, estimee, debutMs, finMs }, (void maintenant, Date.now()));
  if (!e) return null;
  const grand = taille === 'grand';
  const R = grand ? R_GRAND : 6, C = 2 * Math.PI * R, CX = grand ? CX_GRAND : 8, BOITE = CX * 2, EP = grand ? 3 : 2;
  const vu = pose ? e.part : 0;
  const decalage = (C * (1 - vu)).toFixed(3);
  const idMasque = 'n-delai-' + idBrut.replace(/[^a-zA-Z0-9_-]/g, '');
  const texte = (estimee ? '≈ ' : '') + (e.heures != null ? tr('delai.heures', { n: e.heures }) : e.jours === 0 ? tr('delai.aujourdhui') : tr('delai.jours', { n: e.jours }));
  const nom = e.heures != null && !estimee ? tr('delai.aria.heures', { n: e.heures, date: date || '—' })
    : tr(sorte === 'envoi' ? (estimee ? 'delai.aria.envoiEstime' : 'delai.aria.envoi') : (estimee ? 'delai.aria.retraitEstime' : 'delai.aria.retrait'), { n: e.jours != null ? e.jours : 0, date: date || '—' });
  return (
    <span className={'n-delai' + (grand ? ' is-grand' : '') + (e.fin ? ' is-presse' : '') + (estimee ? ' is-estime' : '')} role="img" aria-label={nom} title={nom}
      data-anneau-part={e.part.toFixed(3)} data-anneau-fin={e.fin ? '1' : undefined} data-anneau-direct={direct ? '1' : undefined}
      data-anneau-jours={e.jours != null ? String(e.jours) : undefined} data-anneau-heures={e.heures != null ? String(e.heures) : undefined}
      data-anneau-source={estimee ? 'estimee' : 'lue'} data-anneau-sorte={sorte} data-anneau-taille={grand ? 'grand' : undefined} {...(attrs || {})}>
      <svg width={BOITE} height={BOITE} viewBox={`0 0 ${BOITE} ${BOITE}`} aria-hidden="true">
        {estimee ? <defs><mask id={idMasque}><circle className="n-delai-remplit" cx={CX} cy={CX} r={R} fill="none" stroke="#fff" strokeWidth={EP + 1} strokeDasharray={`${C} ${C}`} strokeDashoffset={decalage} transform={`rotate(-90 ${CX} ${CX})`}/></mask></defs> : null}
        <circle className="n-delai-piste" cx={CX} cy={CX} r={R} fill="none" strokeWidth={EP} strokeDasharray={estimee ? (grand ? '2.4 3.2' : '1.5 2.2') : undefined}/>
        <circle className={'n-delai-reste' + (estimee ? '' : ' n-delai-remplit')} cx={CX} cy={CX} r={R} fill="none" strokeWidth={EP} strokeLinecap={vu > 0 ? 'round' : 'butt'} transform={`rotate(-90 ${CX} ${CX})`}
          strokeDasharray={estimee ? (grand ? '2.4 3.2' : '1.5 2.2') : `${C} ${C}`} strokeDashoffset={estimee ? undefined : decalage} mask={estimee ? `url(#${idMasque})` : undefined}/>
      </svg>
      <span className="n-delai-texte" aria-hidden="true">{grand ? morceaux(texte) : texte}</span>
    </span>
  );
}
export default AnneauDelai;
