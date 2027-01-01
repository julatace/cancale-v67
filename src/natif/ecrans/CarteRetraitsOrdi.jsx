// ── src/natif/ecrans/CarteRetraitsOrdi.jsx — LA CARTE DES ACHATS, « À retirer » et « En route » (26 déc. 2026, téléphone et ordinateur) ──
// Julien : « les colis à retirer, avec une carte » ; sur iPhone : un repère par point relais, le nombre de colis dessus.
// La carte (src/natif/CartePoints.jsx) et ses repères (`useReperes`, src/CarteRelais.jsx) existaient : la position LUE (la liste de points
// de Vinted), sinon l'adresse complète cherchée dans la Base Adresse Nationale et SÛRE ; un point sans position sûre n'est pas placé.
// SA PLACE EST POSÉE AVANT TOUT (la hauteur de `.apt-geo`) et n'est jamais vide : d'abord les noms des points, puis leurs repères à leur
// vraie place relative, puis le fond de carte dessous. Fond injoignable ⇒ les repères restent.
import React from 'react';
import { CartePoints, PICTO_COLIS, vueGardee, useThemeSombre } from '../CartePoints.jsx';
import { chargerMaplibre, lireStyle, styleCarte } from '../../fondCarte.js';
import { placerReperes, reunir } from '../placeCarte.js';
import { useReperes, repereDe } from '../../CarteRelais.jsx';
import { ouvrirTrajet, trajetImmediat } from '../../colis/envoyerRetrait.js';
import { ETAPES_MAX } from '../../colis/gestesRetrait.js';   // (30 déc.) Google Maps prend 10 points : au-delà, le bouton le DIT
import { tr } from '../../i18n/index.js';
import './carte-retraits-ordi.css';

const IcAgrandir = ({ grand }) => <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{grand ? <><path d="M20 4l-6 6M14 5v5h5"/><path d="M4 20l6-6M10 19v-5H5"/></> : <><path d="M14 10l6-6M15 4h5v5"/><path d="M10 14l-6 6M9 20H4v-5"/></>}</svg>;
const Picto = () => <span aria-hidden="true" style={{ display: 'grid' }} dangerouslySetInnerHTML={{ __html: PICTO_COLIS }}/>;
const lisible = (r) => r && Number.isFinite(Number(r.lat)) && Number.isFinite(Number(r.lon));

// `points` : [{ cle, n, nom, p, sorte: 'aretirer' | 'enroute' }] ; `p.repere` (lu) ou `p.geocode` (adresse complète) sinon pas placé.
export const pointPlacable = (x) => !!(x && x.p && (x.p.repere || x.p.geocode));
const LOIN_KM = 45;
const km = (a, b) => { const r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) * r / 2), y = (b.lat - a.lat) * r; return 6371 * Math.sqrt(x * x + y * y); };
// [le groupe où il y a le plus de colis, les autres] ; un seul groupe ⇒ les autres sont vides. À égalité, le premier de la liste (le plus pressé).
export function partageLoin(reperes) {
  let m = null; for (const c of reperes) { const l = reperes.filter((x) => km(c, x) <= LOIN_KM), n = l.reduce((t, x) => t + (Number(x.n) || 0), 0); if (!m || n > m.n) m = { n, l }; }
  return m ? [m.l, reperes.filter((x) => !m.l.includes(x))] : [[], []];
}
export default function CarteRetraitsOrdi({ points: tous = [], onPoint = null, suivre = null, onReperes = null, trajet = false }) {
  const [actif, setActif] = React.useState(suivre ? suivre.v : '');   // le point qu'on regarde dans la liste (AchatsV3) : seule la carte se redessine
  React.useEffect(() => { if (!suivre) return undefined; suivre.f = setActif; setActif(suivre.v); return () => { if (suivre.f === setActif) suivre.f = null; }; }, [suivre]);
  const boite = React.useRef(null), [taille, setTaille] = React.useState(null);
  const [trajetEtat, setTrajetEtat] = React.useState('');   // '' · 'cherche' (sa position, dans VRM) · l'adresse à ouvrir (fenêtre bloquée)
  const [grand, setGrand] = React.useState(false);
  const sombre = useThemeSombre();
  const [etat, setEtat] = React.useState('attente');
  const points = tous.filter(pointPlacable);
  const sig = points.map((x) => `${x.cle}:${x.n}:${x.p.geocode || ''}`).join('|');
  const groupes = React.useMemo(() => points.map((x) => ({ ...x.p, cle: String(x.cle) })), [sig]);   // eslint-disable-line react-hooks/exhaustive-deps
  const trouves = useReperes(groupes, true);
  // Un repère par ENDROIT : un point qui a des colis arrivés et d'autres en route ne montre que les arrivés.
  const places = new Set();
  const reperes = points.map((x, i) => { const r = groupes[i] ? repereDe(groupes[i], trouves) : null; if (!lisible(r)) return null;
    const ici = Number(r.lat).toFixed(4) + ',' + Number(r.lon).toFixed(4); if (places.has(ici)) return null; places.add(ici);
    return { cle: String(x.cle), lat: Number(r.lat), lon: Number(r.lon), n: x.n, nom: x.nom, court: String((x.p && x.p.ville) || String(x.nom || '').split(' · ')[0] || '').trim().slice(0, 22), sorte: x.sorte || 'aretirer' }; }).filter(Boolean);
  // (27 déc.) UN POINT LOIN DES AUTRES dézoomait tout (Vannes et Cancale : un seul repère au milieu de la Bretagne). La carte s'ouvre sur le groupe où il
  // y a le plus de colis (à moins de 45 km les uns des autres) ; les autres sont dits dans un bouton, qui y mène. Agrandie : tous.
  const [vise, setVise] = React.useState('');
  const [proches, loin] = React.useMemo(() => partageLoin(reperes), [reperes.map((r) => `${r.cle}:${r.lat},${r.lon}:${r.n}`).join('|')]);   // eslint-disable-line react-hooks/exhaustive-deps
  const cible = grand || !loin.length ? reperes : vise === 'loin' ? loin : proches;
  const sigR = reperes.map((r) => `${r.cle}:${r.lat},${r.lon}`).join('|');
  React.useEffect(() => { if (onReperes) onReperes(new Map(reperes.map((r) => [r.cle, { lat: r.lat, lon: r.lon }]))); }, [sigR]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (27 déc., vitesse) Le moteur et le style de la carte se demandent dès que la carte existe — avant, l'un après l'autre, une fois les positions
  // de tous les points connues.
  const aDesPoints = points.length > 0;
  React.useEffect(() => { if (!aDesPoints) return; chargerMaplibre().catch(() => {}); lireStyle(styleCarte(sombre)).catch(() => {}); }, [aDesPoints, sombre]);
  React.useLayoutEffect(() => { const e = boite.current; if (!e || etat === 'dessine') return; const l = e.clientWidth, h = e.clientHeight; if (l > 1 && h > 1 && (!taille || taille.l !== l || taille.h !== h)) setTaille({ l, h }); });
  if (!points.length) return null;
  // LE TRAJET : tous les points de la carte (et ceux qu'on n'a pas su placer, à la fin) ; SA position demandée à ce toucher.
  const etapes = tous.filter((x) => x && x.p).map((x) => { const r = reperes.find((y) => y.cle === String(x.cle)); return { nom: x.nom, adresse: x.p.adresse || [x.p.rue, [x.p.cp, x.p.ville].filter(Boolean).join(' ')].filter(Boolean).join(', '), lat: r ? r.lat : null, lon: r ? r.lon : null }; });
  // Un point sans position sûre n'est pas placé : il est COMPTÉ, jamais caché.
  const reste = tous.length - points.filter((x, i) => lisible(repereDe(groupes[i] || {}, trouves))).length;
  const aller = (cle, r) => { if (onPoint) onPoint(cle, (r && r.sorte) || (reperes.find((x) => x.cle === cle) || {}).sorte || 'aretirer'); };
  const marge = grand ? { top: 60, bottom: 84, left: 56, right: 56 } : { top: loin.length ? 62 : 34, bottom: 50, left: 48, right: 60 };
  // La place EXACTE de chaque repère tant que le fond n'est pas dessiné : la même projection et le même cadrage que la carte (src/natif/placeCarte.js).
  const gardee = etat !== 'dessine' && !grand && !vise ? vueGardee(points, sombre) : null;   // la photo de cette même carte : ses repères à leur vraie place
  const attente = etat === 'dessine' ? [] : gardee ? gardee.places.map((q) => { const x = points.find((y) => String(y.cle) === q.cle) || {}; return { nom: x.nom, sorte: x.sorte || 'aretirer', ...q }; })
    : taille ? reunir((placerReperes({ cible, tous: reperes, largeur: taille.l, hauteur: taille.h, marge }) || []).map((q) => ({ ...q.r, x: q.x, y: q.y }))).map((q) => ({ ...q, x: q.x / taille.l * 100, y: q.y / taille.h * 100 })).filter((q) => q.x > 0 && q.x < 100 && q.y > 0 && q.y < 100) : [];
  const btn = (x) => <button key={x.cle} type="button" className={'n-cp-repere' + (x.sorte === 'enroute' ? ' is-enroute' : '') + (x.cle === actif ? ' is-actif' : '')} data-cp-repere={x.cle} aria-label={`${x.nom || ''} · ${x.n}`} onClick={() => aller(x.cle, x)}><Picto/><span className="n-cp-n">{x.n}</span><span className="n-cp-nom"/></button>;
  return (
    <div ref={boite} className="apt-geo av3-carte-geo" data-av-carte={String(reperes.length)} data-av-carte-reste={String(reste)} data-av-carte-etat={etat} data-grand={grand ? '1' : '0'} role="region" aria-label={tr('retraits.p.carteAria')} data-noswipe="1">
      {etat !== 'dessine' ? (gardee || reperes.length
        ? <div className="apt-geo-plan">{gardee ? <img className="n-cp-image" alt="" src={gardee.src}/> : null}{attente.map((r) => <span key={r.cle} className="apt-geo-place" style={{ left: `${r.x}%`, top: `${r.y}%` }}>{btn(r)}</span>)}</div>
        : <div className="apt-geo-noms">{points.slice(0, 4).map((x) => <button key={x.cle} type="button" className="apt-geo-nom" onClick={() => aller(String(x.cle), x)}><Picto/><b>{x.n}</b><span>{x.nom}</span></button>)}</div>) : null}
      <CartePoints reperes={reperes} vers={cible} onPoint={aller} label={tr('retraits.p.carteAria')} fige={!grand} marge={marge} picto noir={sombre} actif={actif} onEtat={setEtat}/>
      {loin.length && !grand ? <button type="button" className="apt-geo-loin" data-av-carte-loin={String(loin.length)} aria-pressed={vise === 'loin' ? 'true' : 'false'} onClick={() => setVise((v) => (v === 'loin' ? '' : 'loin'))}>
        {(() => { const l = vise === 'loin' ? proches : loin, noms = [...new Set(l.map((x) => x.court).filter(Boolean))]; return <><span>{noms.length > 1 ? `${noms[0]} +${noms.length - 1}` : noms[0] || ''}</span><b>{l.reduce((t, x) => t + (Number(x.n) || 0), 0)}</b></>; })()}</button> : null}
      {trajet && etapes.length > 1 ? /^https:/.test(trajetEtat) ? <a className="apt-geo-trajet" href={trajetEtat} target="_blank" rel="noreferrer" data-av-trajet-lien="" onClick={() => setTimeout(() => setTrajetEtat(''), 0)}><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><circle cx="6" cy="5.5" r="2.2"/><circle cx="18" cy="18.5" r="2.2"/><path d="M8.4 5.5H15a3.2 3.2 0 0 1 0 6.5H9a3.2 3.2 0 0 0 0 6.5h6.4"/></svg>{tr('gt.trajetOuvrir')}</a> : <button type="button" className="apt-geo-trajet" data-av-trajet={String(etapes.length)} disabled={trajetEtat === 'cherche'} aria-busy={trajetEtat === 'cherche' ? 'true' : undefined} onClick={async () => { if (!trajetImmediat()) setTrajetEtat('cherche'); const r = await ouvrirTrajet(etapes); setTrajetEtat(r && r.bloque ? r.url : ''); }}><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><circle cx="6" cy="5.5" r="2.2"/><circle cx="18" cy="18.5" r="2.2"/><path d="M8.4 5.5H15a3.2 3.2 0 0 1 0 6.5H9a3.2 3.2 0 0 0 0 6.5h6.4"/></svg>{trajetEtat === 'cherche' ? tr('gt.trajetCherche') : etapes.length > ETAPES_MAX + 1 ? tr('crv2.trajet.premiers', { n: ETAPES_MAX + 1, reste: etapes.length - ETAPES_MAX - 1 }) : tr('gt.trajet')}</button> : null}
      <button type="button" className="apt-geo-agrandir" aria-expanded={grand ? 'true' : 'false'} aria-label={tr(grand ? 'atel.carte.reduire' : 'atel.carte.agrandir')} data-av-carte-agrandir="" onClick={() => setGrand((g) => !g)}><IcAgrandir grand={grand}/></button>
    </div>
  );
}
