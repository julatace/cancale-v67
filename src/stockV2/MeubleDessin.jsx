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
import { plancheSous } from './meubleVue.js';
import { photoAssez, facteurEcran } from '../photoTaille.js';   // (29 déc., revue stock) la plus petite photo connue qui suffit à la case
import './meubles.css';
import './meuble-vu.css';

// Au-delà, la vue d'ensemble dessine les boîtes sans leur N° (le meuble seul les montre).
const CASES_MAX_LOIN = 400;

// ════════════════════════════════════════════════════════════════════════════
//  LE PORTANT (7 déc. 2026, lot stock-portants) — Julien : « Améliore stock les portant sont mal représenté ».
//  Avant : une barre fine au-dessus des MÊMES boîtes en carton que l'étagère, un seul N° par case (« 4/4 » posé dessus,
//  les autres en « +3 »). Maintenant un portant se lit comme un portant : une TRINGLE par barre, tenue par deux MONTANTS
//  sur un SOCLE à roulettes ; chaque article est PENDU sur un cintre avec SON N° (3 pulls et une paire dans une case =
//  4 cintres côte à côte, dans l'ordre où ils ont été rangés) ; une place libre = un cintre vide ; une case qui tient N
//  articles prend la largeur de N cintres ; le bout de chaque tringle dit « articles/places » de la barre.
//  C'est une VUE (aucune donnée écrite) : les N° viennent de `info(i).articles` (chacun SA clé, §5 — la place se partage,
//  jamais le N°) ; le rouge reste celui de DEUX paires sous UN N° (`double`), « à sortir » est l'encre.
// ════════════════════════════════════════════════════════════════════════════
// Au plus 6 cintres VIDES dessinés par case (une case de 20 se lirait en traits) : le compte exact est au bout de la tringle.
const CINTRES_VIDES_MAX = 6;
// Ce qu'une case du portant occupe sur la tringle, en cintres (sa place, au moins ses articles ; une grande case : 2).
function largeurCase(m, i, nArt) { return Math.max(1, placesCase(m, i), nArt, caseFusionnee(m, i) ? 2 : 1); }
// Le compte d'un portant (ou d'une barre) : articles pendus / places — la MÊME règle que les cintres dessinés.
export function comptePortant(m, info, barre = null) {
  const cols = Math.max(1, Number(m && m.cols) || 1), rows = Math.max(1, Number(m && m.rows) || 1);
  let n = 0, t = 0;
  for (let r = 0; r < rows; r++) {
    if (barre != null && r !== barre) continue;
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (caseHors(m, i) || caseAbsorbee(m, i)) continue;
      const o = info ? info(i) : null;
      const k = o ? (Array.isArray(o.articles) ? o.articles.length : 1) : 0;
      n += k; t += Math.max(placesCase(m, i), k);
    }
  }
  return { n, t };
}

function Portant({ m, info, mode, vise, ici, arrivee, onCase, refCase, attrs }) {
  const cols = Math.max(1, Number(m.cols) || 1), rows = Math.max(1, Number(m.rows) || 1);
  const reg = reglagesDe(m);
  const couleur = couleurMeuble(m);
  const pres = mode === 'pres';
  const nom = String(m.name || '');
  // Toutes les tringles à la MÊME mesure (la plus longue, en cintres) : un cintre a la même largeur d'une barre à l'autre.
  const barres = [];
  let unitesMax = 1;
  for (let r = 0; r < rows; r++) {
    const cases = [];
    let unites = 0;
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (caseAbsorbee(m, i)) continue;
      const k = String(m.id) + ':' + i;
      if (caseHors(m, i)) {
        unites += 1;
        cases.push(<span key={k} className="sm-case is-hors" data-sm-case={k} data-sm-hors="" style={{ gridColumn: 'span 1' }} aria-label={tr('stp.case.hors', { r: r + 1, c: c + 1 })}><span className="sm-hors" aria-hidden="true"/></span>);
        continue;
      }
      const o = info ? info(i) : null;
      const arts = o ? (Array.isArray(o.articles) && o.articles.length ? o.articles : [o]) : [];
      const cap = placesCase(m, i), grande = caseFusionnee(m, i);
      const w = largeurCase(m, i, arts.length);
      unites += w;
      const vides = Math.max(0, Math.min(cap, Math.max(CINTRES_VIDES_MAX, arts.length)) - arts.length);
      const estVise = vise === i, estIci = ici === i, estArrivee = !!(o && arrivee && arts.some((a) => a.cle === arrivee));
      const aSortirIci = arts.some((a) => !a.double && a.etat === 'vendue');
      const cintres = [
        ...arts.map((a, j) => {
          const etat = a.double ? 'doublon' : a.etat || '';
          return (
            <span key={(a.cle || a.num) + ':' + j} className="sm-cintre" data-sm-cintre={String(a.num)} data-etat={etat || undefined} data-notee={a.notee ? '' : undefined}>
              <span className="sm-crochet" aria-hidden="true"/>
              <span className="sm-habit" data-teinte={teinteCarton(reg, a.num)}>
                <span className="sm-etiq"><span className="sm-n" style={{ '--sm-len': Math.max(2, String(a.num).length) }}>{String(a.num)}</span></span>
              </span>
              {etat === 'vendue' ? <span className="sm-sortir" data-sm-a-sortir="" aria-hidden="true">{tr('stp.aSortir')}</span> : null}
            </span>);
        }),
        ...Array.from({ length: vides }, (_, j) => (
          <span key={'v' + j} className="sm-cintre is-libre" data-sm-cintre-libre="" aria-hidden="true"><span className="sm-crochet"/><span className="sm-habit"/></span>)),
      ];
      const libelle = arts.length
        ? arts.map((a) => tr('natif.plaque.numero', { numero: String(a.num) }) + (a.double ? ' · ' + tr('sm.case.double') : a.etat === 'vendue' ? ' · ' + tr('sm.case.vendue') : a.etat === 'plusenligne' ? ' · ' + tr('sm.case.plusEnLigne') : '')).join(', ')
          + ' — ' + tr('port.ou', { r: r + 1, c: c + 1 }) + (cap > 1 ? ' · ' + tr('cap.compte', { n: arts.length, t: cap }) : '')
        : tr('port.libre', { r: r + 1, c: c + 1 });
      const cls = 'sm-case' + (o ? ' is-prise' : ' is-libre') + (estVise ? ' is-vise' : '') + (estIci ? ' is-ici' : '') + (estArrivee ? ' is-arrive' : '') + (grande ? ' is-grande' : '') + (aSortirIci ? ' is-a-sortir' : '');
      const data = { 'data-sm-case': k, 'data-sr-case': k, 'data-case-num': o && o.cle ? o.cle : undefined, 'data-sm-vise': estVise ? '' : undefined,
        'data-sm-etat': o ? ((o.double ? 'doublon' : o.etat) || undefined) : undefined, 'data-sm-grande': grande ? '' : undefined, 'data-sm-places': cap > 1 ? cap : undefined, 'data-sm-unites': w,
        style: { gridColumn: 'span ' + w, '--sm-k': cintres.length } };
      const dedans = <><span className="sm-cintres" aria-hidden="true">{cintres}</span>{estVise ? <span className="sm-ici-mot" aria-hidden="true">{tr('sm.ici')}</span> : null}</>;
      cases.push(onCase
        ? <button key={k} type="button" className={cls} {...data} ref={refCase ? (el) => refCase(i, el) : undefined} aria-label={libelle} aria-current={estIci ? 'true' : undefined} disabled={estIci} onClick={() => onCase(i)}>{dedans}</button>
        : <span key={k} className={cls} {...data} ref={refCase ? (el) => refCase(i, el) : undefined} role="img" aria-label={libelle}>{dedans}</span>);
    }
    unitesMax = Math.max(unitesMax, unites);
    const cb = comptePortant(m, info, r);
    barres.push(
      <div key={r} className="sm-etage sm-barre" data-sm-rangee={r + 1}>
        <span className="sm-tringle" data-sm-tringle="" aria-hidden="true"/>
        <span className="sm-remplissage" data-sm-remplissage={cb.n + '/' + cb.t} aria-label={tr('port.barre', { r: r + 1, n: cb.n, t: cb.t })}>{tr('cap.compte', { n: cb.n, t: cb.t })}</span>
        <div className="sm-barre-cases">{cases}</div>
      </div>);
  }
  return (
    <div className="sm-meuble" data-sm-meuble={String(m.id)} data-sm-forme="portant" data-sm-affichage={reg.affichage} data-sm-couleur={couleur} data-sm-neutre={m.couleur ? undefined : ''} data-sm-mode={mode}
      data-sm-cols={cols} data-sm-rows={rows} style={{ '--sm-cols': unitesMax }} role={onCase ? 'group' : 'img'} aria-label={nom} {...(attrs || {})}>
      <div className="sm-bati">
        <span className="sm-montant" data-sm-montant="g" aria-hidden="true"/>
        <span className="sm-montant" data-sm-montant="d" aria-hidden="true"/>
        <div className="sm-corps">{barres}</div>
        <span className="sm-socle" data-sm-socle="" aria-hidden="true"><span className="sm-roue"/><span className="sm-roue"/><span className="sm-roue"/><span className="sm-roue"/></span>
      </div>
    </div>
  );
}

export default function MeubleDessin({ m, info, mode = 'loin', vise = null, ici = null, arrivee = '', onCase = null, refCase = null, attrs = null }) {
  if (!m) return null;
  if (m.type === 'portant') return <Portant m={m} info={info} mode={mode} vise={vise} ici={ici} arrivee={arrivee} onCase={onCase} refCase={refCase} attrs={attrs}/>;
  const cols = Math.max(1, Number(m.cols) || 1), rows = Math.max(1, Number(m.rows) || 1);
  const reg = reglagesDe(m);
  const vue = etiquetteVue(reg);
  const couleur = couleurMeuble(m);
  const pres = mode === 'pres';
  const sansNum = !pres && cols * rows > CASES_MAX_LOIN;
  const nom = String(m.name || '');
  const sous = plancheSous(m);   // (27 déc.) la planche seulement là où il y en a une
  const cases = [];
  // (4 déc., stock-simple) Une case HORS SERVICE se dessine barrée et ne se touche pas ; une GRANDE case prend la place de sa
  // voisine de droite (absorbée : rien n'est dessiné) ; une case DIVISÉE montre ses compartiments ; une case qui tient
  // plusieurs articles dit « 3/6 ». (7 déc.) Le portant a son propre dessin (`Portant`, ci-dessus).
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
          {pres && vue.photo && o.photo ? <img className="sm-photo" src={photoAssez(o.photo, Math.ceil(facteurEcran() * 120))} alt="" loading="lazy" decoding="async" draggable="false"/> : null}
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
    cases.push(<div key={r} className="sm-etage" data-sm-rangee={r + 1} data-sm-sans-planche={Array.from({ length: cols }, (_, c) => sous(r + 1, c + 1)).some(Boolean) ? undefined : ''}>{ligne}</div>);
  }
  return (
    <div className="sm-meuble" data-sm-meuble={String(m.id)} data-sm-forme={m.type || 'etagere'} data-sm-affichage={reg.affichage} data-sm-couleur={couleur} data-sm-neutre={m.couleur ? undefined : ''} data-sm-mode={mode}
      data-sm-cols={cols} data-sm-rows={rows} style={{ '--sm-cols': cols }} role={onCase ? 'group' : 'img'} aria-label={nom} {...(attrs || {})}>
      <div className="sm-bati">
        <div className="sm-corps">{cases}</div>
      </div>
      <span className="sm-pieds" aria-hidden="true"/>
    </div>
  );
}
