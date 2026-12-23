// ── « NE PLAISENT PAS » — Annonces (23 déc., ext-qualite, idée 4) ──────────────────────────────────────────────────
// La liste de `annoncesFroides` (src/qualite/annonces.js, <annonces-froides-regle>) : beaucoup de vues LUES, presque aucun
// favori LU, en ligne depuis une semaine au moins. Un groupe REPLIÉ par défaut (jamais une carte qui revient, §2.10) ; une
// rangée par annonce (vignette, N°, « 312 vues · aucun favori · 21 j ») ; UNE phrase : le conseil (changer la 1re photo ou
// revoir le prix — aucun prix chiffré, le « prix conseillé » refusé le 11 oct. tient). Les seuils sous « Pourquoi ? ».
// Rien n'est modifié d'ici : toucher une annonce ouvre SA fiche. Pas su ⇒ rien n'est signalé (et rien n'est rendu).
import React from 'react';
import { Groupe, Rangee, Vignette, Plaque, LogoSite } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { tr } from '../i18n/index.js';
import { FROIDE, annoncesFroides } from './annonces.js';

const CLE_REPLI = 'vrm_froides_ouvert';
const lireOuvert = () => { try { return localStorage.getItem(CLE_REPLI) === '1'; } catch (_) { return false; } };

// (23 déc., budget-vitesse) `annonces` : les annonces en ligne brutes — la règle est jugée ICI, dans ce morceau chargé à la demande
// par Annonces (src/ecrans/AnnoncesEgalite.jsx) : la règle et ses imports ne pèsent plus sur l'ouverture d'Annonces. `res` (déjà
// jugé) reste accepté (banc outils/ext-qualite).
export default function AnnoncesFroides({ res: resDonne = null, annonces = null, onAnnonce = null }) {
  const [ouvert, setOuvert] = React.useState(lireOuvert);
  const res = React.useMemo(() => resDonne || (Array.isArray(annonces) ? annoncesFroides(annonces) : null), [resDonne, annonces]);
  if (!res || !res.liste || !res.liste.length) return null;
  const basculer = () => setOuvert((o) => { const n = !o; try { localStorage.setItem(CLE_REPLI, n ? '1' : '0'); } catch (_) {} return n; });
  return (
    <Groupe titre={tr('qual.fr.titre')} repli={{ ouvert, onBascule: basculer, n: res.liste.length }}
      pied={ouvert ? <>{tr('qual.fr.conseil')}<Pourquoi attrs={{ 'data-froides-pourquoi': '' }}>{tr('qual.fr.pourquoi', { v: FROIDE.VUES_MIN, f: FROIDE.FAVORIS_MAX, j: FROIDE.AGE_MIN_J })}{res.pasSu ? ' ' + tr('qual.fr.pasSu', { n: res.pasSu }) : ''}</Pourquoi></> : ''}
      attrs={{ 'data-froides': String(res.liste.length), 'data-froides-ouvert': ouvert ? '1' : '0', 'data-froides-pas-su': String(res.pasSu || 0) }}>
      {ouvert ? res.liste.map((a) => (
        <Rangee key={a.id} vignette={<Vignette src={a.photo || ''} alt="" taille={44}/>} titre={a.titre || tr('egalite.sansTitre')} lignes={1}
          plaque={<><LogoSite site="vinted" taille={16}/>{a.numero ? <Plaque numero={a.numero}/> : null}</>}
          sousTitre={tr(a.favoris === 0 ? 'qual.fr.ligne0' : 'qual.fr.ligne1', { v: a.vues, j: a.jours })}
          fin={onAnnonce ? 'chevron' : null} onClick={onAnnonce ? () => onAnnonce(a) : null}
          attrs={{ 'data-froide': a.id, 'data-froide-vues': String(a.vues), 'data-froide-favoris': String(a.favoris), 'data-froide-jours': String(a.jours) }}/>
      )) : null}
    </Groupe>
  );
}
