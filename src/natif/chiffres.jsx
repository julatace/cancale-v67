// ════════════════════════════════════════════════════════════════════════════
//  src/natif/chiffres.jsx — LES PIÈCES DE « MES CHIFFRES », PARTAGÉES (19 déc. 2026, lot style-mes-chiffres)
//  Julien, devant les captures de Mes chiffres : « J'aime bien les nouvelles planches, c'est ça que je veux pour le site. »
//  Sorties telles quelles de src/natif/ecrans/StatsVendeur.jsx pour que chaque écran prenne LE MÊME code (contrat :
//  docs/design/STYLE-MES-CHIFFRES.md). Le héros reste `GrandChiffre` (src/natif/v4.jsx).
//
//    <Tuile k lib val sous etat onClick bon/>                  une tuile : libellé 13 gris, valeur 24/700 (« € » 16 gris), une ligne 12 gris
//    <Tuiles deux>…</Tuiles>                                   la grille des tuiles (2 colonnes au téléphone, 5 à l'ordinateur ; `deux` : 2)
//    <SegmentPeriode options={[{k,lib}]} valeur onChoisir/>     le rail segmenté (Jour · Semaine · Mois…), la pastille dans le rail
//    <PuceFiltre k lib valeur choix onChange nomDe/>            la puce de filtre « Marque ⌄ » et sa feuille de choix
//    <Rangs …/> · <Batons …/>                                    les rangs (nom · valeur · piste) et les bâtons (le choisi à l'encre)
//  Aucun nombre n'est calculé ici ; chaque valeur porte son data-* (bancs). Tout texte arrive déjà passé par tr().
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { Feuille } from './Feuille.jsx';
import { IconeV3 } from './v3.jsx';
import './chiffres.css';

const cts = (v) => (v == null || !Number.isFinite(Number(v)) ? '' : String(Math.round(Number(v) * 100)));
export const separerEuro = (t) => { const m = /^(.*?)[\s\u00a0\u202f]*€$/.exec(String(t)); return m ? [m[1], '€'] : [String(t), '']; };
const separer = separerEuro;

// ── La grille des tuiles. ──
export function Tuiles({ deux = false, attrs = null, children }) {
  return <div className={'svd-cases mc-tuiles' + (deux ? ' svd-cases-2' : '')} {...(attrs || {})}>{children}</div>;
}

// ── Le rail segmenté de Mes chiffres (la période) : `options` [{ k, lib }], `cle` le data-* de chaque choix (bancs). ──
export function SegmentPeriode({ options = [], valeur, onChoisir, libelle = '', className = '', cle = 'data-mc-choix', attrs = null }) {
  return (
    <div className={'n-v4-ind-seg mc-segment' + (className ? ' ' + className : '')} role="radiogroup" aria-label={libelle || undefined}
      style={{ gridTemplateColumns: `repeat(${Math.max(1, options.length)}, minmax(0, 1fr))` }} data-mc-segment={String(options.length)} {...(attrs || {})}>
      {options.map((o) => (
        <button key={o.k} type="button" role="radio" aria-checked={o.k === valeur ? 'true' : 'false'} className="n-v4-ind-seg-c" {...{ [cle]: o.k }}
          onClick={() => { if (onChoisir) onChoisir(o.k); }}>{o.lib}</button>
      ))}
    </div>
  );
}

// ── Une case : un nombre, son libellé, sa couverture ; toute la case se touche (≥ 96 px) et ouvre la liste. ──
export function Tuile({ k, lib, val, sous = '', etat = 'lu', onClick = null, attrs = null, bon = false }) {
  const [c, u] = val == null ? ['—', ''] : separer(val);
  const Corps = (
    <>
      <span className="svd-case-lib" data-mc-tuile-lib="">{lib}</span>
      <span data-mc-tuile-val="" className={'svd-case-val' + (val == null ? ' is-inconnu' : '') + (bon ? ' is-bon' : '')}>
        {etat === 'lecture' ? <span className="svd-os" aria-hidden="true"/> : <>{c}{u ? <small>{u}</small> : null}</>}
      </span>
      <span className="svd-case-sous">{etat === 'lecture' ? '' : sous || '\u00a0'}</span>
    </>
  );
  const a = { 'data-svd-case': k, 'data-svd-etat': etat, 'data-mc-tuile': k, ...(attrs || {}) };
  return onClick ? <button type="button" className="svd-case" onClick={onClick} {...a}>{Corps}</button> : <div className="svd-case" {...a}>{Corps}</div>;
}

// ── Des bâtons verticaux (une série, une teinte ; le choisi à l'encre) ; toucher/survol = la valeur dans un emplacement fixe. ──
// La clé d'un bâton : son mois (de), son jour (i) ou son heure (h), jamais sa place.
const cleBaton = (b) => String(b.de ?? b.i ?? b.h ?? b.lettre);
export function Batons({ k, serie, lib, valeur = (x) => x.v, titre = (x) => '', hachure = () => false, on = () => false, hauteur = 120, attrs = null }) {
  const [i, setI] = React.useState(null);
  const L = Array.isArray(serie) ? serie : [];
  const vals = L.map((x) => { const v = valeur(x); return v == null ? null : Number(v); });
  const max = Math.max(0, ...vals.filter((v) => v != null));
  const x = i != null ? L[i] : null;
  const ligne = x ? titre(x) : '';
  return (
    <div className="svd-batons" data-svd-batons={k} data-svd-valeurs={vals.map((v) => (v == null ? '' : String(Math.round(v * 100)))).join(',')} {...(attrs || {})}>
      <div className="svd-batons-ligne" aria-live="polite">{ligne || '\u00a0'}</div>
      <div className="svd-batons-zone" style={{ height: hauteur }} role="img" aria-label={lib} onPointerLeave={() => setI(null)}>
        {L.map((b, j) => {
          const v = vals[j];
          const h = v == null || !(max > 0) ? 0 : Math.max(v > 0 ? 3 : 0, Math.round((v / max) * (hauteur - 4)));
          return (
            <button key={cleBaton(b)} type="button" className={'svd-baton' + (on(b, j) ? ' on' : '') + (i === j ? ' is-touche' : '')} aria-label={titre(b)}
              onPointerEnter={() => setI(j)} onFocus={() => setI(j)} onBlur={() => setI(null)} onClick={() => setI(j)}>
              <i className={hachure(b) ? 'is-partiel' : ''} style={{ height: h }}/>
            </button>
          );
        })}
      </div>
      <div className="svd-batons-axe" aria-hidden="true">{L.map((b) => <span key={cleBaton(b)}>{b.lettre || ''}</span>)}</div>
    </div>
  );
}

// ── Des rangs : nom, valeur, piste fine (le premier à l'encre) ; une rangée se touche et ouvre SA liste. ──
export function Rangs({ k, groupes, max, nom, val, sous = null, onRang = null, premier = null, logo = null }) {
  return (
    <div className="svd-rangs" data-svd-rangs={k}>
      {groupes.map((g, i) => {
        const p = max > 0 ? Math.max(2, Math.round((g.mesure / max) * 100)) : 0;
        const corps = (
          <>
            <span className="svd-rang-nom">{logo ? logo(g) : null}<span>{nom(g)}</span></span>
            <span className="svd-rang-val">{val(g)}</span>
            {sous ? <span className="svd-rang-sous">{sous(g)}</span> : null}
            <span className="svd-rang-piste" aria-hidden="true"><i style={{ width: p + '%' }}/></span>
          </>
        );
        const a = { 'data-svd-rang': g.k, 'data-svd-rang-n': String(g.n == null ? '' : g.n), 'data-svd-rang-v': g.ca == null ? '' : cts(g.ca) };
        const cls = 'svd-rang' + ((premier ? premier === g.k : i === 0) ? ' is-on' : '');
        return onRang ? <button key={g.k} type="button" className={cls} onClick={() => onRang(g)} {...a}>{corps}</button> : <div key={g.k} className={cls} {...a}>{corps}</div>;
      })}
    </div>
  );
}

// ── Une puce de filtre : « Marque » ou la valeur choisie ; ouvre la feuille des choix (une rangée chacun, son nombre). ──
export function PuceFiltre({ k, lib, valeur, choix, onChange, nomDe = (x) => x, z = 19000, tous = '' }) {
  const [ouvert, setOuvert] = React.useState(false);
  const actif = !!valeur && valeur !== 'tous';
  const titre = actif ? nomDe(valeur) : lib;
  return (
    <>
      <button type="button" className="stc-puce svd-puce" role="radio" aria-checked={actif ? 'true' : 'false'} aria-haspopup="dialog"
        aria-label={lib + (actif ? ' : ' + titre : '')} onClick={() => setOuvert(true)} data-svd-filtre={k} data-svd-filtre-v={valeur || ''}>
        <span className="stc-puce-lib">{titre}</span>
        <svg className="svd-puce-chevron" width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </button>
      <Feuille ouverte={ouvert} onFermer={() => setOuvert(false)} titre={lib} detente="moitie" detentes={['moitie', 'pleine']} z={z} attrs={{ 'data-svd-feuille-filtre': k }}>
        <div className="stc-liste" role="radiogroup" aria-label={lib}>
          {[{ k: '', n: null, tous: true }, ...(choix || [])].map((o) => (
            <button key={o.k || '_'} type="button" role="radio" aria-checked={(valeur || '') === o.k ? 'true' : 'false'} className="stc-rangee"
              onClick={() => { setOuvert(false); onChange(o.k); }} data-svd-choix={o.k}>
              <span className="stc-rangee-lib">{o.tous ? (tous || tr('svd.tous')) : nomDe(o.k)}</span>
              <span className="stc-rangee-n">{o.n == null ? '' : nombre(o.n)}</span>
              <span className="stc-rangee-coche" aria-hidden="true">{(valeur || '') === o.k ? <IconeV3 nom="coche" taille={18}/> : null}</span>
            </button>
          ))}
        </div>
      </Feuille>
    </>
  );
}

