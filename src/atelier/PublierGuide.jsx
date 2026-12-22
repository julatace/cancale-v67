// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PUBLIER CET ARTICLE » — LE PARCOURS GUIDÉ (21 déc., publier-refonte)
//  Julien : « créer une publication c'est de la merde », « pas du tout guidé, accompagné », « il n'y a pas les catégories
//  comme sur Vinted », « c'est pas fait par l'IA ». La même langue que « Nouvel article » (src/enAttente/FicheGuidee.jsx) :
//  « Étape N sur 4 · Nom », une frise, UNE phrase, UN bouton plein ; ce que VRM a rempli est marqué (« Rempli par VRM »,
//  « À vérifier ») ; aucune pilule, rayon 12, ni orange ni rouge.
//  Ce fichier DESSINE seulement (aucune écriture) : src/atelier/Publier.jsx garde l'état, les gardes et les envois.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { montant } from '../format.js';
import { Glyphe } from '../natif/icones.jsx';
import { ETAPES_PUBLIER, PAS_FRISE } from './publier.js';

const mouvementReduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

// « Étape 2 sur 4 · Pour chaque site », la frise, la phrase de ce qu'il y a à faire MAINTENANT.
export function EnteteEtape({ pas, phrase }) {
  const total = ETAPES_PUBLIER.length;
  const k = ETAPES_PUBLIER[pas];
  return (
    <div className="pg-etapes" data-pg-etape={k} data-pg-n={String(pas + 1)} data-pg-total={String(total)}>
      <p className="pg-etapes-titre"><span className="pg-etapes-n">{tr('pg.etapeN', { n: pas + 1, total })}</span> · <span className="pg-etapes-nom">{tr('pg.etape.' + k)}</span></p>
      <div className="pg-frise-etapes" aria-hidden="true">
        {ETAPES_PUBLIER.map((x, i) => <i key={x} className={'pg-frise-pas' + (i < pas ? ' is-fait' : i === pas ? ' is-ici' : '')}/>)}
      </div>
      <p className="pg-phrase" data-pg-phrase="">{phrase}</p>
    </div>);
}

// L'article publié : la couverture, le titre, le N°, et (à « Vérifier ») SON prix qui défile jusqu'à sa valeur.
export function BandeArticle({ photo, titre, numero, prix = null }) {
  return (
    <div className="pg-article" data-pg-article={numero || ''}>
      <span className="pg-article-ph">{photo ? <img src={photo} alt=""/> : <Glyphe nom="photo" taille={18}/>}</span>
      <span className="pg-article-txt"><b>{titre}</b>{numero ? <small>{tr('pg.numero', { n: numero })}</small> : null}</span>
      {Number.isFinite(prix) && prix > 0 ? <span className="pg-article-prix"><ChiffreRoule valeur={prix}/></span> : null}
    </div>);
}

// (21 déc., le « moment 6 » validé par Julien) UN CHIFFRE QUI DÉFILE jusqu'à sa valeur (500 ms, ease-out, chiffres tabulaires,
// largeur réservée : rien ne bouge autour). Mouvement réduit : la valeur tout de suite. La valeur finale est TOUJOURS celle donnée.
export function ChiffreRoule({ valeur, duree = 520 }) {
  const fmt = (v) => montant(Math.round(v * 100) / 100);   // (22 déc.) le montant dans la langue de VRM (src/format.js)
  const [v, setV] = React.useState(() => (mouvementReduit() ? valeur : 0));
  const de = React.useRef(mouvementReduit() ? valeur : 0);
  React.useEffect(() => {
    if (mouvementReduit()) { setV(valeur); de.current = valeur; return undefined; }
    const v0 = de.current, t0 = performance.now(); let id = 0;
    const pas = (t) => { const k = Math.min(1, (t - t0) / duree); const e = 1 - Math.pow(1 - k, 3); const x = v0 + (valeur - v0) * e; setV(k >= 1 ? valeur : x); de.current = k >= 1 ? valeur : x; if (k < 1) id = requestAnimationFrame(pas); };
    id = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(id);
  }, [valeur, duree]);
  return <b className="pg-roule" data-pg-roule={String(valeur)} aria-label={fmt(valeur)}><span aria-hidden="true" className="pg-roule-fond">{fmt(valeur)}</span><span aria-hidden="true" className="pg-roule-v">{fmt(v)}</span></b>;
}

// L'ANNEAU DE LA PUBLICATION : il se remplit sur les étapes PROUVÉES de chaque site (Envoi, Photos, Brouillon, En ligne = relue),
// une graduation par étape ; la coche seulement quand l'article est reconnu en ligne partout (jamais sur une promesse).
export function AnneauPublication({ frises, fini }) {
  const total = Math.max(1, frises.length * PAS_FRISE.length);
  const faits = frises.reduce((n, f) => n + PAS_FRISE.filter((p) => f[p] === 'fait').length, 0);
  const cours = frises.some((f) => PAS_FRISE.some((p) => f[p] === 'cours'));
  const R = 26, C = 2 * Math.PI * R, k = fini ? 1 : Math.min(faits / total, 0.999);
  return (
    <div className={'pg-anneau' + (fini ? ' is-fini' : cours ? ' is-cours' : '')} data-pg-anneau={fini ? 'fini' : String(faits) + '/' + String(total)} role="img" aria-label={tr('pg.anneau', { n: faits, total })}>
      <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
        <circle cx="32" cy="32" r={R} className="pg-anneau-fond"/>
        <circle cx="32" cy="32" r={R} className="pg-anneau-plein" strokeDasharray={C} strokeDashoffset={C * (1 - k)}/>
        {Array.from({ length: total }, (_, i) => { const a = (i / total) * 2 * Math.PI - Math.PI / 2;
          return <line key={'cran-' + String(i)} className={'pg-anneau-cran' + (i < faits ? ' is-fait' : '')} x1={32 + Math.cos(a) * 21} y1={32 + Math.sin(a) * 21} x2={32 + Math.cos(a) * 18} y2={32 + Math.sin(a) * 18}/>; })}
      </svg>
      <span className="pg-anneau-coeur">{fini ? <Glyphe nom="check" taille={20}/> : <small>{Math.round((faits / total) * 100)}%</small>}</span>
    </div>);
}

// LA CARTE DE L'ANNONCE EN LIGNE : elle se retourne quand le site est RELU en ligne (jamais avant), avec SON lien.
export function CarteEnLigne({ site, nomSite, photo, titre, prix, lien }) {
  return (
    <a className="pg-carte-enligne" href={lien || undefined} target="_blank" rel="noopener noreferrer" data-pg-carte-enligne={site}>
      <span className="pg-carte-ph">{photo ? <img src={photo} alt=""/> : <Glyphe nom="photo" taille={20}/>}<span className="pg-carte-badge" title={tr('pg.enLigneSur', { site: nomSite })}><i aria-hidden="true"/>{tr('pg.enLigneCourt')}</span></span>
      <span className="pg-carte-txt"><b>{titre}</b>{Number.isFinite(prix) && prix > 0 ? <ChiffreRoule valeur={prix}/> : null}<small>{tr('pg.voirAnnonce')}</small></span>
    </a>);
}

// La marque d'un champ : 'vrm' (Rempli par VRM, sûr) · 'verifier' (Rempli par VRM, à vérifier) · 'fiche' (de ta fiche) ·
// 'manque' (à choisir) · 'fixe' (imposé, rien à faire).
export function Marque({ m }) {
  if (!m) return null;
  const cle = { vrm: 'pg.m.vrm', verifier: 'pg.m.verifier', fiche: 'pg.m.fiche', manque: 'pg.m.manque', fixe: 'pg.m.fixe' }[m] || 'pg.m.fiche';
  return <span className={'pg-marque is-' + m} data-pg-marque={m}>{tr(cle)}</span>;
}

// Une rangée de champ : le libellé, la valeur, sa marque ; toucher ⇒ choisir (sauf 'fixe').
export function RangeeChamp({ champ, libelle, valeur, marque, onToucher, attrs = {}, i = 0 }) {
  const style = { '--pg-i': String(Math.min(i, 8)) };
  const corps = <>
    <span className="pg-champ-txt"><small>{libelle}</small><b className={valeur ? '' : 'is-vide'}>{valeur || tr('pg.aChoisir')}</b></span>
    <Marque m={marque}/>
    {onToucher ? <Glyphe nom="chevron" taille={14}/> : <Glyphe nom="lock" taille={14}/>}
  </>;
  return onToucher
    ? <button type="button" className={'pg-champ pg-champ-bouton is-' + marque} style={style} onClick={onToucher} data-pg-champ={champ} data-pg-marque-champ={marque} {...attrs}>{corps}</button>
    : <div className={'pg-champ is-' + marque} style={style} data-pg-champ={champ} data-pg-marque-champ={marque} {...attrs}>{corps}</div>;
}

// L'annonce de ce que VRM a préparé, puis le bilan (« 7 champs remplis · 2 à vérifier ») — animée une fois, calme.
export function AnnonceVRM({ remplis, verifier, ia }) {
  const [vu, setVu] = React.useState(() => mouvementReduit());
  React.useEffect(() => { if (vu) return undefined; const t = setTimeout(() => setVu(true), 520); return () => clearTimeout(t); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={'pg-annonce' + (vu ? ' is-fini' : ' is-encours')} role="status" data-pg-annonce="" data-pg-bilan={`${remplis}/${verifier}`}>
      <span className="pg-annonce-ic"><Glyphe nom="spark" taille={16}/></span>
      <span className="pg-annonce-txt">
        <b>{tr(ia ? 'pg.annonce.ia' : 'pg.annonce')}</b>
        <small data-pg-bilan-txt="">{vu ? tr('pg.bilan', { n: remplis, v: verifier }) : tr('pg.annonce.encours')}</small>
      </span>
    </div>);
}

// LE SUIVI D'UN SITE : sa frise (Envoyé → Photos → Brouillon → En ligne) ; le pas en cours respire doucement.
export function FriseSite({ site, frise }) {
  return (
    <ol className="pg-frise" data-pg-frise={site} aria-label={tr('pg.friseDe')}>
      {PAS_FRISE.map((p) => (
        <li key={p} className={'pg-pas is-' + frise[p]} data-pg-pas={p} data-pg-pas-etat={frise[p]}>
          <i aria-hidden="true">{frise[p] === 'fait' ? <Glyphe nom="check" taille={11}/> : null}</i>
          <span>{tr('pg.pas.' + p)}</span>
        </li>))}
    </ol>);
}

// Le pied : UN bouton plein, et la ligne de ce qu'il y a à savoir juste au-dessus.
export function PiedGuide({ ligne, children }) {
  return <>{ligne ? <p className="pg-pied-ligne" role="status" data-pg-ligne="">{ligne}</p> : null}{children}</>;
}
