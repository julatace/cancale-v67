// ── src/natif/ecrans/CarteRetraitsOrdi.jsx — LA CARTE DES COLIS À RETIRER, en tête d'« À retirer » (26 déc., refonte de l'ordinateur) ──
// Julien : « les colis à retirer, avec une carte ». La carte qui existait déjà (src/natif/CartePoints.jsx) et ses repères
// (`useReperes`, src/CarteRelais.jsx) : la position LUE (la liste de points de Vinted), sinon l'adresse complète cherchée dans la Base
// Adresse Nationale et SÛRE ; un point sans position sûre n'est pas dessiné. Chargé seulement à l'ordinateur, sur cet onglet.
import React from 'react';
import { CartePoints } from '../CartePoints.jsx';
import { useReperes, repereDe } from '../../CarteRelais.jsx';
import { tr } from '../../i18n/index.js';
import './carte-retraits-ordi.css';   // la taille de la carte, avant qu'elle se mesure

// `points` : [{ cle, n, nom, p }] — les points qui ont des colis comptés ; `onPoint(cle)` : aller au cadre du point.
export default function CarteRetraitsOrdi({ points = [], onPoint = null }) {
  const groupes = React.useMemo(() => points.map((x) => ({ ...x.p, cle: String(x.cle) })), [points.map((x) => `${x.cle}:${x.n}:${(x.p && x.p.geocode) || ''}`).join('|')]);   // eslint-disable-line react-hooks/exhaustive-deps
  const trouves = useReperes(groupes, true);
  const reperes = points.map((x, i) => { const r = groupes[i] ? repereDe(groupes[i], trouves) : null;
    return r && Number.isFinite(Number(r.lat)) && Number.isFinite(Number(r.lon)) ? { cle: String(x.cle), lat: r.lat, lon: r.lon, n: x.n, nom: x.nom, sorte: 'aretirer' } : null; }).filter(Boolean);
  if (!reperes.length) return null;
  return <div className="av3-carte-geo" data-av-carte={String(reperes.length)}><CartePoints reperes={reperes} onPoint={onPoint} label={tr('retraits.p.carteAria')}/></div>;
}
