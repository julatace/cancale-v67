// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// CHOISIR DANS LA LISTE DU SITE, SANS RIEN ÉCRIRE (16 déc., fiche-sites — Julien : « si je vais faire veste, et après tu vois
// que la catégorie, il y a les sous-catégories, etc. Et là en fait, je dois les écrire à la main »).
//   · FeuilleArbre : l'arbre des catégories d'UN site (catégorie → sous-catégorie → …), comme les Réglages d'un iPhone : le fil
//     d'Ariane en haut (chaque cran se touche pour remonter), une rangée par catégorie (chevron = il y a une suite ; coche = SON
//     choix), et une recherche qui filtre TOUT l'arbre réel du site (« veste » ⇒ chaque feuille qui le contient, avec son chemin).
//     Seule une FEUILLE se choisit (un site ne publie jamais dans une catégorie qui a des sous-catégories).
//     Arbre jamais lu ⇒ la phrase de CE site (« Ouvre Vinted une fois pour charger les catégories ») : « pas su », jamais une liste
//     inventée ; eBay ⇒ « Charger les catégories d'eBay » (sa Taxonomy API, côté serveur, sur SON toucher).
//   · FeuilleValeurs : les valeurs qu'un site sert pour un champ (état, couleur, univers, « Marque » d'eBay…), avec la recherche ;
//     un texte libre seulement là où le SITE en accepte (`libre`).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { FermeAuRetourUi } from '../ui/retour.jsx';   // (1er janv.) le « retour » et le glisser la ferment aussi
import { tr, localeCourante } from '../i18n/index.js';
import { Glyphe } from '../natif/icones.jsx';
import { enfantsDe, chercherArbre, normArbre } from './arbres.js';
import '../atelier/atelier-vente.css';   // (29 déc.) ses styles avec elle, même ouverte hors de l'atelier

const NOMS = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
const dateCourte = (iso) => { const d = new Date(iso); return Number.isFinite(d.getTime()) ? d.toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }) : ''; };

export function Couche({ quoi, titre, sous, onFermer, children }) {
  return (
    <div className="atv-feuille-couche fs-couche" data-fs-feuille={quoi}>
      <FermeAuRetourUi fermer={onFermer}/>
      <div className="atv-voile" onClick={onFermer} aria-hidden="true"/>
      <div className="atv-feuille fs-feuille" role="dialog" aria-modal="true" aria-label={titre}>
        <span className="atv-poignee" aria-hidden="true"/>
        <div className="atv-feuille-tete"><h3>{titre}</h3><button type="button" className="atv-rond atv-rond-petit" onClick={onFermer} aria-label={tr('atv.fermer')} data-fs-fermer=""><Glyphe nom="close" taille={14}/></button></div>
        {sous ? <p className="atv-sous fs-sous">{sous}</p> : null}
        {children}
      </div>
    </div>);
}
export function Cherche({ valeur, onChange, etiquette }) {
  return (
    <label className="fs-cherche">
      <Glyphe nom="search" taille={16}/>
      <input type="search" value={valeur} onChange={(e) => onChange(e.target.value)} placeholder={etiquette} aria-label={etiquette} autoComplete="off" enterKeyHint="search" data-fs-cherche=""/>
    </label>);
}

// etat : undefined (lecture) · null (lecture ratée) · { jamais } · { illisible } · { arbre, at }.
export function FeuilleArbre({ site, etat, choisi, onChoisir, onFermer, onReessayer, onCharger, charge = false }) {
  const [ids, setIds] = React.useState(() => (choisi && Array.isArray(choisi.ids) ? choisi.ids.slice(0, -1) : []));
  const [q, setQ] = React.useState('');
  const arbre = etat && etat.arbre ? etat.arbre : null;
  // L'arbre arrive après l'ouverture : on se place chez SON choix (le cran au-dessus de la feuille), jamais ailleurs.
  React.useEffect(() => { if (arbre && choisi && Array.isArray(choisi.ids) && choisi.ids.length > 1) setIds((o) => (o.length ? o : choisi.ids.slice(0, -1))); }, [arbre]);   // eslint-disable-line react-hooks/exhaustive-deps
  const titre = tr('fs.categorieDe', { site: NOMS[site] || site });
  let corps;
  if (etat === undefined) corps = <p className="atv-note" data-fs-arbre="lecture" aria-busy="true">{tr('fs.lecture')}</p>;
  else if (etat === null) corps = <div className="fs-vide" data-fs-arbre="pas-su"><p className="atv-note">{tr('fs.pasLu')}</p>{onReessayer ? <button type="button" className="atvp-geste" onClick={onReessayer} data-fs-reessayer="">{tr('fs.reessayer')}</button> : null}</div>;
  else if (etat.jamais || etat.illisible) {
    corps = (
      <div className="fs-vide" data-fs-arbre={etat.jamais ? 'jamais' : 'illisible'}>
        <span className="atv-ligne-ic fs-vide-ic"><Glyphe nom="info" taille={16}/></span>
        <p className="fs-vide-txt"><b>{tr(etat.jamais ? 'fs.jamais.' + site : 'fs.illisible', { site: NOMS[site] })}</b><small>{tr(etat.jamais ? 'fs.jamaisSous.' + site : 'fs.illisibleSous', { site: NOMS[site] })}</small></p>
        {site === 'ebay' && onCharger ? <button type="button" className="atvp-geste" onClick={onCharger} disabled={charge} data-fs-charger-ebay="">{charge ? tr('fs.lecture') : tr('fs.chargerEbay')}</button> : null}
        {etat.erreur ? <p className="atv-note" role="status" data-fs-erreur="">{etat.erreur}</p> : null}
      </div>);
  } else if (q.trim()) {
    const r = chercherArbre(arbre, q, 60);
    corps = !r.length ? <p className="atv-note" data-fs-resultats="0">{tr('fs.aucune', { q: q.trim() })}</p> : (
      <div className="atv-liste fs-liste" data-fs-resultats={String(r.length)}>
        {r.map((f) => { const oui = !!(choisi && choisi.id === f.id); return (
          <button key={f.id} type="button" className="atv-ligne atv-ligne-bouton fs-ligne" onClick={() => onChoisir(f.id)} data-fs-feuille-id={f.id} aria-pressed={oui}>
            <span className="atv-ligne-txt"><b>{f.noms[f.noms.length - 1]}</b><small className="fs-chemin">{f.noms.slice(0, -1).join(' › ')}</small></span>
            {oui ? <Glyphe nom="check" taille={16}/> : null}
          </button>); })}
      </div>);
  } else {
    const l = enfantsDe(arbre, ids) || arbre.racines;
    const noeuds = [];
    { let cur = arbre.racines; for (const id of ids) { const nd = (cur || []).find((x) => x.id === id); if (!nd) break; noeuds.push(nd); cur = nd.e; } }
    corps = <>
      <nav className="fs-fil" aria-label={tr('fs.fil')} data-fs-fil={noeuds.map((x) => x.id).join('/')}>
        <button type="button" className={'fs-fil-cran' + (noeuds.length ? '' : ' is-ici')} onClick={() => setIds([])} data-fs-cran="" aria-current={noeuds.length ? undefined : 'page'}>{tr('fs.tout')}</button>
        {noeuds.map((nd, i) => <React.Fragment key={nd.id}><span className="fs-fil-sep" aria-hidden="true">›</span>
          <button type="button" className={'fs-fil-cran' + (i === noeuds.length - 1 ? ' is-ici' : '')} onClick={() => setIds(ids.slice(0, i + 1))} data-fs-cran={nd.id} aria-current={i === noeuds.length - 1 ? 'page' : undefined}>{nd.t}</button></React.Fragment>)}
      </nav>
      <div className="atv-liste fs-liste" data-fs-niveau={String(noeuds.length)} data-fs-n={String(l.length)}>
        {l.map((nd) => { const branche = !!nd.e; const dedans = !!(choisi && Array.isArray(choisi.ids) && choisi.ids.includes(nd.id)); const oui = !branche && !!(choisi && choisi.id === nd.id);
          return (
            <button key={nd.id} type="button" className="atv-ligne atv-ligne-bouton fs-ligne" disabled={!branche && nd.vide}
              onClick={() => (branche ? (setIds([...ids, nd.id]), setQ('')) : onChoisir(nd.id))}
              data-fs-noeud={nd.id} data-fs-branche={branche ? '1' : '0'} aria-pressed={branche ? undefined : oui}>
              <span className="atv-ligne-txt"><b>{nd.t}</b>{branche && dedans ? <small>{tr('fs.dedans')}</small> : null}</span>
              {branche ? <Glyphe nom="chevron" taille={14}/> : oui ? <Glyphe nom="check" taille={16}/> : null}
            </button>); })}
      </div>
    </>;
  }
  const sous = arbre ? tr('fs.luLe', { site: NOMS[site], d: dateCourte(etat.at) || '—', n: arbre.n }) + (arbre.coupe ? ' · ' + tr('fs.coupe') : '') : '';
  return (
    <Couche quoi={'arbre:' + site} titre={titre} sous={sous} onFermer={onFermer}>
      {arbre ? <Cherche valeur={q} onChange={setQ} etiquette={tr('fs.chercher')}/> : null}
      {corps}
    </Couche>);
}

// Les valeurs d'un champ : { titre, site, valeurs: [libellé] | [{ v, t }], choisie, libre (le site accepte un texte), facultatif, onChoisir }.
// `grille` (21 déc., conseils design) : des valeurs courtes (les tailles) en GRILLE de boutons d'un toucher, pas une longue liste.
export function FeuilleValeurs({ quoi, titre, sous = '', valeurs, choisie, libre = false, facultatif = false, grille = false, onChoisir, onFermer }) {
  const [q, setQ] = React.useState('');
  const l = (valeurs || []).map((x) => (typeof x === 'string' ? { v: x, t: x } : x)).filter((x) => x && x.v);
  const c = normArbre(q);
  const vus = c ? l.filter((x) => normArbre(x.t).includes(c)) : l;
  const exacte = c && l.some((x) => normArbre(x.t) === c);
  return (
    <Couche quoi={'valeurs:' + quoi} titre={titre} sous={sous} onFermer={onFermer}>
      {l.length > 8 || libre ? <Cherche valeur={q} onChange={setQ} etiquette={libre ? tr('fs.chercherOuEcrire') : tr('fs.chercher')}/> : null}
      {grille && !libre && !facultatif ? (
        <div className="fs-grille" role="radiogroup" aria-label={titre} data-fs-valeurs={quoi} data-fs-n={String(vus.length)} data-fs-grille="">
          {vus.slice(0, 300).map((x) => { const oui = normArbre(choisie) === normArbre(x.v); return (
            <button key={x.v} type="button" role="radio" aria-checked={oui} className={'fs-case' + (oui ? ' is-choisie' : '')} onClick={() => onChoisir(x.v)} data-fs-valeur={x.v} aria-pressed={oui}>{x.t}</button>); })}
          {!vus.length ? <p className="atv-note">{tr('fs.aucune', { q: q.trim() })}</p> : null}
        </div>) : (
      <div className="atv-liste fs-liste" data-fs-valeurs={quoi} data-fs-n={String(vus.length)}>
        {facultatif ? <button type="button" className="atv-ligne atv-ligne-bouton fs-ligne" onClick={() => onChoisir('')} data-fs-valeur="" aria-pressed={!choisie}><span className="atv-ligne-txt"><b>{tr('fs.aucune2')}</b></span>{!choisie ? <Glyphe nom="check" taille={16}/> : null}</button> : null}
        {libre && c && !exacte ? <button type="button" className="atv-ligne atv-ligne-bouton fs-ligne" onClick={() => onChoisir(q.trim())} data-fs-libre=""><span className="atv-ligne-txt"><b>{tr('fs.utiliser', { v: q.trim() })}</b><small>{tr('fs.libreOk')}</small></span><Glyphe nom="plus" taille={16}/></button> : null}
        {vus.slice(0, 300).map((x) => { const oui = normArbre(choisie) === normArbre(x.v); return (
          <button key={x.v} type="button" className="atv-ligne atv-ligne-bouton fs-ligne" onClick={() => onChoisir(x.v)} data-fs-valeur={x.v} aria-pressed={oui}>
            <span className="atv-ligne-txt"><b>{x.t}</b></span>{oui ? <Glyphe nom="check" taille={16}/> : null}
          </button>); })}
        {!vus.length && !(libre && c) ? <p className="atv-note">{tr('fs.aucune', { q: q.trim() })}</p> : null}
      </div>)}
    </Couche>);
}
