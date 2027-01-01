// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PUBLIER EN MASSE » — LES PIÈCES VISIBLES (24 déc. 2026, publier-masse ; docs/passation/2026-12-24-publier-masse.md)
//  Julien : « que le design soit vraiment parfait, donne envie, simple à comprendre ». Quatre étapes claires (la frise),
//  la garde dite en une ligne (« Tout est gardé dans VRM »), le choix En ligne / Brouillon / Plus tard, la feuille
//  « Publier à ces prix ? » et la galerie des fonds. Jetons --n-* seulement ; un seul bouton plein par écran (celui du pied).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { Feuille, Bouton, Glyphe, Segmente, Pourquoi } from '../natif/index.js';
import { tr, nombre } from '../i18n/index.js';
import './masse.css';

// ── LA FRISE : Photos → Articles → Annonces → En ligne ─────────────────────────────────────────────────────────────
export const ETAPES = Object.freeze(['photos', 'articles', 'annonces', 'ligne']);
// `ici` : l'étape en cours ; `n` : { photos, articles, annonces, ligne } (undefined = pas encore su ⇒ rien d'écrit).
export function Frise({ ici = 'photos', n = {} }) {
  const k = Math.max(0, ETAPES.indexOf(ici));
  return (
    <ol className="ms-frise" aria-label={tr('pmasse.frise')} data-ms-frise={ici}>
      {ETAPES.map((e, i) => {
        const etat = i < k ? 'fait' : i === k ? 'ici' : 'apres';
        const c = n[e];
        return (
          <li key={e} className={'ms-etape is-' + etat} data-ms-etape={e} data-ms-etat={etat} aria-current={etat === 'ici' ? 'step' : undefined}>
            <span className="ms-etape-rond" aria-hidden="true">{etat === 'fait' ? <Glyphe nom="check" taille={14}/> : i + 1}</span>
            <span className="ms-etape-txt"><b>{tr('pmasse.etape.' + e)}</b>{c != null ? <small>{c}</small> : null}</span>
          </li>);
      })}
    </ol>);
}

// ── LA GARDE : où c'est gardé, et le bilan en une ligne ────────────────────────────────────────────────────────────
// `ou` : 'vrm' · 'textes' · 'appareil' · 'rien' (src/masse/journal.js `ouEstGarde`) ; `bilan` : bilanMasse ; `ecriture` :
// 'en-cours' pendant une écriture (rien n'est dit « gardé » avant qu'elle ait répondu).
// (1er janv.) LE BILAN EN GROS CHIFFRES (il était en 12 px gris) : un chiffre et son mot par état, « à vérifier » se touche
// (`onVerifier`) ; `attend` : enregistrés qui attendent l'extension ; `erreurs` : photos illisibles. Chaque article compté UNE fois.
export function Garde({ ou = 'appareil', bilan = null, ecriture = '', attend = 0, erreurs = 0, onVerifier = null }) {
  const b = bilan || {}, m = Math.min(attend, b.enFile || 0), er = Math.min(erreurs, b.enAttente || 0);
  const cases = [['prets', b.prets], ['aVerifier', b.aVerifier], ['arretes', b.arretes], ['erreurs', er], ['publies', b.publies], ['brouillons', b.brouillons], ['enFile', (b.enFile || 0) - m], ['attend', m],
    ['crees', b.crees], ['plusTard', b.plusTard], ['enAttente', (b.enAttente || 0) - er]].filter(([, n]) => n > 0);
  const titre = ecriture === 'en-cours' ? tr('pmasse.garde.enCours') : tr('pmasse.garde.' + ou);
  return (
    <div className={'ms-garde is-' + ou + (ecriture === 'en-cours' ? ' is-ecrit' : '')} role="status" data-ms-garde={ou} data-ms-ecriture={ecriture || 'fait'}
      data-ms-bilan={[b.prets || 0, b.publies || 0, b.enFile + b.crees || 0, b.enAttente || 0].join('/')}>
      {cases.length ? <div className="ms-cases" data-ms-cases={cases.map(([k, n]) => k + ':' + n).join(' ')}>
        {cases.map(([k, n]) => { const c = <><b>{nombre(n)}</b><span>{tr('pmasse.case.' + k, { n })}{k === 'aVerifier' && onVerifier ? <Glyphe nom="chevron" taille={12}/> : null}</span></>;
          return k === 'aVerifier' && onVerifier ? <button key={k} type="button" className="ms-case is-geste" onClick={onVerifier} data-ms-verifier={n}>{c}</button> : <p key={k} className="ms-case">{c}</p>; })}
      </div> : null}
      <span className="ms-garde-ic" aria-hidden="true"><Glyphe nom={ou === 'vrm' || ou === 'textes' ? 'cloud' : ou === 'rien' ? 'cloudOff' : 'device'} taille={18}/></span>
      <span className="ms-garde-txt"><b>{titre}</b></span>
      <Pourquoi attrs={{ 'data-ms-garde-pourquoi': '' }}>{tr('pmasse.garde.pourquoi.' + ou)}</Pourquoi>
    </div>);
}

// ── EN LIGNE · BROUILLON · PLUS TARD ─────────────────────────────────────────────────────────────────────────────────
export function Destination({ valeur = 'ligne', onChange, libelle, n = null }) {
  return <Segmente libelle={libelle || tr('pmasse.dest.libelle')} valeur={valeur} onChange={onChange}
    options={['ligne', 'brouillon', 'plusTard'].map((k) => ({ cle: k, libelle: tr('pmasse.dest.' + k), n: n && n[k] ? n[k] : undefined, attrs: { 'data-ms-dest': k } }))}/>;
}

// ── LES SITES : Vinted · eBay · les deux (seulement ce que l'offre lue ouvre : `deux` = Vinted ET eBay dans l'offre) ─────────
export function ChoixSites({ valeur = ['vinted'], deux = false, onChange }) {
  const v = valeur.includes('vinted') && valeur.includes('ebay') ? 'deux' : valeur.includes('ebay') ? 'ebay' : 'vinted';
  const opts = ['vinted', 'ebay', ...(deux ? ['deux'] : [])];
  return <Segmente libelle={tr('pmasse.sites.libelle')} valeur={v} onChange={(k) => onChange && onChange(k === 'deux' ? ['vinted', 'ebay'] : [k])}
    options={opts.map((k) => ({ cle: k, libelle: tr('pmasse.sites.' + k), attrs: { 'data-ms-site': k } }))}/>;
}

// ── « PUBLIER À CES PRIX ? » — rien ne part sans ce toucher (src/masse/journal.js `accorderPrix`) ─────────────────────
// `lignes` : [{ id, titre, img, prix, par: 'ia' | 'regle', raison }] ; `onPrix(id, valeur)` : SA saisie (devient « saisi ») ;
// `onOui(ids)` : SON accord sur ces prix ; `onFermer`.
export function PrixAConfirmer({ ouverte, lignes = [], onPrix, onOui, onFermer, verbe = 'publier' }) {
  const total = lignes.reduce((t, l) => t + (Number(String(l.prix || '').replace(',', '.')) || 0), 0);
  const manque = lignes.filter((l) => !(Number(String(l.prix || '').replace(',', '.')) > 0)).length;
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('pmasse.prix.titre', { n: nombre(lignes.length) })} detente="pleine" attrs={{ 'data-ms-prix': String(lignes.length) }}
      pied={<Bouton variante="plein" large indisponible={!lignes.length || manque > 0} raison={tr('pmasse.prix.manque', { n: manque })} icone={<Glyphe nom="send" taille={18}/>}
        onClick={() => onOui && onOui(lignes.map((l) => l.id))} attrs={{ 'data-ms-prix-oui': String(lignes.length) }}>{tr(verbe === 'brouillon' ? 'pmasse.prix.ouiBrouillon' : 'pmasse.prix.oui', { n: nombre(lignes.length) })}</Bouton>}>
      <div className="ms-prix">
        <p className="ms-prix-tete"><b>{nombre(Math.round(total))} €</b><span>{tr('pmasse.prix.sous')}</span></p>
        <ul className="ms-prix-liste">
          {lignes.map((l) => (
            <li key={l.id} className="ms-prix-ligne" data-ms-prix-ligne={l.id} data-ms-prix-par={l.par || ''}>
              <span className="ms-prix-photo">{l.img ? <img src={l.img} alt="" loading="lazy" decoding="async"/> : null}</span>
              <span className="ms-prix-txt"><b>{l.titre}</b><small>{l.par === 'ia' ? <><Glyphe nom="spark" taille={12}/>{l.raison || tr('pmasse.prix.parIa')}</> : tr('pmasse.prix.parRegle')}</small></span>
              <label className="ms-prix-champ"><input type="text" inputMode="decimal" autoComplete="off" value={l.prix || ''} placeholder="—"
                onChange={(e) => onPrix && onPrix(l.id, e.target.value.replace(/[^\d.,]/g, ''))} aria-label={tr('pmasse.prix.champ', { t: l.titre })} data-ms-prix-champ={l.id}/><span aria-hidden="true">€</span></label>
            </li>))}
        </ul>
      </div>
    </Feuille>);
}

// ── LA GALERIE DES FONDS (détourage local, gratuit) ──────────────────────────────────────────────────────────────────
// `fonds` : [{ cle, apercu (data URL) }] ; `valeur` : la clé choisie ou 'origine' ; `portee` : 'article' | 'tous'.
export function GalerieFonds({ fonds = [], valeur = 'origine', onChange, attrs = null }) {
  const tous = [{ cle: 'origine', apercu: '' }, ...fonds];
  return (
    <div className="ms-fonds" role="radiogroup" aria-label={tr('pmasse.fonds.libelle')} {...(attrs || {})}>
      {tous.map((f) => (
        <button key={f.cle} type="button" role="radio" aria-checked={valeur === f.cle} className={'ms-fond' + (valeur === f.cle ? ' is-choisi' : '')}
          onClick={() => onChange && onChange(f.cle)} data-ms-fond={f.cle}>
          <span className={'ms-fond-case' + (f.cle === 'origine' ? ' is-origine' : '')} aria-hidden="true">{f.apercu ? <img src={f.apercu} alt=""/> : <Glyphe nom="image" taille={18}/>}
            {valeur === f.cle ? <span className="ms-fond-coche"><Glyphe nom="check" taille={12}/></span> : null}</span>
          <span className="ms-fond-nom">{tr('pmasse.fond.' + f.cle)}</span>
        </button>))}
    </div>);
}
