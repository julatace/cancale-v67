// ════════════════════════════════════════════════════════════════════════════
//  UN MEUBLE DESSINÉ (19 nov. 2026, lot stock-etiquetage) — Julien : « Fais une meilleure représentation du meuble […]
//  Je veux voir le meuble d'un peu plus loin : qu'il occupe toute la largeur de l'écran » ; décision du 19 nov. : garder
//  des meubles DESSINÉS.
//  Le dessin : le bâti (sa couleur, src/etageres/reglages.js du lot v4 validé), ses tablettes, une boîte par case prise
//  (sa teinte, son étiquette au N° EN GRAND), un creux par case libre. Trois façons de le dessiner, celles de la v4 :
//  Cartons (des boîtes sur des planches), Rayonnage (étiquettes d'entrepôt, N° en grand), Plan (vu de dessus).
//  `mode` : 'loin' (vue d'ensemble : jamais de photo, le N° lisible de loin, rien ne se touche case par case) ·
//           'pres' (le meuble seul ou la séance « Ranger » : chaque case se touche, 44 px au moins, photo si son
//           étiquette le demande et que la densité n'est pas « de loin »).
//  C'est une VUE : aucune donnée lue, aucune règle. `info(i)` rend ce que l'écran sait de la case i (src/ecrans/Stock.jsx :
//  `caseInfo`) — null = libre ; { num, cle, etat: 'vendue' | 'plusenligne' | '', double, notee, photo }.
//  « À sortir » (ambre), « Plus en ligne » (ambre en pointillé) et « En double » (rouge, le seul) se disent toujours.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { reglagesDe, couleurMeuble, teinteCarton, etiquetteVue } from '../etageres/reglages.js';
import { placesCase, caseHors, caseAbsorbee, caseFusionnee, divisionsCase } from '../caseCapacite.js';   // (4 déc., stock-simple)
import './meubles.css';

// Au-delà, la vue d'ensemble dessine les boîtes sans leur N° (le meuble seul les montre).
const CASES_MAX_LOIN = 400;

export default function MeubleDessin({ m, info, mode = 'loin', vise = null, ici = null, arrivee = '', onCase = null, refCase = null, attrs = null }) {
  if (!m) return null;
  const cols = Math.max(1, Number(m.cols) || 1), rows = Math.max(1, Number(m.rows) || 1);
  const reg = reglagesDe(m);
  const vue = etiquetteVue(reg);
  const couleur = couleurMeuble(m);
  const pres = mode === 'pres';
  const sansNum = !pres && cols * rows > CASES_MAX_LOIN;
  const nom = String(m.name || '');
  const cases = [];
  // (4 déc., stock-simple) Un PORTANT : chaque rangée est une barre, chaque case un cintre. Une case HORS SERVICE se dessine
  // barrée et ne se touche pas ; une GRANDE case prend la place de sa voisine de droite (absorbée : rien n'est dessiné) ;
  // une case DIVISÉE montre ses compartiments ; une case qui tient plusieurs articles dit « 3/6 ».
  const portant = m.type === 'portant';
  for (let r = 0; r < rows; r++) {
    const ligne = [];
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (caseAbsorbee(m, i)) continue;
      const kH = String(m.id) + ':' + i;
      if (caseHors(m, i)) {
        ligne.push(<span key={kH} className="sm-case is-hors" data-sm-case={kH} data-sm-hors="" aria-label={tr('stp.case.hors', { r: r + 1, c: c + 1 })}><span className="sm-hors" aria-hidden="true"/></span>);
        continue;
      }
      const o = info ? info(i) : null;
      const cap = placesCase(m, i), div = divisionsCase(m, i), grande = caseFusionnee(m, i);
      const k = String(m.id) + ':' + i;
      const estVise = vise === i, estIci = ici === i, estArrivee = !!(o && arrivee && o.cle === arrivee);
      const etat = o ? (o.double ? 'doublon' : o.etat || '') : '';
      const libelle = o ? tr('sm.case.prise', { num: String(o.num), r: r + 1, c: c + 1 }) + (o.articles && o.articles.length > 1 ? ' · ' + tr('cap.etAutres', { nums: o.articles.slice(1).map((a) => 'N°' + a.num).join(', ') }) : '') + (etat === 'vendue' ? ' · ' + tr('sm.case.vendue') : etat === 'plusenligne' ? ' · ' + tr('sm.case.plusEnLigne') : etat === 'doublon' ? ' · ' + tr('sm.case.double') : '')
        : tr('sm.case.libre', { r: r + 1, c: c + 1 });
      // (1er déc., lot etagere-plusieurs) Une case qui porte PLUSIEURS articles : le premier dessiné, « +N » pour les autres.
      const nArt = o && Array.isArray(o.articles) ? o.articles.length : (o ? 1 : 0);
      const compte = cap > 1 && div <= 1 && nArt > 0 ? <span className="sm-cap" data-sm-cap={`${nArt}/${cap}`} aria-hidden="true">{nArt}/{cap}</span> : null;
      const aSortir = etat === 'vendue' ? <span className="sm-sortir" data-sm-a-sortir="" aria-hidden="true">{tr('stp.aSortir')}</span> : null;
      const dedans = div > 1 ? (
        <span className="sm-divs" data-sm-div={div}>
          {Array.from({ length: div }, (_, j) => { const a = o && Array.isArray(o.articles) ? o.articles[j] : null; return a
            ? <span key={kH + ':c' + j} className="sm-div is-prise" data-etat={a.etat === 'vendue' ? 'vendue' : undefined}><span className="sm-n" style={{ '--sm-len': Math.max(2, String(a.num).length) }}>{String(a.num)}</span></span>
            : <span key={kH + ':c' + j} className="sm-div" aria-hidden="true"/>; })}
        </span>
      ) : o ? (
        <span className="sm-boite" data-teinte={teinteCarton(reg, o.num)} data-etat={etat || undefined} data-notee={o.notee ? '' : undefined}>
          {pres && vue.photo && o.photo ? <img className="sm-photo" src={o.photo} alt="" loading="lazy" decoding="async" draggable="false"/> : null}
          {sansNum ? null : <span className="sm-etiq"><span className="sm-n" style={{ '--sm-len': Math.max(2, String(o.num).length) }}>{String(o.num)}</span></span>}
          {nArt > 1 && !compte ? <span className="sm-plus" aria-hidden="true" data-sm-plus={nArt - 1}>{tr('cap.plus', { n: nArt - 1 })}</span> : null}
          {compte}
        </span>
      ) : <span className="sm-trou" aria-hidden="true">{compte}</span>;
      const cls = 'sm-case' + (o ? ' is-prise' : ' is-libre') + (estVise ? ' is-vise' : '') + (estIci ? ' is-ici' : '') + (estArrivee ? ' is-arrive' : '') + (grande ? ' is-grande' : '') + (etat === 'vendue' ? ' is-a-sortir' : '');
      const data = { 'data-sm-case': k, 'data-sr-case': k, 'data-case-num': o && o.cle ? o.cle : undefined, 'data-sm-vise': estVise ? '' : undefined, 'data-sm-etat': etat || undefined,
        'data-sm-grande': grande ? '' : undefined, 'data-sm-places': cap > 1 ? cap : undefined };
      ligne.push(onCase
        ? <button key={k} type="button" className={cls} {...data} ref={refCase ? (el) => refCase(i, el) : undefined} aria-label={libelle} aria-current={estIci ? 'true' : undefined} disabled={estIci} onClick={() => onCase(i)}>{dedans}{aSortir}{estVise ? <span className="sm-ici-mot" aria-hidden="true">{tr('sm.ici')}</span> : null}</button>
        : <span key={k} className={cls} {...data} ref={refCase ? (el) => refCase(i, el) : undefined}>{dedans}{aSortir}{estVise ? <span className="sm-ici-mot" aria-hidden="true">{tr('sm.ici')}</span> : null}</span>);
    }
    cases.push(<div key={r} className={'sm-etage' + (portant ? ' sm-barre' : '')} data-sm-rangee={r + 1}>{portant ? <span className="sm-tringle" aria-hidden="true"/> : null}{ligne}</div>);
  }
  return (
    <div className="sm-meuble" data-sm-meuble={String(m.id)} data-sm-forme={m.type || 'etagere'} data-sm-affichage={reg.affichage} data-sm-couleur={couleur} data-sm-mode={mode}
      data-sm-cols={cols} data-sm-rows={rows} style={{ '--sm-cols': cols }} role={onCase ? 'group' : 'img'} aria-label={nom} {...(attrs || {})}>
      <div className="sm-bati">
        <div className="sm-corps">{cases}</div>
      </div>
      <span className="sm-pieds" aria-hidden="true"/>
    </div>
  );
}
