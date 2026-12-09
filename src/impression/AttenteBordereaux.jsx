// ════════════════════════════════════════════════════════════════════════════
//  LA GÉNÉRATION DES BORDEREAUX (9 déc., lot v4-bordereaux — animation validée par Julien :
//  scratchpad animations/01-bordereau-propose ; durées, courbes et géométries recopiées de sa page).
//  Tout suit les étapes RÉELLES de `composerLot` (`progression.etats` : 'lu' = SON PDF reçu, 'pose' = SON N° tamponné,
//  'ko' = raté) — rien n'est simulé, rien ne boucle pour faire patienter :
//   · avant le 1er PDF : un contour pointillé qui respire (opacité .75 → 1, 2,8 s) ;
//   · un PDF reçu ⇒ SON étiquette arrive sur la pile (300 ms, cubic-bezier(.23,1,.32,1), 18 px plus haut, 1,035 → 1) ;
//     celles d'avant s'enfoncent (9 px, −2 %, plus sombres, 3 visibles) ;
//   · SON N° posé ⇒ l'étiquette revient sur le dessus, le tampon (plaque gravée « N° 45 ») descend (200 ms,
//     cubic-bezier(.5,0,.75,.9)), touche, s'écrase à peine (1,045 × 0,93) et se pose sur un ressort doux ; une trace
//     d'encre s'étale de 10 % et s'efface (320 ms) ;
//   · « n sur N » à une place FIXE : n = les PDF réellement reçus (jamais inventé), le chiffre roule (260 ms) ; une case
//     par bordereau dessous : grise = PDF reçu, blanche = N° posé, cerclée = raté ;
//   · fin : une coche blanche se dessine, puis l'étiquette du dessus va à sa place sur SA feuille A4 (420 ms,
//     cubic-bezier(.32,.72,0,1)) — `onFin` ; un raté n'a AUCUNE étiquette (on n'invente pas un PDF qu'on n'a pas) :
//     une carte « N°x · PDF pas reçu » sous la légende, et l'aperçu imprime les autres tout de suite (« Réessayer ») ;
//   · `prefers-reduced-motion` : les mêmes états, fixes, sans mouvement ; la fin passe tout de suite à l'aperçu.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import '../natif/v4-bordereaux.css';

const reduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const STAMP = 520;          // le geste du tampon : descente 200 + contact + repos (maquette)
const T_COCHE = 120, T_FEUILLE = 900, T_VOL = 420 + 60;
const S = 346;              // la feuille A4 de la scène (px) — celle de la maquette
const RAISONS_COURTES = ['pasLu', 'sansPdf', 'illisible', 'retourSansPdf', 'retourIllisible'];
export const raisonCourte = (r) => tr(`tampons.bx.raison.${RAISONS_COURTES.includes(r) ? r : 'pasLu'}`);

// L'étiquette 10×15 STYLISÉE (aucune donnée : des traits, un faux code-barres, un faux QR), en SVG mm — celle de la maquette.
function alea(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const _papiers = new Map();
export function papierSvg(seed = 7) {
  if (_papiers.has(seed)) return _papiers.get(seed);
  const r = alea(seed), gris = '#C4C3BD', fonce = '#8B8A85', encre = '#1A1A1C';
  let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 150" preserveAspectRatio="none" aria-hidden="true">';
  s += '<rect width="100" height="150" fill="#EFEEE9"/><rect x="5" y="5" width="30" height="9" rx="1.2" fill="#2A2A2D"/>';
  s += `<rect x="62" y="6" width="33" height="2.2" rx="1" fill="${gris}"/><rect x="72" y="10.5" width="23" height="2.2" rx="1" fill="${gris}"/>`;
  s += `<rect x="5" y="19" width="${(42 + r() * 8).toFixed(1)}" height="2" rx="1" fill="${gris}"/><rect x="5" y="23.5" width="${(30 + r() * 10).toFixed(1)}" height="2" rx="1" fill="${gris}"/><rect x="5" y="28" width="${(22 + r() * 8).toFixed(1)}" height="2" rx="1" fill="${gris}"/>`;
  s += `<rect x="5" y="36" width="20" height="2" rx="1" fill="${gris}"/>`;
  for (const [y, a, b] of [[41, 48, 10], [47, 40, 12], [53, 30, 12], [59, 24, 8]]) s += `<rect x="5" y="${y}" width="${(a + r() * b).toFixed(1)}" height="3.4" rx="1.2" fill="${fonce}"/>`;
  let x = 8; while (x < 92) { const w = 0.5 + Math.floor(r() * 4) * 0.45; if (x + w > 92) break; s += `<rect x="${x.toFixed(2)}" y="71" width="${w.toFixed(2)}" height="22" fill="${encre}"/>`; x += w + 0.45 + Math.floor(r() * 3) * 0.45; }
  s += `<rect x="25" y="95.5" width="50" height="2.2" rx="1" fill="${gris}"/>`;
  const q = 30 / 21, ox = 63, oy = 105;
  for (let i = 0; i < 21; i++) for (let j = 0; j < 21; j++) {
    if ((i < 8 && j < 8) || (i > 12 && j < 8) || (i < 8 && j > 12)) continue;
    if (r() < 0.47) s += `<rect x="${(ox + i * q).toFixed(2)}" y="${(oy + j * q).toFixed(2)}" width="${q.toFixed(2)}" height="${q.toFixed(2)}" fill="${encre}"/>`;
  }
  const finder = (fx, fy) => `<rect x="${ox + fx * q}" y="${oy + fy * q}" width="${7 * q}" height="${7 * q}" fill="${encre}"/><rect x="${ox + (fx + 1) * q}" y="${oy + (fy + 1) * q}" width="${5 * q}" height="${5 * q}" fill="#EFEEE9"/><rect x="${ox + (fx + 2) * q}" y="${oy + (fy + 2) * q}" width="${3 * q}" height="${3 * q}" fill="${encre}"/>`;
  s += finder(0, 0) + finder(14, 0) + finder(0, 14) + '</svg>';
  _papiers.set(seed, s);
  return s;
}

const IMPR_COCHE = (
  <svg className="vrm-bx-coche" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.5" pathLength="1"/><path d="M12.5 20.5l5 5 10-10.5" pathLength="1"/></svg>
);

export default function AttenteBordereaux({ lignes, progression, papier = 'normale', fini = false, echec = false, onFin = null, onReessayer = null }) {
  const etats = (progression && progression.etats) || {}, raisons = (progression && progression.raisons) || {};
  const total = lignes.length;
  // L'ordre de la pile : une étiquette va sur le DESSUS quand SON PDF arrive, puis quand SON N° est posé (le tampon se voit).
  const memo = React.useRef({ ordre: [], vus: {}, poseA: {}, recus: {}, avant: 0 });
  const M = memo.current, maintenant = typeof performance !== 'undefined' ? performance.now() : Date.now();
  for (const l of lignes) {
    const e = etats[l.cle];
    // (9 déc.) Un raté n'entre PAS dans la pile : aucune étiquette inventée pour un PDF qu'on n'a pas — il est dit en carte.
    if (e === 'ko' && M.ordre.includes(l.cle)) { M.ordre = M.ordre.filter((c) => c !== l.cle); M.vus[l.cle] = e; }
    if (e !== 'lu' && e !== 'pose') continue;
    M.recus[l.cle] = 1;
    if (M.vus[l.cle] === e) continue;
    M.vus[l.cle] = e; M.ordre = M.ordre.filter((c) => c !== l.cle).concat(l.cle);
    if (e === 'pose') M.poseA[l.cle] = maintenant;
  }
  const parCle = new Map(lignes.map((l, i) => [l.cle, { ...l, i }]));
  const arrivees = M.ordre.filter((c) => parCle.has(c));
  // n ne recule JAMAIS : un PDF reçu reste compté (même si son tampon rate ensuite — la carte le dit).
  const recus = lignes.filter((l) => M.recus[l.cle]).length;
  const enMain = lignes.filter((l) => etats[l.cle] === 'lu' || etats[l.cle] === 'pose').length;
  const poses = lignes.filter((l) => etats[l.cle] === 'pose').length;
  const kos = lignes.filter((l) => etats[l.cle] === 'ko');
  // Le chiffre qui roule : l'ancien sort par le haut, le nouveau entre par le bas.
  const ancien = React.useRef({ n: recus, avant: null });
  if (ancien.current.n !== recus) ancien.current = { n: recus, avant: ancien.current.n };

  // ── La fin : coche, puis l'étiquette sur sa feuille, puis l'aperçu (`onFin`) ──
  const [fin, setFin] = React.useState('');   // '' · 'coche' · 'feuille'
  const onFinRef = React.useRef(onFin); onFinRef.current = onFin;
  React.useEffect(() => {
    if (!fini) return undefined;
    // Rien n'est arrivé à l'écran (un bordereau seul composé d'un trait, une préparation faite avant) ou mouvement réduit :
    // l'aperçu tout de suite — un contenu prêt n'attend pas une animation.
    if (reduit() || !arrivees.length) { if (onFinRef.current) onFinRef.current(); return undefined; }
    const derniere = Math.max(0, ...Object.values(M.poseA));
    const t = performance.now(), reste = Math.max(0, derniere + STAMP - t) + T_COCHE;
    const ids = [];
    ids.push(setTimeout(() => setFin('coche'), reste));
    ids.push(setTimeout(() => setFin('feuille'), reste + T_FEUILLE));
    ids.push(setTimeout(() => { if (onFinRef.current) onFinRef.current(); }, reste + T_FEUILLE + T_VOL));
    return () => ids.forEach(clearTimeout);
  }, [fini]);   // eslint-disable-line react-hooks/exhaustive-deps

  const phase = echec ? 'echec' : fin ? 'fin' : enMain + kos.length < total ? 'lecture' : poses + kos.length < total ? 'tampon' : 'fin';
  const coche = fin && !kos.length && !echec;
  const dessus = arrivees[arrivees.length - 1];
  const thermique = papier === 'thermique';
  // La place de l'étiquette sur la feuille (A4 : à 12 mm du coin, taille réelle ; thermique : la page, c'est elle).
  const kA4 = S / 210, wL = 100 * kA4;
  const vol = thermique ? { x: 0, y: (S * 297 / 210) / 2 - 191, k: Math.min(S / 180, (S * 297 / 210) / 270) } : { x: -S / 2 + 12 * kA4 + wL / 2, y: 12 * kA4 + (150 * kA4) / 2 - 191, k: wL / 180 };
  const chiffres = String(total).length;
  const legende = echec ? tr('tampons.bx.echec') : kos.length && fin ? tr('tampons.bx.prets', { n: recus }) : coche ? tr('tampons.bx.fini') : tr('tampons.bx.prepare');
  return (
    <div className="vrm-bx-scene" data-acc-pendant="colis.imprimer" data-impr-apercu-prepare="" data-impr-attente={phase} data-impr-attente-fait={recus} data-impr-attente-total={total}
      data-impr-attente-poses={poses} data-fin={fin || undefined} data-papier={papier}>
      <div className="vrm-bx-feuille" data-on={fin === 'feuille' ? '1' : undefined} aria-hidden="true">{thermique ? null : <i className="vrm-bx-decoupe"/>}</div>
      <div className="vrm-bx-fantome" data-on={arrivees.length ? undefined : '1'} aria-hidden="true"/>
      <div className="vrm-bx-pile" aria-hidden="true">
        {arrivees.map((cle, rang) => {
          const l = parCle.get(cle), e = etats[cle], prof = arrivees.length - 1 - rang, haut = cle === dessus;
          const st = { zIndex: 10 + rang, '--prof': Math.min(prof, 4) };
          if (fin === 'feuille') { if (haut) st.transform = `translate(${vol.x}px, ${vol.y}px) scale(${vol.k})`; else st.opacity = 0; }
          return (
            <div key={cle} className={'vrm-bx-etiq' + (haut ? ' is-dessus' : '')} data-impr-attente-carte={cle} data-etat={e} style={st}>
              <div className="vrm-bx-etiq-corps">
                <span className="vrm-bx-papier" dangerouslySetInnerHTML={{ __html: papierSvg(11 + (l.i % 9) * 7) }}/>
                {e === 'pose' ? <i className="vrm-bx-trace"/> : null}
                {e === 'pose' ? <span className="vrm-bx-tampon" data-impr-attente-tampon={l.num || ''}>{l.num ? <><small>N°</small><b>{l.num}</b></> : <b>✓</b>}</span> : null}
              </div>
            </div>
          );
        })}
      </div>
      <div className="vrm-bx-compteur" role="status" aria-live="polite" aria-label={tr('tampons.apx.attente.aria', { fait: recus, total })} data-coche={coche ? '1' : undefined}>
        <span className="vrm-bx-cpt">
          <span className="vrm-bx-chiffre" style={{ minWidth: `${0.62 * chiffres}em` }} data-impr-attente-n={recus}>
            {ancien.current.avant != null ? <span key={`a${ancien.current.n}`} className="vrm-bx-c-vieux">{ancien.current.avant}</span> : null}
            <span key={`n${recus}`} className={ancien.current.avant != null ? 'vrm-bx-c-neuf' : ''}>{recus}</span>
          </span>
          <span className="vrm-bx-sur">{tr('tampons.bx.sur', { total })}</span>
        </span>
        {IMPR_COCHE}
      </div>
      <div className="vrm-bx-segs" aria-hidden="true" data-n={total} style={total > 12 ? { gap: total > 24 ? 2 : 3 } : undefined}>
        {lignes.map((l) => <i key={l.cle} data-etat={etats[l.cle] || 'attente'} style={total > 12 ? { width: Math.max(3, Math.floor((300 - total * 3) / total)) } : undefined}/>)}
      </div>
      <p className="vrm-bx-legende" role={echec ? 'alert' : undefined} data-impr-attente-legende="">{legende}</p>
      {/* Les ratés (maquette « Un bordereau manque ») : pendant la préparation, SA case reste vide (contour) — jamais une
          étiquette dessinée ; la préparation finie, une carte « N°27 · PDF pas reçu » et « Réessayer » (≤ 2, puis « +n »). */}
      {kos.length && fini ? (
        <div className="vrm-bx-kos" role="alert">
          {kos.slice(0, 2).map((l, i) => (
            <div key={l.cle} className="vrm-bx-manque vrm-bx-ko" data-impr-attente-ko={l.cle} data-raison={raisons[l.cle] || 'pasLu'}>
              <p><b>{l.num ? `N°${l.num}` : tr('tampons.apx.sansNum')}</b><span>{` · ${raisonCourte(raisons[l.cle])}`}</span></p>
              {i === 0 && onReessayer ? <button type="button" data-impr-attente-reessayer="" onClick={onReessayer}>{tr('tampons.apx.reessayer')}</button> : null}
            </div>
          ))}
          {kos.length > 2 ? <p className="vrm-bx-ko-plus">{`+${kos.length - 2}`}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
