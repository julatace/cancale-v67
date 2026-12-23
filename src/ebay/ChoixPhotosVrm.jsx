// ── src/ebay/ChoixPhotosVrm.jsx — « Mes photos VRM » EN TÊTE du bloc Photos du formulaire eBay (11 déc., Julien : « sur eBay,
// quand je veux ajouter un article, je vais pouvoir prendre les photos […] que j'ai prises dans l'application ») ──
// D'abord les photos déjà dans VRM (le dossier du N°, src/ebay/photosVrm.js dit où elles vivent), puis l'appareil et la galerie
// (les deux gestes d'avant, dessous, inchangés). Article connu ⇒ SES photos cochées seules, dans SON ordre (la 1re = la
// principale, ‹ › range) ; sinon les dossiers récents, groupés par article, rien de coché. « Ajouter » confie les photos
// choisies à la file du formulaire (hébergement d'images d'eBay, « Pas envoyée » + Réessayer) : rien n'est PUBLIÉ avant
// « Publier » et sa confirmation. Pas su ⇒ dit, jamais « aucune photo ».
import React from 'react';
import { tr } from '../i18n/index.js';
import { recentsDe, choixDepart, basculer, borner, deplacer, fichiersChoisis, lireDossiers, lireCouvertures } from './photosVrm.js';
import { lireStudioTout } from '../studioPhoto.js';
import './conseil-ebay.css';

function Tuile({ p, rang, onBasculer, onAvant, onApres, premier, dernier }) {
  const coche = rang > 0;
  return (
    <div className="ephv-tuile" data-ephv-photo={p.id} data-ephv-rang={coche ? String(rang) : '0'}>
      <button type="button" className="ephv-vignette" aria-pressed={coche} onClick={onBasculer}
        aria-label={coche ? tr('ephv.retirer', { n: rang }) : tr('ephv.choisir')}>
        <img src={p.img} alt="" loading="lazy" decoding="async" width="88" height="88"/>
        {coche ? <span className="ephv-rang" aria-hidden="true">{rang === 1 ? tr('ephv.principale') : rang}</span> : <span className="ephv-rond" aria-hidden="true"/>}
      </button>
      {coche && (onAvant || onApres) ? (
        <span className="ephv-fleches">
          <button type="button" disabled={premier} onClick={onAvant} aria-label={tr('ephv.avant', { n: rang })} data-ephv-avant={p.id}>‹</button>
          <button type="button" disabled={dernier} onClick={onApres} aria-label={tr('ephv.apres', { n: rang })} data-ephv-apres={p.id}>›</button>
        </span>
      ) : null}
    </div>
  );
}

// `recents` (23 déc.) : faux ⇒ jamais les dossiers d'AUTRES articles (le formulaire eBay : seules les photos de CET article ;
// un autre article se choisit par « Déjà photographiés », src/enAttente/SourcesPhotos.jsx) ; rien à montrer ⇒ rien.
export default function ChoixPhotosVrm({ numero = null, cleNum, base, places = 0, onAjouter, recents = true }) {
  const cle = numero != null && numero !== '' ? cleNum(numero) : null;
  const [art, setArt] = React.useState(undefined);          // les photos de l'article connu : undefined · null · []
  const [dossiers, setDossiers] = React.useState(undefined); // les dossiers récents : undefined · null · [{ cle, numero }]
  const [couv, setCouv] = React.useState({});
  const [groupes, setGroupes] = React.useState({});          // cle ⇒ photos (undefined en cours, null pas su)
  const [ouvert, setOuvert] = React.useState(null);
  const [choix, setChoix] = React.useState([]);
  const [deja, setDeja] = React.useState([]);                // ids déjà confiés au formulaire (jamais deux fois)
  const [msg, setMsg] = React.useState('');
  const [essai, setEssai] = React.useState(0);

  // L'article connu : SON dossier, par SON identité (la clé du N°) ; ses photos cochées seules.
  React.useEffect(() => {
    let vivant = true;
    setArt(cle ? undefined : []); setChoix([]); setMsg(''); setOuvert(null);
    if (!cle) return undefined;
    lireStudioTout(base, cle).then((lu) => {
      if (!vivant) return;
      if (!lu) { setArt(null); return; }
      setArt(lu.photos);
      const { choix: c, dehors } = borner(choixDepart(lu.photos, deja), places);
      setChoix(c);
      if (dehors) setMsg(tr('ephv.dehors', { n: dehors, max: places }));
    });
    return () => { vivant = false; };
  }, [cle, essai]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Sinon (ou l'article n'a aucune photo préparée) : les dossiers récents, scalaires puis une couverture chacun.
  const besoinRecents = recents && (!cle || (Array.isArray(art) && art.length === 0));
  React.useEffect(() => {
    if (!besoinRecents) return undefined;
    let vivant = true;
    setDossiers(undefined);
    lireDossiers(base).then(async (rows) => {
      if (!vivant) return;
      const r = recentsDe(rows, cleNum, undefined, cle);
      setDossiers(r);
      if (r && r.length) { const c = await lireCouvertures(base, r.map((x) => x.cle)); if (vivant && c) setCouv(c); }
    });
    return () => { vivant = false; };
  }, [besoinRecents, cle, essai]);   // eslint-disable-line react-hooks/exhaustive-deps

  const ouvrirGroupe = (k) => {
    setOuvert((o) => (o === k ? null : k));
    if (groupes[k] !== undefined && groupes[k] !== null) return;
    setGroupes((g) => ({ ...g, [k]: undefined }));
    lireStudioTout(base, k).then((lu) => setGroupes((g) => ({ ...g, [k]: lu ? lu.photos : null })));
  };

  const toutes = React.useMemo(() => [...(Array.isArray(art) ? art : []), ...Object.values(groupes).flatMap((l) => (Array.isArray(l) ? l : []))], [art, groupes]);
  const toucher = (id) => { const r = basculer(choix, id, places); setChoix(r.choix); setMsg(r.refus === 'plein' ? tr('ephv.plein', { max: places }) : ''); };
  const ajouter = () => {
    if (!choix.length) return;
    const { fichiers, ids, illisibles } = fichiersChoisis(toutes, choix);
    if (fichiers.length && onAjouter) onAjouter(fichiers, ids);
    setDeja((d) => [...d, ...ids]);
    setChoix([]);
    setMsg(illisibles.length ? tr('ephv.illisibles', { n: illisibles.length }) : '');
  };
  const rangDe = (id) => choix.indexOf(String(id)) + 1;
  const tuile = (p, rangeable) => {
    const r = rangDe(p.id);
    return <Tuile key={p.id} p={p} rang={r} onBasculer={() => toucher(p.id)} premier={r === 1} dernier={r === choix.length}
      onAvant={rangeable ? () => setChoix((c) => deplacer(c, p.id, -1)) : null} onApres={rangeable ? () => setChoix((c) => deplacer(c, p.id, 1)) : null}/>;
  };

  if (!recents && (!cle || (Array.isArray(art) && art.length === 0))) return null;
  let etat, corps = null;
  if (cle && art === undefined) etat = 'encours';
  else if (cle && art === null) etat = 'passu';
  else if (cle && art.length) {
    etat = 'article';
    const vues = art.filter((p) => p && p.id != null && p.img && !deja.includes(String(p.id)));
    corps = vues.length
      ? <div className="ephv-grille" role="group" aria-label={tr('ephv.article', { num: numero, n: art.length })}>{vues.map((p) => tuile(p, true))}</div>
      : <p className="ephv-ligne">{tr('ephv.toutesAjoutees')}</p>;
  } else if (dossiers === undefined) etat = 'encours';
  else if (dossiers === null) etat = 'passu';
  else if (!dossiers.length) etat = 'vide';
  else {
    etat = 'recents';
    corps = (
      <>
        <div className="ephv-groupes" role="group">
          {dossiers.map((d) => (
            <button key={d.cle} type="button" className="ephv-groupe" aria-expanded={ouvert === d.cle} data-ephv-groupe={d.cle} onClick={() => ouvrirGroupe(d.cle)}>
              {couv[d.cle] ? <img src={couv[d.cle]} alt="" loading="lazy" decoding="async" width="64" height="64"/> : <span className="ephv-vide" aria-hidden="true"/>}
              <span className="ephv-num">{tr('ephv.num', { num: d.numero })}</span>
            </button>
          ))}
        </div>
        {ouvert ? (
          groupes[ouvert] === undefined ? <p className="ephv-ligne" data-ephv-groupe-etat="encours">{tr('ephv.lecture')}</p>
            : groupes[ouvert] === null ? <p className="ephv-ligne" data-ephv-groupe-etat="passu">{tr('ephv.groupePasLu')}</p>
            : <div className="ephv-grille" role="group" aria-label={tr('ephv.num', { num: (dossiers.find((d) => d.cle === ouvert) || {}).numero || ouvert })}>
                {groupes[ouvert].filter((p) => p && p.id != null && p.img && !deja.includes(String(p.id))).map((p) => tuile(p, true))}
              </div>
        ) : null}
      </>
    );
  }

  return (
    <section className="ephv" data-ephv={etat} data-ephv-choix={String(choix.length)} data-ephv-places={String(places)} aria-label={tr('ephv.titre')}>
      <div className="ephv-tete">
        <span className="ephv-titre">{etat === 'article' ? tr('ephv.article', { num: numero, n: art.length }) : tr('ephv.titre')}</span>
        {choix.length ? <span className="ephv-compte">{tr('ephv.choisies', { n: choix.length, max: places })}</span> : null}
      </div>
      {etat === 'encours' ? <p className="ephv-ligne">{tr('ephv.lecture')}</p> : null}
      {etat === 'passu' ? (
        <p className="ephv-ligne" role="status">{tr('ephv.pasLu')} <button type="button" className="sb-lien ephv-reessayer" data-ephv-reessayer="" onClick={() => setEssai((x) => x + 1)}>{tr('ephv.reessayer')}</button></p>
      ) : null}
      {etat === 'vide' ? <p className="ephv-ligne">{tr('ephv.aucune')}</p> : null}
      {corps}
      {msg ? <p className="ephv-ligne ephv-msg" role="status" data-ephv-msg="">{msg}</p> : null}
      {etat === 'article' || etat === 'recents' ? (
        <button type="button" className="sb-touche ephv-ajouter" data-ephv-ajouter={String(choix.length)} disabled={!choix.length || !places} onClick={ajouter}>
          {choix.length ? tr('ephv.ajouter', { n: choix.length }) : places ? tr('ephv.touche') : tr('ephv.plusDePlace')}
        </button>
      ) : null}
    </section>
  );
}
