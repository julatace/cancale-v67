// ── L'ÉTAT DE L'ARTICLE, C'EST LUI QUI DÉCIDE (27 déc. 2026) — le choix, là où il lance ─────────────────────────────────────
// Normal · Critique · Toujours, un segmenté compact et UNE phrase (≤ 8 mots) ; « Toujours » ouvre SES cinq états. Le même bloc
// dans les photos en vrac, un nouvel article, un article relu et Réglages → Mise en ligne (règle : src/publier/etatChoisi.js).
// `valeur` : { mode, etat } ; `onChange(v)` ; `defaut` + `onGarder(v)` : « Garder pour la suite » quand son choix diffère du
// défaut rangé ; `titre` : le nom du bloc (« Pour ce lot », « Pour cet article ») ; `onComme` : « Comme le lot » (l'article relu).
import React from 'react';
import { tr } from '../i18n/index.js';
import { Segmente } from '../natif/Segmente.jsx';
import { Glyphe } from '../natif/index.js';
import { MODES_ETAT, ETATS_CHOISIS, lireEtatIA, memeEtatIA, photosARegarder } from './etatChoisi.js';
import { etatIAVu, chargerEtatIA, garderEtatIA, ecouterEtatIA } from './etatChoisiLecture.js';
import './choix-etat.css';

const CLES = { 'Neuf avec étiquette': 'neufAvec', 'Neuf sans étiquette': 'neuf', 'Très bon état': 'tresBon', 'Bon état': 'bon', Satisfaisant: 'satisfaisant' };
export const nomEtat = (e) => (CLES[e] ? tr('etatia.e.' + CLES[e]) : e);

// Le défaut rangé : { valeur, garder }. La valeur vue sur cet appareil d'abord, puis la ligne relue.
export function useEtatIA(M = null) {
  const [v, setV] = React.useState(etatIAVu);
  React.useEffect(() => { const off = ecouterEtatIA(setV); chargerEtatIA(M).catch(() => null); return off; }, [M && M.SUPABASE_URL]);   // eslint-disable-line react-hooks/exhaustive-deps
  return { valeur: v, garder: (x) => garderEtatIA(x, M) };
}

export function ChoixEtatIA({ valeur, onChange, titre = '', defaut = null, onGarder = null, onComme = null, repli = false, attrs = null }) {
  const v = lireEtatIA(valeur);
  const [garde, setGarde] = React.useState('');
  const [ouvert, setOuvert] = React.useState(!repli);   // `repli` : la grille d'abord — une rangée qui dit le choix, un toucher l'ouvre
  const garder = async () => { setGarde('cours'); const ok = await Promise.resolve(onGarder(v)).catch(() => false); setGarde(ok ? 'ok' : 'ko'); };
  const poser = (x) => { setGarde(''); onChange(lireEtatIA({ ...v, ...x })); };
  const differe = !!(defaut && onGarder && !memeEtatIA(v, defaut));
  return (
    <section className="ceia" data-etat-ia={v.mode} data-etat-ia-etat={v.mode === 'toujours' ? v.etat : ''} aria-label={titre || tr('etatia.titre')} {...(attrs || {})}>
      {repli ? <button type="button" className="ceia-bascule" aria-expanded={ouvert} onClick={() => setOuvert((o) => !o)} data-etat-ia-ouvrir="">
        <span className="ceia-pastille" aria-hidden="true"><Glyphe nom="eye" taille={16}/></span>
        <span><b>{titre || tr('etatia.titre')}</b><small role="status">{tr('etatia.' + v.mode)}{v.mode === 'toujours' ? ' · ' + nomEtat(v.etat) : ''}</small></span>
        <Glyphe nom={ouvert ? 'chevronHaut' : 'chevronBas'} taille={14}/></button> : null}
      {ouvert ? <>
      {repli ? null : <div className="ceia-tete"><b>{titre || tr('etatia.titre')}</b><small role="status">{tr('etatia.dit.' + v.mode)}</small></div>}
      <Segmente libelle={titre || tr('etatia.titre')} valeur={v.mode} onChange={(mode) => poser({ mode })}
        options={MODES_ETAT.map((k) => ({ cle: k, libelle: tr('etatia.' + k), attrs: { 'data-etat-ia-mode': k } }))}/>
      {v.mode === 'toujours' ? <div className="ceia-etats" role="radiogroup" aria-label={tr('etatia.lequel')}>
        {ETATS_CHOISIS.map((e) => <button key={e} type="button" role="radio" aria-checked={v.etat === e} onClick={() => poser({ etat: e })} data-etat-ia-choix={e}>
          <span>{nomEtat(e)}</span></button>)}</div> : null}
      {differe || garde ? <button type="button" className="ceia-garder" disabled={garde === 'cours' || garde === 'ok'} onClick={garder} data-etat-ia-garder={garde || 'pret'}>
        {garde === 'ok' ? <Glyphe nom="check" taille={14}/> : null}<span>{tr(garde === 'ok' ? 'etatia.garde' : garde === 'ko' ? 'etatia.gardeKo' : 'etatia.garder')}</span></button> : null}
      {onComme ? <button type="button" className="ceia-garder" onClick={onComme} data-etat-ia-comme=""><span>{tr('etatia.comme')}</span></button> : null}
      </> : null}
    </section>
  );
}

// « Toujours » : un défaut NET vu quand même ⇒ un petit repère sur CET article, rien de plus.
export function RepereDefaut({ defautsVus, etatIA }) {
  const l = lireEtatIA(etatIA).mode === 'toujours' ? photosARegarder(defautsVus) : [];
  return l.length ? <p className="ceia-repere" data-etat-ia-regarder={l.join(',')}><Glyphe nom="eye" taille={14}/><span>{tr('etatia.regarder', { n: l.join(', ') })}</span></p> : null;
}

// Réglages → Mise en ligne : le choix par défaut, écrit sur SON toucher ; refusé ⇒ il revient, c'est dit.
export function ReglageEtatIA() {
  const { valeur, garder } = useEtatIA();
  const [v, setV] = React.useState(valeur), [ko, setKo] = React.useState(false);
  React.useEffect(() => { setV(valeur); }, [valeur]);
  const tour = React.useRef(0);
  const poser = async (x) => { const t = ++tour.current; setV(x); setKo(false); const ok = await garder(x); if (t === tour.current && !ok) { setV(valeur); setKo(true); } };
  return <><ChoixEtatIA valeur={v} onChange={poser} attrs={{ 'data-pubr-etat': '' }}/>{ko ? <p className="ceia-ko" role="alert">{tr('etatia.gardeKo')}</p> : null}</>;
}
